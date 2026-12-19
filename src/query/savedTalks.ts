import { onlineManager, useIsMutating, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { favoritesApi, scheduleApi } from '../api/confhub';
import { ApiError, isTemporary } from '../api/http';
import type { Talk } from '../types';
import { favoritesQuery, scheduleQuery } from './queries';

type Change =
  | { action: 'add' | 'remove'; talk: Talk }
  | { action: 'clear'; talks: Talk[] };

const collections = {
  schedule: { api: scheduleApi, query: scheduleQuery, mutationKey: ['change-schedule'] },
  favorites: { api: favoritesApi, query: favoritesQuery, mutationKey: ['change-favorites'] },
};

type Collection = keyof typeof collections;
const needsConfirmation = new WeakMap<ReturnType<typeof useQueryClient>, Set<Collection>>();

function applyChange(previous: Talk[], action: Change['action'], talk: Talk): Talk[] {
  const others = previous.filter(item => item.id !== talk.id);
  return action === 'add' ? [...others, talk] : others;
}

function useFavoriteChanges() {
  return useMutationState({
    filters: { mutationKey: collections.favorites.mutationKey, status: 'pending' },
    select: mutation => mutation.state.variables as Change,
  });
}

export function useFavorite(talkId: string) {
  const { data } = useQuery(favoritesQuery);
  const states = useMutationState({
    filters: {
      mutationKey: collections.favorites.mutationKey,
      predicate: mutation => {
        const change = mutation.state.variables as Change | undefined;
        return !!change && change.action !== 'clear' && change.talk.id === talkId;
      },
    },
    select: mutation => ({
      action: (mutation.state.variables as Change).action,
      status: mutation.state.status,
      error: mutation.state.error,
    }),
  });
  const latest = states.at(-1);
  const pending = latest?.status === 'pending';
  return {
    ready: data !== undefined,
    pending,
    favorite: pending ? latest.action === 'add' : data?.some(talk => talk.id === talkId) ?? false,
    error: latest?.error,
  };
}

export function useFavorites(refreshOnMount = false) {
  const query = useQuery({ ...favoritesQuery, refetchOnMount: refreshOnMount ? 'always' : false });
  const changes = useFavoriteChanges();
  // Pending changes overlay the confirmed cache. Removing one failed mutation
  // rolls back only its own talk, even if another mutation has already succeeded.
  const talks = changes.reduce((previous, change) => change.action === 'clear' ? previous :
    applyChange(previous, change.action, change.talk), query.data ?? []);
  return { query, talks };
}

export function useSavedMutation(collection: Collection) {
  const client = useQueryClient();
  const { query, api, mutationKey } = collections[collection];
  const pending = useIsMutating({ mutationKey });
  const clearing = useIsMutating({ mutationKey, predicate: mutation =>
    (mutation.state.variables as Change | undefined)?.action === 'clear',
  }) > 0;

  async function reconcile() {
    await client.cancelQueries({ queryKey: query.queryKey });
    await client.invalidateQueries({ queryKey: query.queryKey, refetchType: 'none' });
    await client.fetchQuery({ ...query, retry: false, networkMode: 'always' });
    needsConfirmation.get(client)?.delete(collection);
  }

  const mutation = useMutation({
    mutationKey,
    onMutate: () => client.cancelQueries({ queryKey: query.queryKey }),
    mutationFn: async (change: Change) => {
      if (!onlineManager.isOnline()) throw new ApiError('network');
      if (needsConfirmation.get(client)?.has(collection)) {
        await reconcile();
        const current = client.getQueryData(query.queryKey) ?? [];
        if (change.action !== 'clear') {
          const saved = current.find(talk => talk.id === change.talk.id);
          if (change.action === 'add' && saved) return saved;
          if (change.action === 'remove' && !saved) return undefined;
        }
      }

      if (change.action === 'clear') {
        for (const talk of change.talks) {
          await api.remove(talk.id);
          client.setQueryData(query.queryKey, previous => applyChange(previous ?? [], 'remove', talk));
        }
        return undefined;
      }
      if (change.action === 'add') return api.add(change.talk.id);
      await api.remove(change.talk.id);
      return undefined;
    },
    onSuccess: (saved, change) => {
      if (change.action !== 'clear') {
        client.setQueryData(query.queryKey, previous =>
          applyChange(previous ?? [], change.action, saved ?? change.talk));
      }
    },
    onError: (error, change) => {
      if (isTemporary(error) || change.action === 'clear') {
        const collectionsToRefresh = needsConfirmation.get(client) ?? new Set<Collection>();
        collectionsToRefresh.add(collection);
        needsConfirmation.set(client, collectionsToRefresh);
      }
    },
    onSettled: async () => {
      if (client.isMutating({ mutationKey }) !== 1) return;
      if (!onlineManager.isOnline()) {
        await client.invalidateQueries({ queryKey: query.queryKey, refetchType: 'none' });
        return;
      }
      const refresh = reconcile().catch(() => {
        // The query exposes the refresh failure while keeping confirmed data.
      });
      if (collection === 'schedule') await refresh;
    },
  });

  function change(change: Change) {
    const active = client.getMutationCache().findAll({ mutationKey, status: 'pending' });
    const blocked = active.some(mutation => {
      const current = mutation.state.variables as Change;
      return current.action === 'clear' || change.action === 'clear' || current.talk.id === change.talk.id;
    });
    if (!blocked) mutation.mutate(change);
  }

  return { mutation, change, pending, clearing, mutationKey };
}
