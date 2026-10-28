import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
let alerts = new Set<string>();

function emit() {
  alerts = new Set(alerts);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot() {
  return alerts;
}

export function useAlertOn(id: string) {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  return current.has(id);
}

export function setItemAlert(id: string, on: boolean) {
  if (on) alerts.add(id);
  else alerts.delete(id);
  emit();
}

export function toggleItemAlert(id: string) {
  setItemAlert(id, !alerts.has(id));
}

export function clearItemAlerts() {
  if (alerts.size === 0) return;
  alerts = new Set();
  emit();
}
