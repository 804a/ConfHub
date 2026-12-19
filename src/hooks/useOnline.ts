import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

const subscribe = onlineManager.subscribe.bind(onlineManager);
const getSnapshot = () => onlineManager.isOnline();

export function useOnline() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
