// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createAppStore, createBrowserStore, selectGroupTimeSlots, setGroupTimeSlots } from '../store/store';

afterEach(() => localStorage.clear());

describe('Группировка по времени', () => {
  it('меняет клиентскую настройку', () => {
    const store = createAppStore();
    expect(selectGroupTimeSlots(store.getState())).toBe(true);
    store.dispatch(setGroupTimeSlots(false));
    expect(selectGroupTimeSlots(store.getState())).toBe(false);
  });

  it('сохраняет настройку из ЛР2 и записывает только настройки интерфейса', () => {
    localStorage.setItem('confhub.personal', JSON.stringify({
      version: 1, scheduleIds: ['t1'], favoriteIds: ['t2'], groupTimeSlots: false,
    }));
    const store = createBrowserStore(window);
    expect(selectGroupTimeSlots(store.getState())).toBe(false);
    store.dispatch(setGroupTimeSlots(true));
    expect(JSON.parse(localStorage.getItem('confhub-ui-v1')!)).toEqual({ groupTimeSlots: true });
    expect(Object.keys(store.getState())).toEqual(['preferences']);
  });
});
