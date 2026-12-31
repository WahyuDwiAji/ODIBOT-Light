import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full shrink-0 z-40 flex items-center justify-center gap-2 bg-amber-950/95 border-b border-amber-500/50 px-3 py-1.5 text-xs font-semibold text-amber-200"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span className="truncate">Mode Offline · Progres tersimpan aman di perangkat</span>
    </div>
  );
};
