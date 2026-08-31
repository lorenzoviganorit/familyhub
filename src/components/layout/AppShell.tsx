'use client';

import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import BottomNav from './BottomNav';
import Header from './Header';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { loading } = useAuth();
  const isLoginPage = pathname === '/login';
  const isAuthCallback = pathname === '/auth/callback';

  // Show loading spinner while checking auth
  if (loading && !isLoginPage && !isAuthCallback) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
          <span className="text-sm text-gray-400">Caricamento...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {!isLoginPage && !isAuthCallback && <Header />}
      {children}
      {!isLoginPage && !isAuthCallback && <BottomNav />}
    </>
  );
}
