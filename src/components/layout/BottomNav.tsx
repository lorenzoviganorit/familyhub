'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const mainTabs = [
  { href: '/', label: 'Home', icon: '🏠' },
  { href: '/calendario', label: 'Calendario', icon: '📅' },
  { href: '/spesa', label: 'Spesa', icon: '🛒' },
  { href: '/cose-da-fare', label: 'Da Fare', icon: '✅' },
];

const moreItems = [
  { href: '/ristoranti', label: 'Ristoranti', icon: '🍽️' },
  { href: '/viaggi', label: 'Viaggi', icon: '✈️' },
  { href: '/ricette', label: 'Ricette', icon: '👨‍🍳' },
  { href: '/impostazioni', label: 'Impostazioni', icon: '⚙️' },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);

  const isMoreActive = moreItems.some((item) => pathname.startsWith(item.href));

  return (
    <>
      {/* More menu overlay */}
      {showMore && (
        <div
          className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm"
          onClick={() => setShowMore(false)}
        />
      )}

      {/* More menu drawer */}
      <div
        className={`fixed bottom-16 left-0 right-0 z-50 transform transition-transform duration-300 ease-out ${
          showMore ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="mx-4 mb-2 bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
          {moreItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setShowMore(false)}
              className={`flex items-center gap-3 px-5 py-3.5 transition-colors ${
                pathname.startsWith(item.href)
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-bottom">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
          {mainTabs.map((tab) => {
            const isActive = tab.href === '/'
              ? pathname === '/'
              : pathname.startsWith(tab.href);

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center w-full h-full gap-0.5 transition-colors ${
                  isActive
                    ? 'text-indigo-600'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <span className="text-xl leading-none">{tab.icon}</span>
                <span className="text-[10px] font-medium leading-none">
                  {tab.label}
                </span>
              </Link>
            );
          })}

          {/* More button */}
          <button
            onClick={() => setShowMore(!showMore)}
            className={`flex flex-col items-center justify-center w-full h-full gap-0.5 transition-colors ${
              isMoreActive || showMore
                ? 'text-indigo-600'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <span className="text-xl leading-none">☰</span>
            <span className="text-[10px] font-medium leading-none">Altro</span>
          </button>
        </div>
      </nav>
    </>
  );
}
