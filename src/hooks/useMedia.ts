import { useSyncExternalStore } from 'react';

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => { const m = matchMedia(query); m.addEventListener('change', notify); return () => m.removeEventListener('change', notify); },
    () => matchMedia(query).matches,
  );
}
export const useIsDesktop = (): boolean => useMedia('(min-width: 960px)');
