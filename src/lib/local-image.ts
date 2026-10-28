export function readableImageUri(uri: string) {
  if (!uri.startsWith('file:')) return uri;
  try {
    return decodeURI(uri);
  } catch {
    return uri;
  }
}
