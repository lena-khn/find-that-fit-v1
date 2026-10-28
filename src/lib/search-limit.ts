let pending = false;

export function requestSearchLimit() {
  pending = true;
}

export function consumeSearchLimit() {
  const value = pending;
  pending = false;
  return value;
}
