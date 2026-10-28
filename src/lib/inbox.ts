import { useSyncExternalStore } from 'react';

type Group = 'new' | 'earlier';

export type Notice = {
  id: string;
  title: string;
  body: string;
  time: string;
  group: Group;
  unread: boolean;
};

const INITIAL: Notice[] = [
  { id: 'n1', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'new', unread: true },
  { id: 'n2', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'new', unread: true },
  { id: 'n3', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'new', unread: false },
  { id: 'e1', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
  { id: 'e2', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
  { id: 'e3', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
  { id: 'e4', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
  { id: 'e5', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
  { id: 'e6', title: 'Wool Blazer Dropped', body: 'Your region decides which stores appear.', time: '2 hours ago', group: 'earlier', unread: false },
];

const listeners = new Set<() => void>();
let notices: Notice[] = INITIAL;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getNotices() {
  return notices;
}

export function useNotices() {
  return useSyncExternalStore(subscribe, getNotices, getNotices);
}

export function markNoticeRead(id: string) {
  notices = notices.map((item) => (item.id === id ? { ...item, unread: false } : item));
  emit();
}

export function clearNotices() {
  notices = [];
  emit();
}

export function restoreNotices() {
  notices = INITIAL.map((item) => ({ ...item }));
  emit();
}

export function markAllNoticesRead() {
  if (!notices.some((item) => item.unread)) return;
  notices = notices.map((item) => ({ ...item, unread: false }));
  emit();
}
