'use client';

import { usePathname } from 'next/navigation';
import BottomNav from './BottomNav';
import Header from './Header';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  return (
    <>
      {!isLoginPage && <Header />}
      {children}
      {!isLoginPage && <BottomNav />}
    </>
  );
}
