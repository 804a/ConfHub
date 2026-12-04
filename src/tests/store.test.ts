// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { parsePersonalState, STORAGE_KEY, STORAGE_VERSION } from '../store/personalStorage';
import {
  addScheduleTalk, clearSchedule, createAppStore, createBrowserStore, removeScheduleTalk,
  setGroupTimeSlots, toggleFavorite, tryAddScheduleTalk,
} from '../store/store';

beforeEach(() => localStorage.clear());

describe('Личное состояние', () => {
  it('добавляет доклад один раз и удаляет его по ID', () => {
    const store = createAppStore();
    store.dispatch(addScheduleTalk('t1'));
    store.dispatch(addScheduleTalk('t1'));
    store.dispatch(addScheduleTalk('unknown'));
    expect(store.getState().personal.scheduleIds).toEqual(['t1']);
    store.dispatch(removeScheduleTalk('t1'));
    expect(store.getState().personal.scheduleIds).toEqual([]);
  });

  it('отклоняет конфликт в расписании, но сохраняет оба доклада в избранном', () => {
    const store = createAppStore();
    expect(store.dispatch(tryAddScheduleTalk('t1'))).toBeUndefined();
    expect(store.dispatch(tryAddScheduleTalk('t2'))?.id).toBe('t1');
    store.dispatch(addScheduleTalk('t2'));
    store.dispatch(addScheduleTalk('t6'));
    store.dispatch(toggleFavorite('t1'));
    store.dispatch(toggleFavorite('t2'));
    expect(store.getState().personal.scheduleIds).toEqual(['t1', 't6']);
    expect(store.getState().personal.favoriteIds).toEqual(['t1', 't2']);
    store.dispatch(toggleFavorite('t1'));
    expect(store.getState().personal.favoriteIds).toEqual(['t2']);
  });

  it('сохраняет и восстанавливает расписание, избранное и настройку группировки', () => {
    const first = createBrowserStore(window);
    first.dispatch(addScheduleTalk('t1'));
    first.dispatch(toggleFavorite('t3'));
    first.dispatch(setGroupTimeSlots(false));
    const second = createBrowserStore(window);
    expect(second.getState().personal).toEqual({
      scheduleIds: ['t1'], favoriteIds: ['t3'], groupTimeSlots: false,
    });
    first.dispatch(clearSchedule());
    expect(createBrowserStore(window).getState().personal).toEqual({
      scheduleIds: [], favoriteIds: ['t3'], groupTimeSlots: false,
    });
  });

  it.each(['{broken', 'null', '[]', '{"version":0}', '{"version":2}'])(
    'открывается с настройками по умолчанию для записи %s',
    value => {
      localStorage.setItem(STORAGE_KEY, value);
      expect(createBrowserStore(window).getState().personal).toEqual({
        scheduleIds: [], favoriteIds: [], groupTimeSlots: true,
      });
    },
  );

  it('очищает повреждённые поля, дубликаты, неизвестные ID и конфликты', () => {
    const value = JSON.stringify({
      version: STORAGE_VERSION,
      scheduleIds: ['t1', 't2', 't1', 'unknown', 123, null],
      favoriteIds: ['t2', 't2', 'unknown'],
      groupTimeSlots: 'false',
    });
    expect(parsePersonalState(value)).toEqual({
      scheduleIds: ['t1'], favoriteIds: ['t2'], groupTimeSlots: true,
    });
    expect(parsePersonalState(JSON.stringify({ version: STORAGE_VERSION, scheduleIds: 't1' })).scheduleIds)
      .toEqual([]);
  });
});
