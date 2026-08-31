'use client';

interface FABProps {
  onClick: () => void;
  icon?: string;
  label?: string;
}

export default function FloatingActionButton({
  onClick,
  icon = '＋',
  label,
}: FABProps) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-20 right-4 z-30 w-14 h-14 bg-indigo-500 text-white rounded-full shadow-lg hover:bg-indigo-600 active:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center text-2xl font-bold"
      aria-label={label || 'Aggiungi'}
    >
      {icon}
    </button>
  );
}
