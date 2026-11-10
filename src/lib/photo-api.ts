import { Platform } from 'react-native';

import type { FashionResult } from '@/lib/fashion-track';
import type { PhotoEdit } from '@/lib/photo-edit';
import { MIN_CONFIDENCE } from '@/lib/pipeline';

export type UploadedPhoto = {
  photo_id: string;
  width: number;
  height: number;
};

export type RenderedPhoto = {
  edited_url: string;
  colour_url?: string;
  width: number;
  height: number;
};

export function photoApiBase() {
  const value = process.env.EXPO_PUBLIC_PHOTO_API_URL;
  return typeof value === 'string' ? value.trim().replace(/\/$/, '') : '';
}

export function photoApiConfigured() {
  return photoApiBase().length > 0;
}

export async function uploadOriginal(uri: string): Promise<UploadedPhoto> {
  const body = new FormData();
  if (Platform.OS === 'web') {
    const file = await fetch(uri);
    const blob = await file.blob();
    body.append('file', blob, 'photo.jpg');
  } else {
    body.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  }
  const response = await fetch(`${photoApiBase()}/v1/photos`, { method: 'POST', body });
  if (!response.ok) throw new Error('upload_failed');
  return (await response.json()) as UploadedPhoto;
}

export async function detectFashionPhoto(uri: string): Promise<FashionResult> {
  const body = new FormData();
  if (Platform.OS === 'web') {
    const file = await fetch(uri);
    const blob = await file.blob();
    body.append('file', blob, 'frame.jpg');
  } else {
    body.append('file', { uri, name: 'frame.jpg', type: 'image/jpeg' } as unknown as Blob);
  }
  const response = await fetch(`${photoApiBase()}/v1/detect`, { method: 'POST', body });
  if (!response.ok) throw new Error('detect_failed');
  const payload = (await response.json()) as FashionResult;
  const items = Array.isArray(payload.items) ? payload.items.filter((item) => item.confidence >= MIN_CONFIDENCE) : [];
  return { items, rejected_count: payload.rejected_count || 0 };
}

export type AnalysisStatus = 'ok' | 'no_item_detected' | 'item_not_relevant' | 'low_quality';

export type AnalysisResult = {
  status: AnalysisStatus;
  items: FashionResult['items'];
  message_code: string;
  retry_allowed: boolean;
};

export async function analyzeEditedPhoto(photoId: string, edit: PhotoEdit, signal?: AbortSignal): Promise<AnalysisResult> {
  const response = await fetch(`${photoApiBase()}/v1/photos/${encodeURIComponent(photoId)}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(edit),
    signal,
  });
  if (!response.ok) throw new Error('analyze_failed');
  const payload = (await response.json()) as AnalysisResult;
  const status = payload.status;
  if (status !== 'ok' && status !== 'no_item_detected' && status !== 'item_not_relevant' && status !== 'low_quality') {
    throw new Error('analyze_failed');
  }
  return {
    status,
    items: status === 'ok' && Array.isArray(payload.items) ? payload.items.filter((item) => item.confidence >= MIN_CONFIDENCE) : [],
    message_code: payload.message_code || status,
    retry_allowed: payload.retry_allowed !== false,
  };
}

export async function renderPhoto(photoId: string, edit: PhotoEdit, signal?: AbortSignal): Promise<RenderedPhoto> {
  const response = await fetch(`${photoApiBase()}/v1/photos/${encodeURIComponent(photoId)}/render`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(edit),
    signal,
  });
  if (!response.ok) throw new Error('render_failed');
  return (await response.json()) as RenderedPhoto;
}
