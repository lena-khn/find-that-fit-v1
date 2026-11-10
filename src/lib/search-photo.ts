import { EncodingType, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { Image as RNImage, Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { prepareWorkingPhoto } from '@/lib/adjust-photo';
import { readableImageUri } from '@/lib/local-image';
import { logPhotoStage } from '@/lib/photo-edit';

export type LibraryPhoto = {
  id: string;
  uri: string;
};

type LibraryList = {
  photos: LibraryPhoto[];
  denied: boolean;
  canAskAgain: boolean;
};

let searchPhoto: string | null = null;
let listedPhotos: LibraryPhoto[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function revokeBlob(uri: string | null) {
  if (!uri || !uri.startsWith('blob:') || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
  URL.revokeObjectURL(uri);
}

export function setSearchPhoto(uri: string | null) {
  const next = uri ? readableImageUri(uri) : null;
  if (next === searchPhoto) return;
  revokeBlob(searchPhoto);
  searchPhoto = next;
  emit();
}

export function getSearchPhoto() {
  return searchPhoto;
}

export function useSearchPhoto() {
  return useSyncExternalStore(subscribe, getSearchPhoto, getSearchPhoto);
}

export function peekLibraryPhotos() {
  return listedPhotos;
}

function imageUri(value: string | undefined) {
  if (!value) return '';
  if (/^(file|content|ph|assets-library|blob|data|https?):/i.test(value)) return readableImageUri(value);
  return '';
}

export function resolveSearchPhoto(param: string | string[] | undefined) {
  const raw = Array.isArray(param) ? param[0] : param;
  return getSearchPhoto() || imageUri(raw) || null;
}

export async function listDevicePhotos(limit = 60): Promise<LibraryList> {
  if (Platform.OS === 'web') return { photos: [], denied: false, canAskAgain: true };
  try {
    const MediaLibrary = await import('expo-media-library/legacy');
    const permission = await MediaLibrary.requestPermissionsAsync(false, ['photo']);
    if (!permission.granted) {
      listedPhotos = [];
      return { photos: [], denied: true, canAskAgain: permission.canAskAgain !== false };
    }
    const page = await MediaLibrary.getAssetsAsync({
      first: limit,
      mediaType: MediaLibrary.MediaType.photo,
      sortBy: [['creationTime', false]],
    });
    const photos = page.assets
      .filter((asset) => asset.mediaType === 'photo' && asset.uri)
      .map((asset) => ({ id: asset.id, uri: asset.uri }));
    listedPhotos = photos;
    return { photos, denied: false, canAskAgain: true };
  } catch {
    listedPhotos = [];
    return { photos: [], denied: false, canAskAgain: true };
  }
}

export async function pickDevicePhoto() {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      quality: 0.7,
      base64: true,
    });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset?.uri && !asset?.base64) return null;
    return { uri: asset.uri ?? '', base64: asset.base64 ?? null };
  } catch {
    return null;
  }
}

function cacheJpeg() {
  return new File(Paths.cache, `findthatfit-${Date.now()}.jpg`);
}

async function fileFromBase64(base64: string) {
  const dest = cacheJpeg();
  dest.create({ overwrite: true });
  await dest.write(base64, { encoding: EncodingType.Base64 });
  return dest.uri;
}

async function fileFromCopy(uri: string) {
  const dest = cacheJpeg();
  await new File(readableImageUri(uri)).copy(dest);
  return dest.uri;
}

function canDecode(uri: string) {
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), 2000);
    RNImage.getSize(
      uri,
      (width, height) => {
        clearTimeout(timer);
        resolve(width > 0 && height > 0);
      },
      () => {
        clearTimeout(timer);
        resolve(false);
      },
    );
  });
}

/** Turn a picker or camera result into a JPEG this app can draw. */
export async function adoptSearchPhoto(uri: string, base64?: string | null) {
  let stable = '';
  if (base64) {
    try {
      const fileUri = readableImageUri(await fileFromBase64(base64));
      if (await canDecode(fileUri)) stable = fileUri;
    } catch {
      stable = '';
    }
    if (!stable) stable = `data:image/jpeg;base64,${base64}`;
  } else if (uri) {
    const readable = readableImageUri(uri);
    try {
      const copied = readableImageUri(await fileFromCopy(uri));
      stable = (await canDecode(copied)) ? copied : readable;
    } catch {
      stable = readable;
    }
  }
  if (!stable) return null;
  const prepared = await prepareWorkingPhoto(stable);
  const next = prepared?.uri || stable;
  logPhotoStage('adopt', {
    width: prepared?.width ?? 0,
    height: prepared?.height ?? 0,
    orientation: prepared ? 1 : 'unchanged',
    uri: next,
  });
  if (prepared && stable.startsWith('blob:') && stable !== next) revokeBlob(stable);
  setSearchPhoto(next);
  return next;
}

export function openAdjustPhoto() {
  router.push({ pathname: '/adjust-photo', params: { found: '1', at: String(Date.now()) } });
}

/** Opens the system photo picker. Cancel leaves the current screen in place. */
export async function presentPhotoLibrary() {
  const picked = await pickDevicePhoto();
  if (!picked) return;
  await adoptSearchPhoto(picked.uri, picked.base64);
  openAdjustPhoto();
}
