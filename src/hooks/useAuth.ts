'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

const PUBLIC_ROUTES = ['/login', '/auth/callback'];

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createClient();

    async function checkUser() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (!user && !PUBLIC_ROUTES.includes(pathname)) {
          router.replace('/login');
        } else if (user && pathname === '/login') {
          router.replace('/');
        }
      } catch {
        setUser(null);
        if (!PUBLIC_ROUTES.includes(pathname)) {
          router.replace('/login');
        }
      } finally {
        setLoading(false);
      }
    }

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        if (!session?.user && !PUBLIC_ROUTES.includes(pathname)) {
          router.replace('/login');
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [pathname, router]);

  return { user, loading };
}
