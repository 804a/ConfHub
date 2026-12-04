import { configureStore, createAsyncThunk, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCatalog, type Catalog } from '../data/catalogRepository';
import { getTalkById } from '../data/talks';
import { findScheduleConflict } from '../utils/schedule';
import { personalDefaults, readPersonalState, STORAGE_KEY, STORAGE_VERSION, type PersonalState } from './personalStorage';

type CatalogState =
  | { status: 'idle' | 'loading' | 'error'; data: null }
  | { status: 'ready'; data: Catalog };

export const loadCatalog = createAsyncThunk('catalog/load', fetchCatalog, {
  condition: (_, { getState }) => (getState() as RootState).catalog.status !== 'loading',
});

const catalogInitialState: CatalogState = { status: 'idle', data: null };
const catalogSlice = createSlice({
  name: 'catalog',
  initialState: catalogInitialState as CatalogState,
  reducers: {},
  extraReducers: builder => builder
    .addCase(loadCatalog.pending, () => ({ status: 'loading', data: null }))
    .addCase(loadCatalog.fulfilled, (_, action) => ({ status: 'ready', data: action.payload }))
    .addCase(loadCatalog.rejected, () => ({ status: 'error', data: null })),
});

function resolveFixtureTalks(ids: readonly string[]) {
  return ids.flatMap(id => getTalkById(id) ?? []);
}

const personalSlice = createSlice({
  name: 'personal',
  initialState: personalDefaults,
  reducers: {
    addScheduleTalk(state, { payload: id }: PayloadAction<string>) {
      const talk = getTalkById(id);
      if (talk && !state.scheduleIds.includes(id) &&
          !findScheduleConflict(talk, resolveFixtureTalks(state.scheduleIds))) {
        state.scheduleIds.push(id);
      }
    },
    removeScheduleTalk(state, { payload: id }: PayloadAction<string>) {
      state.scheduleIds = state.scheduleIds.filter(existing => existing !== id);
    },
    clearSchedule(state) {
      state.scheduleIds = [];
    },
    toggleFavorite(state, { payload: id }: PayloadAction<string>) {
      if (state.favoriteIds.includes(id)) {
        state.favoriteIds = state.favoriteIds.filter(existing => existing !== id);
      } else if (getTalkById(id)) {
        state.favoriteIds.push(id);
      }
    },
    setGroupTimeSlots(state, { payload }: PayloadAction<boolean>) {
      state.groupTimeSlots = payload;
    },
    restorePersonalState: (_, action: PayloadAction<PersonalState>) => action.payload,
  },
});

export const { addScheduleTalk, removeScheduleTalk, clearSchedule, toggleFavorite, setGroupTimeSlots } =
  personalSlice.actions;
const { restorePersonalState } = personalSlice.actions;

export function createAppStore(personal = personalDefaults) {
  return configureStore({
    reducer: { catalog: catalogSlice.reducer, personal: personalSlice.reducer },
    preloadedState: { personal },
  });
}

export function createBrowserStore(browser: Window) {
  let storage: Storage;
  try {
    storage = browser.localStorage;
  } catch {
    return createAppStore();
  }

  const store = createAppStore(readPersonalState(storage));
  let previous = store.getState().personal;

  store.subscribe(() => {
    const next = store.getState().personal;
    if (previous === next) return;
    previous = next;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...next }));
    } catch {
      // The current tab stays usable if the browser blocks storage or the quota is exceeded.
    }
  });

  browser.addEventListener('storage', event => {
    if (event.storageArea !== storage || (event.key !== STORAGE_KEY && event.key !== null)) return;
    // Read the latest snapshot in case multiple events have queued up.
    previous = readPersonalState(storage);
    store.dispatch(restorePersonalState(previous));
  });

  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export const useAppDispatch = useDispatch.withTypes<AppStore['dispatch']>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectCatalogStatus = (state: RootState) => state.catalog.status;
export const selectCatalog = (state: RootState) => state.catalog.data;
const selectScheduleIds = (state: RootState) => state.personal.scheduleIds;
const selectFavoriteIds = (state: RootState) => state.personal.favoriteIds;
export const selectScheduleCount = (state: RootState) => selectScheduleIds(state).length;
export const selectFavoriteCount = (state: RootState) => selectFavoriteIds(state).length;
export const selectIsScheduled = (state: RootState, id: string) => selectScheduleIds(state).includes(id);
export const selectIsFavorite = (state: RootState, id: string) => selectFavoriteIds(state).includes(id);
export const selectGroupTimeSlots = (state: RootState) => state.personal.groupTimeSlots;

function resolveCatalogTalks(talks: TalkList | undefined, ids: string[]) {
  return ids.flatMap(id => talks?.find(talk => talk.id === id) ?? []);
}

type TalkList = Catalog['talks'];
const selectCatalogTalks = (state: RootState) => selectCatalog(state)?.talks;
export const selectSchedule = createSelector([selectCatalogTalks, selectScheduleIds], resolveCatalogTalks);
export const selectFavorites = createSelector([selectCatalogTalks, selectFavoriteIds], resolveCatalogTalks);

export function selectSpeaker(state: RootState, id: string | undefined) {
  return selectCatalog(state)?.speakers.find(speaker => speaker.id === id);
}

export function selectConference(state: RootState, id: string | undefined) {
  return selectCatalog(state)?.conferences.find(conference => conference.id === id);
}

export function selectTalk(state: RootState, id: string | undefined) {
  return selectCatalog(state)?.talks.find(talk => talk.id === id);
}

export const tryAddScheduleTalk = (id: string) => (dispatch: AppStore['dispatch'], getState: () => RootState) => {
  const talk = getTalkById(id);
  if (!talk) return undefined;
  const conflict = findScheduleConflict(talk, resolveFixtureTalks(selectScheduleIds(getState())));
  if (!conflict) dispatch(addScheduleTalk(id));
  return conflict;
};
