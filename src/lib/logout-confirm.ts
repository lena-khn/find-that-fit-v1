let pending = false;

export function requestLogoutConfirm() {
  pending = true;
}

export function consumeLogoutConfirm() {
  const value = pending;
  pending = false;
  return value;
}
