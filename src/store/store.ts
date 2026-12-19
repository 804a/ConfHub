import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';

const preferenceKey = 'confhub-ui-v1';
const legacyPreferenceKey = 'confhub.personal';

const preferences = createSlice({
  name: 'preferences',
  initialState: { groupTimeSlots: true },
  reducers: {
    setGroupTimeSlots(state, action: PayloadAction<boolean>) {
      state.groupTimeSlots = action.payload;
    },
  },
});

export const { setGroupTimeSlots } = preferences.actions;

export function createAppStore(groupTimeSlots = true) {
  return configureStore({
    reducer: { preferences: preferences.reducer },
    preloadedState: { preferences: { groupTimeSlots } },
  });
}

function readPreference(storage: Storage) {
  try {
    const current = storage.getItem(preferenceKey) ?? storage.getItem(legacyPreferenceKey);
    const saved = current === null ? undefined : JSON.parse(current)?.groupTimeSlots;
    return typeof saved === 'boolean' ? saved : true;
  } catch {
    return true;
  }
}

export function createBrowserStore(browser: Window) {
  try {
    const storage = browser.localStorage;
    let previous = readPreference(storage);
    const store = createAppStore(previous);
    store.subscribe(() => {
      const groupTimeSlots = selectGroupTimeSlots(store.getState());
      if (groupTimeSlots === previous) return;
      previous = groupTimeSlots;
      try {
        storage.setItem(preferenceKey, JSON.stringify({ groupTimeSlots }));
      } catch {
        // Keep the current preference in memory when storage is unavailable.
      }
    });
    browser.addEventListener('storage', event => {
      if (event.storageArea !== storage || (event.key !== preferenceKey && event.key !== null)) return;
      previous = readPreference(storage);
      store.dispatch(setGroupTimeSlots(previous));
    });
    return store;
  } catch {
    return createAppStore();
  }
}

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export const useAppDispatch = useDispatch.withTypes<AppStore['dispatch']>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const selectGroupTimeSlots = (state: RootState) => state.preferences.groupTimeSlots;
