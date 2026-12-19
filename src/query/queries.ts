import { QueryClient, queryOptions } from '@tanstack/react-query';
import { conferenceApi, favoritesApi, scheduleApi, speakerApi, talkApi } from '../api/confhub';
import { isTemporary } from '../api/http';
import type { TalkFilters } from '../api/models';

export const cacheAge = 24 * 60 * 60 * 1_000;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { gcTime: cacheAge, retry: (count, error) => count < 2 && isTemporary(error) },
      mutations: { retry: false, networkMode: 'always' },
    },
  });
}

export function isId(id: string | undefined): id is string {
  return !!id && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
}

const catalogStaleTime = 5 * 60_000;
const programStaleTime = 30_000;

export const conferencesQuery = queryOptions({
  queryKey: ['conferences'], staleTime: catalogStaleTime,
  queryFn: ({ signal }) => conferenceApi.list(signal),
});

export function conferenceQuery(id?: string) {
  return queryOptions({
    queryKey: ['conference', id], enabled: isId(id), staleTime: catalogStaleTime,
    queryFn: ({ signal }) => conferenceApi.detail(id!, signal),
  });
}

export function programQuery(id?: string) {
  return queryOptions({
    queryKey: ['program', id], enabled: isId(id), staleTime: programStaleTime,
    queryFn: ({ signal }) => conferenceApi.schedule(id!, signal),
  });
}

export function talksQuery(id: string, filters: TalkFilters, enabled = true) {
  return queryOptions({
    queryKey: ['talks', id, filters], enabled, staleTime: programStaleTime,
    queryFn: ({ signal }) => talkApi.list(id, filters, signal),
  });
}

export function talkQuery(id?: string) {
  return queryOptions({
    queryKey: ['talk', id], enabled: isId(id), staleTime: programStaleTime,
    queryFn: ({ signal }) => talkApi.detail(id!, signal),
  });
}

export function tracksQuery(id: string) {
  return queryOptions({
    queryKey: ['tracks', id], staleTime: catalogStaleTime,
    queryFn: ({ signal }) => conferenceApi.tracks(id, signal),
  });
}

export function roomsQuery(id: string) {
  return queryOptions({
    queryKey: ['rooms', id], staleTime: catalogStaleTime,
    queryFn: ({ signal }) => conferenceApi.rooms(id, signal),
  });
}

export function speakerQuery(id?: string) {
  return queryOptions({
    queryKey: ['speaker', id], enabled: isId(id), staleTime: catalogStaleTime,
    queryFn: ({ signal }) => speakerApi.detail(id!, signal),
  });
}

export function speakerTalksQuery(id: string) {
  return queryOptions({
    queryKey: ['speaker-talks', id], staleTime: programStaleTime,
    queryFn: ({ signal }) => speakerApi.talks(id, signal),
  });
}

export const scheduleQuery = queryOptions({
  queryKey: ['my-schedule'], staleTime: 0, refetchOnMount: false, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always',
  queryFn: ({ signal }) => scheduleApi.list(signal),
});

export const favoritesQuery = queryOptions({
  queryKey: ['favorites'], staleTime: 0, refetchOnMount: false, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always',
  queryFn: ({ signal }) => favoritesApi.list(signal),
});
