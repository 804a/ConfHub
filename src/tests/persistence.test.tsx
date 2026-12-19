// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { onlineManager } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { apiScope } from '../api/http';
import { cacheKey } from '../query/persistence';
import QueryProvider from '../query/QueryProvider';
import { cacheAge } from '../query/queries';
import { createAppStore } from '../store/store';

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  localStorage.clear();
  vi.unstubAllGlobals();
});

function putCache(dataUpdatedAt: number, version = `lab3-v1:${apiScope}`) {
  localStorage.setItem(cacheKey, JSON.stringify({
    timestamp: Date.now(),
    buster: version,
    clientState: {
      mutations: [],
      queries: [{
        queryKey: ['conferences'],
        queryHash: '["conferences"]',
        state: {
          data: [{
            id: '1', title: 'Сохранённая конференция', shortDescription: 'Описание',
            city: 'Омск', venue: 'Форум', startDate: '2027-05-18', endDate: '2027-05-19',
          }],
          dataUpdatedAt,
          status: 'success',
          fetchStatus: 'idle',
        },
      }],
    },
  }));
}

function openOffline() {
  onlineManager.setOnline(false);
  render(
    <QueryProvider>
      <Provider store={createAppStore()}>
        <MemoryRouter initialEntries={['/conferences']}><AppRoutes /></MemoryRouter>
      </Provider>
    </QueryProvider>,
  );
}

it('показывает персистентные данные после запуска без сети и обновляет их при подключении', async () => {
  putCache(Date.now());
  const fetchMock = vi.fn(async (url: string) => Response.json(url.endsWith('/conferences') ? [{
    id: 1, name: 'Свежая конференция', description: 'Описание', city: 'Омск', venue: 'Форум',
    startDate: '2027-05-18', endDate: '2027-05-19',
  }] : []));
  vi.stubGlobal('fetch', fetchMock);
  openOffline();
  expect(await screen.findByRole('heading', { name: 'Сохранённая конференция' })).toBeTruthy();
  expect(screen.getByText('Нет соединения. Сохранённые данные могут быть неактуальны.')).toBeTruthy();
  expect(fetchMock).not.toHaveBeenCalled();
  act(() => onlineManager.setOnline(true));
  expect(await screen.findByRole('heading', { name: 'Свежая конференция' })).toBeTruthy();
});

it.each([
  ['устаревший', () => Date.now() - cacheAge - 1_000, undefined],
  ['несовместимый', () => Date.now(), 'lab2'],
] as const)('пропускает %s кэш', async (_, timestamp, version) => {
  putCache(timestamp(), version);
  openOffline();
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить данные'));
  expect(screen.queryByRole('heading', { name: 'Сохранённая конференция' })).toBeNull();
});
