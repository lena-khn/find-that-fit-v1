import { useEffect } from 'react';
import { usePathname, router } from 'expo-router';

import { useSession, isPasswordResetPending } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

const OPEN = new Set([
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
]);

function routeName(pathname: string) {
  const name = pathname.replace(/^\//, '');
  if (!name) return 'index';
  return name.split('/')[0];
}

export function SessionGuard() {
  const pathname = usePathname();
  const { ready, userId } = useSession();

  useEffect(() => {
    if (!isSupabaseConfigured() || !ready) return;
    if (isPasswordResetPending()) {
      if (routeName(pathname) !== 'reset-new-password') router.replace('/reset-new-password');
      return;
    }
    if (userId) {
      if (routeName(pathname) === 'reset-new-password') router.replace('/home');
      return;
    }
    if (OPEN.has(routeName(pathname))) return;
    router.replace('/welcome');
  }, [pathname, ready, userId]);

  return null;
}
