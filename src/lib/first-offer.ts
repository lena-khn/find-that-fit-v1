import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'findthatfit.first-offer';

type OfferState = {
  signedUp: boolean;
  dismissed: boolean;
  visible: boolean;
};

type Listener = (visible: boolean) => void;

const listeners = new Set<Listener>();

let state: OfferState = {
  signedUp: false,
  dismissed: false,
  visible: false,
};

function emit() {
  listeners.forEach((listener) => listener(state.visible));
}

function applyStored(raw: string | null) {
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as { signedUp?: boolean; dismissed?: boolean };
    const signedUp = Boolean(parsed.signedUp);
    const dismissed = Boolean(parsed.dismissed);
    state = { signedUp, dismissed, visible: false };
    emit();
  } catch {
    // Ignore a corrupted flag and keep the default.
  }
}

function persist() {
  const payload = JSON.stringify({ signedUp: state.signedUp, dismissed: state.dismissed });
  void AsyncStorage.setItem(STORAGE_KEY, payload).catch(() => {});
}

export async function hydrateFirstOffer() {
  try {
    applyStored(await AsyncStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage can be unavailable. The offer still works for this session.
  }
}

export function subscribeFirstOffer(listener: Listener) {
  listeners.add(listener);
  listener(state.visible);
  return () => {
    listeners.delete(listener);
  };
}

export function completeSignup() {
  state = { signedUp: true, dismissed: false, visible: true };
  persist();
  emit();
}

export function dismissFirstOffer() {
  state = { ...state, dismissed: true, visible: false };
  persist();
  emit();
}
