import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { cacheAge } from './queries';

export const cacheKey = 'confhub-query-cache';

export function createPersister(storage: Storage) {
  return createSyncStoragePersister({
    storage,
    key: cacheKey,
    serialize: client => JSON.stringify({
      ...client,
      clientState: {
        ...client.clientState,
        queries: client.clientState.queries.map(query => ({
          ...query,
          state: {
            ...query.state, status: 'success', fetchStatus: 'idle', error: null,
            fetchFailureCount: 0, fetchFailureReason: null,
          },
        })),
      },
    }),
    deserialize: json => {
      const client = JSON.parse(json) as PersistedClient;
      client.clientState.queries = client.clientState.queries
        .filter(query => Date.now() - query.state.dataUpdatedAt < cacheAge)
        .map(query => ({ ...query, state: { ...query.state, isInvalidated: true } }));
      return client;
    },
  });
}
