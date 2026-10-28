import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type GalleryPhoto = {
  id: string;
  uri: string;
};

export type PhotoAccess = 'granted' | 'denied' | 'web';

export async function loadDevicePhotos(limit = 180): Promise<{ photos: GalleryPhoto[]; access: PhotoAccess }> {
  if (Platform.OS === 'web') {
    return { photos: [], access: 'web' };
  }

  try {
    const { AssetField, MediaType, Query, requestPermissionsAsync } = await import('expo-media-library');
    const permission = await requestPermissionsAsync(false, ['photo']);
    if (!permission.granted) {
      return { photos: [], access: 'denied' };
    }

    const assets = await new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .limit(limit)
      .exe();

    const photos = (
      await Promise.all(
        assets.map(async (asset) => {
          try {
            const uri = await asset.getUri();
            return uri ? { id: asset.id, uri } : null;
          } catch {
            return null;
          }
        }),
      )
    ).filter((photo): photo is GalleryPhoto => photo !== null);

    return { photos: photos.filter((photo) => photo.uri), access: 'granted' };
  } catch {
    return { photos: [], access: 'denied' };
  }
}

export async function pickProfilePhoto(): Promise<string | null> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: false,
    quality: 0.9,
  });

  if (result.canceled || !result.assets[0]?.uri) return null;
  return result.assets[0].uri;
}

export async function pickDevicePhotos(): Promise<GalleryPhoto[]> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return [];
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 0,
    quality: 1,
  });

  if (result.canceled || !result.assets.length) return [];
  return result.assets
    .filter((asset) => asset.uri)
    .map((asset) => ({ id: asset.assetId ?? asset.uri, uri: asset.uri }));
}
