import { signOut } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { router, useNavigation, type Href } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler } from 'react-native';

import { CommonActions } from 'expo-router/build/react-navigation/routers';

const AUTH_ROUTES = new Set([
  'index',
  'onboarding',
  'onboarding-2',
  'onboarding-3',
  'welcome',
  'login',
  'create-account',
  'reset-password',
  'reset-code',
  'reset-new-password',
  'first-time-offer',
  'choose-plan',
  'quick-permissions',
]);

const MAIN_ROUTES = new Set([
  'home',
  'scan',
  'gallery',
  'adjust-photo',
  'analyzing',
  'detect',
  'finding-matches',
  'results',
  'product',
  'note',
  'redirect',
  'collections',
  'collection-new',
  'see-all',
  'see-more',
  'history',
  'notifications',
  'profile',
  'edit-profile',
  'region',
  'settings',
  'help',
  'billing',
  'alerts',
  'logout',
  'processing',
  'explore',
  'no-matches',
  'nothing-detected',
  'offline',
  'pro-active',
]);

type StackRoute = {
  key: string;
  name: string;
  params?: object;
};

type StackSnapshot = {
  routes: StackRoute[];
  index: number;
};

let snapshot: StackSnapshot | null = null;
let stripping = false;
let stripAttempts = 0;
let pauseStrip = false;

function normalize(name: string) {
  const path = name.replace(/^\//, '').split('?')[0];
  if (path === '' || path === 'index') return 'index';
  return path;
}

function isAuthRoute(name: string) {
  return AUTH_ROUTES.has(normalize(name));
}

function isMainRoute(name: string) {
  return MAIN_ROUTES.has(normalize(name));
}

function routeHref(route: StackRoute): Href {
  const name = normalize(route.name);
  const path = name === 'index' ? '/' : `/${name}`;
  const params = route.params as Record<string, unknown> | undefined;
  if (!params) return path as Href;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value == null || typeof value === 'object') continue;
    search.append(key, String(value));
  }
  const query = search.toString();
  return (query ? `${path}?${query}` : path) as Href;
}

function readStack() {
  return snapshot;
}

function parentIndex(stack: StackSnapshot) {
  for (let index = stack.index - 1; index >= 0; index -= 1) {
    if (!isAuthRoute(stack.routes[index].name)) return index;
  }
  return -1;
}

export function enterMainApp() {
  router.dismissAll();
  router.replace('/home');
}

type PlanNavigation = {
  getState: () => { key: string; routeNames: string[] } | undefined;
  dispatch: (action: ReturnType<typeof CommonActions.reset>) => void;
};

export function openPlanHome(navigation: PlanNavigation) {
  const state = navigation.getState();
  pauseStrip = true;
  if (state?.key && state.routeNames?.includes('home')) {
    navigation.dispatch(
      CommonActions.reset({
        stale: false,
        type: 'stack',
        key: state.key,
        index: 0,
        routeNames: state.routeNames,
        preloadedRoutes: [],
        routes: [{ name: 'home', key: `home-${Date.now()}` }],
      } as Parameters<typeof CommonActions.reset>[0]),
    );
  } else {
    router.navigate('/home');
  }
  setTimeout(() => {
    pauseStrip = false;
  }, 600);
}

export function leaveToWelcome() {
  if (isSupabaseConfigured()) void signOut();
  router.dismissAll();
  router.replace('/welcome');
}

export function goBack(fallback: Href) {
  const stack = readStack();
  if (!stack) {
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
    return;
  }
  const current = stack.routes[stack.index];
  if (current && isAuthRoute(current.name)) {
    if (router.canGoBack()) router.back();
    else router.replace(fallback);
    return;
  }
  const parent = parentIndex(stack);
  if (parent === -1) {
    router.dismissAll();
    router.replace(fallback);
    return;
  }
  if (parent === stack.index - 1) {
    router.back();
    return;
  }
  router.dismissTo(routeHref(stack.routes[parent]));
}

export function returnTo(href: Href) {
  const stack = readStack();
  const target = normalize(typeof href === 'string' ? href : 'pathname' in href ? href.pathname : '');
  const opener = stack?.routes.slice(0, stack.index).some((route) => normalize(route.name) === target);
  if (opener) router.dismissTo(href);
  else router.replace(href);
}

export function popRoute(count: number, fallback: Href) {
  const stack = readStack();
  if (!stack || stack.index < 1) {
    router.replace(fallback);
    return;
  }
  router.dismiss(Math.min(count, stack.index));
}

export function closeDeletedCollection(id: string) {
  const stack = readStack();
  const under = stack?.routes[stack.index - 1];
  const params = under?.params as { id?: string } | undefined;
  const hidingDetail = Boolean(under && normalize(under.name) === 'collections' && params?.id === id);
  popRoute(hidingDetail ? 2 : 1, '/collections');
}

export function useAppHistory() {
  const navigation = useNavigation();
  const state = navigation.getState();
  if (state?.routes) {
    snapshot = {
      routes: state.routes as StackRoute[],
      index: state.index ?? 0,
    };
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const stack = readStack();
      if (!stack) return false;
      const current = stack.routes[stack.index];
      const previous = stack.routes[stack.index - 1];
      if (!current || isAuthRoute(current.name) || !previous || !isAuthRoute(previous.name)) return false;
      goBack('/home');
      return true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (pauseStrip || !navigation.isFocused()) return;
    const currentState = navigation.getState();
    if (!currentState?.routes?.length || stripping || stripAttempts > 2) return;
    const routes = currentState.routes as StackRoute[];
    const index = currentState.index ?? 0;
    snapshot = { routes, index };
    const current = routes[index];
    if (!current || isAuthRoute(current.name)) return;
    if (!routes.some((route) => isMainRoute(route.name))) return;
    if (!routes.some((route) => isAuthRoute(route.name))) return;
    const kept = routes.filter((route) => !isAuthRoute(route.name));
    if (kept.length === 0) return;
    const nextIndex = Math.max(0, kept.findIndex((route) => route.key === current.key));
    stripping = true;
    stripAttempts += 1;
    navigation.dispatch(
      CommonActions.reset({
        index: nextIndex,
        routes: kept.map((route) => ({
          key: route.key,
          name: route.name,
          params: route.params,
        })),
      }),
    );
    stripping = false;
  }, [navigation, state?.index, state?.routes]);
}
