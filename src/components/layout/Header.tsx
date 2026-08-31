'use client';

import { usePathname } from 'next/navigation';

const pageTitles: Record<string, { title: string; icon: string }> = {
  '/': { title: 'FamilyHub', icon: '🏡' },
  '/calendario': { title: 'Calendario', icon: '📅' },
  '/spesa': { title: 'Lista della Spesa', icon: '🛒' },
  '/cose-da-fare': { title: 'Cose da Fare', icon: '✅' },
  '/ristoranti': { title: 'Ristoranti', icon: '🍽️' },
  '/viaggi': { title: 'Viaggi', icon: '✈️' },
  '/ricette': { title: 'Ricette', icon: '👨‍🍳' },
  '/impostazioni': { title: 'Impostazioni', icon: '⚙️' },
};

export default function Header() {
  const pathname = usePathname();
  const page = pageTitles[pathname] || { title: 'FamilyHub', icon: '🏡' };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{page.icon}</span>
          <h1 className="text-lg font-bold text-gray-800">{page.title}</h1>
        </div>
      </div>
    </header>
  );
}
