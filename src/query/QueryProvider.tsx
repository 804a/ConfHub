import { useState, type PropsWithChildren } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createPersister } from './persistence';
import { apiScope } from '../api/http';
import { cacheAge, createQueryClient } from './queries';

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export default function QueryProvider({ children }: PropsWithChildren) {
  const [client] = useState(createQueryClient);
  const [persister] = useState(() => {
    const storage = getStorage();
    return storage && createPersister(storage);
  });
  const content = <>{children}{import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}</>;

  if (!persister) return <QueryClientProvider client={client}>{content}</QueryClientProvider>;

  return (
    <PersistQueryClientProvider client={client} persistOptions={{
      persister, maxAge: cacheAge, buster: `lab3-v1:${apiScope}`,
      dehydrateOptions: {
        shouldDehydrateMutation: () => false,
        shouldDehydrateQuery: query => query.state.data !== undefined &&
          Date.now() - query.state.dataUpdatedAt < cacheAge,
      },
    }}>
      {content}
    </PersistQueryClientProvider>
  );
}
