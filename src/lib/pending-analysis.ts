import type { PhotoEdit } from '@/lib/photo-edit';

type PendingAnalysis = {
  photoId: string;
  edit: PhotoEdit;
};

let pending: PendingAnalysis | null = null;

export function setPendingAnalysis(value: PendingAnalysis) {
  pending = value;
}

export function getPendingAnalysis() {
  return pending;
}
