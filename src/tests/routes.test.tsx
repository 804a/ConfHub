// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { focusManager, onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import type { TalkDetailsDto } from '../api/models';
import { createQueryClient, scheduleQuery } from '../query/queries';
import { createAppStore } from '../store/store';

const conference = {
  id: 1, name: 'Web Engineering Days', description: 'Description', city: 'Omsk',
  venue: 'Forum', startDate: '2027-05-18', endDate: '2027-05-19',
};

function details(id: number, title: string, startTime: string): TalkDetailsDto {
  return {
    conference,
    talk: {
      id, conferenceId: 1, speakerId: 1, trackId: 1, roomId: 1, title, description: 'Description',
      startTime, endTime: startTime.replace('10:00:00', '11:00:00'), status: 'ACTIVE',
    },
    speaker: { id: 1, name: 'Elena', position: 'Engineer', company: 'Data Harbor', bio: 'Speaker bio' },
    track: { id: 1, conferenceId: 1, name: 'Backend', description: 'Track description' },
    room: { id: 1, conferenceId: 1, name: 'Forum Hall', capacity: 100 },
  };
}

const first = details(1, 'PostgreSQL under load', '2027-05-18T10:00:00Z');
const second = details(2, 'TypeScript in practice', '2027-05-19T10:00:00Z');
const third = details(3, 'Concurrent databases', '2027-05-18T10:00:00Z');
const talks = [first, second, third];

function saved(talk: TalkDetailsDto) {
  return { id: talk.talk.id + 100, talkId: talk.talk.id, details: talk, createdAt: '2027-01-01T10:00:00Z' };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

let schedule: TalkDetailsDto[];
let favorites: TalkDetailsDto[];
let intercept: (url: URL, init: RequestInit) => Response | Promise<Response> | undefined;
const fetchMock = vi.fn(async (input: string, init: RequestInit) => {
  const url = new URL(input, 'http://localhost');
  const path = url.pathname.replace('/api/labs/confhub/', '');
  const intercepted = intercept(url, init);
  if (intercepted) return intercepted;

  if (path === 'conferences') return Response.json([conference]);
  if (path === 'conferences/1') return Response.json(conference);
  if (path === 'conferences/1/schedule') return Response.json(talks);
  if (path === 'tracks') return Response.json([first.track]);
  if (path === 'rooms') return Response.json([first.room]);
  if (path === 'speakers/1') return Response.json(first.speaker);
  if (path === 'speakers/1/talks') return Response.json(talks);
  if (path === 'conferences/1/talks') {
    return Response.json(talks.filter(({ talk }) =>
      (!url.searchParams.has('date') || talk.startTime.startsWith(url.searchParams.get('date')!)) &&
      (!url.searchParams.has('search') || talk.title.toLowerCase().includes(url.searchParams.get('search')!.toLowerCase())),
    ));
  }
  if (path === 'my-schedule') return Response.json(schedule.map(saved));
  if (path === 'favorites') return Response.json(favorites.map(saved));

  const [resource, id] = path.split('/');
  const talk = talks.find(item => item.talk.id === Number(id));
  if (resource === 'talks' && talk) return Response.json(talk);
  if (talk && (resource === 'my-schedule' || resource === 'favorites')) {
    if (init.method === 'POST') {
      if (resource === 'my-schedule' && !schedule.includes(talk)) schedule.push(talk);
      if (resource === 'favorites' && !favorites.includes(talk)) favorites.push(talk);
      return Response.json(saved(talk));
    }
    if (resource === 'my-schedule') schedule = schedule.filter(item => item !== talk);
    else favorites = favorites.filter(item => item !== talk);
    return new Response(null, { status: 204 });
  }
  return Response.json({ code: 'TALK_NOT_FOUND' }, { status: 404 });
});

function open(path: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ ...client.getDefaultOptions(), queries: { retry: false } });
  render(
    <QueryClientProvider client={client}>
      <Provider store={createAppStore()}>
        <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
      </Provider>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  schedule = [];
  favorites = [];
  intercept = () => undefined;
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
  vi.unstubAllGlobals();
});

describe('Маршруты и состояния API', () => {
  it.each([
    ['/missing', 'Страница не найдена'],
    ['/talks/missing', 'Доклад не найден'],
    ['/talks/99', 'Доклад не найден'],
    ['/speakers/missing', 'Спикер не найден'],
  ])('показывает 404 для %s', async (path, title) => {
    open(path);
    expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '404' })).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/missing'))).toBe(false);
  });

  it('показывает загрузку, затем серверные данные при прямом переходе', async () => {
    const response = deferred<Response>();
    intercept = url => url.pathname.endsWith('/talks/1') ? response.promise : undefined;
    open('/talks/1');
    expect(screen.getByRole('status').textContent).toContain('Загружаем');
    response.resolve(Response.json(first));
    expect(await screen.findByRole('heading', { name: first.talk.title })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Elena' })).toBeTruthy();
  });

  it('отправляет фильтры из прямой ссылки на сервер', async () => {
    open('/schedule?day=1&track=backend&room=1&search=PostgreSQL');
    expect(await screen.findByRole('link', { name: first.talk.title })).toBeTruthy();
    expect(screen.queryByRole('link', { name: second.talk.title })).toBeNull();
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Трек' }).value).toBe('Backend');
    expect(fetchMock.mock.calls.some(([url]) =>
      url.includes('/talks?') && ['trackId=1', 'date=2027-05-18', 'roomId=1', 'search=PostgreSQL'].every(value => url.includes(value)),
    )).toBe(true);
  });

  it('отменяет предыдущий поиск и не показывает его запоздалый результат', async () => {
    const slow = deferred<Response>();
    intercept = url => url.searchParams.get('search') === 'PostgreSQL' ? slow.promise : undefined;
    open('/conferences/1/schedule');
    expect(await screen.findByRole('link', { name: first.talk.title })).toBeTruthy();
    const search = screen.getByRole('searchbox', { name: 'Поиск докладов' });
    fireEvent.change(search, { target: { value: 'PostgreSQL' } });
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => url.includes('search=PostgreSQL'))).toBe(true));
    const previous = fetchMock.mock.calls.find(([url]) => url.includes('search=PostgreSQL'));
    fireEvent.change(search, { target: { value: 'TypeScript' } });
    expect(await screen.findByRole('link', { name: second.talk.title })).toBeTruthy();
    expect(previous?.[1].signal?.aborted).toBe(true);
    await act(async () => slow.resolve(Response.json([first])));
    expect(screen.queryByRole('link', { name: first.talk.title })).toBeNull();
  });

  it('показывает ошибку сервера и восстанавливается после повторной загрузки', async () => {
    intercept = url => url.pathname.endsWith('/talks/1') ? Response.json({}, { status: 503 }) : undefined;
    open('/talks/1');
    expect((await screen.findByRole('alert')).textContent).toContain('Сервер временно недоступен');
    intercept = () => undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }));
    expect(await screen.findByRole('heading', { name: first.talk.title })).toBeTruthy();
  });

  it('сохраняет полученную конференцию при фоновом сбое', async () => {
    open('/conferences');
    expect(await screen.findByRole('heading', { name: conference.name })).toBeTruthy();
    intercept = url => url.pathname.endsWith('/conferences') ? Response.json({}, { status: 500 }) : undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Обновить данные' }));
    expect((await screen.findByRole('alert')).textContent).toContain('последней успешной загрузки');
    expect(screen.getByRole('heading', { name: conference.name })).toBeTruthy();
  });
});

describe('Моё расписание', () => {
  it('подтверждает добавление и удаление и повторно загружает кэш', async () => {
    open('/talks/1');
    const add = await screen.findByRole<HTMLButtonElement>('button', { name: 'Добавить в моё расписание' });
    await waitFor(() => expect(add.disabled).toBe(false));
    fireEvent.click(add);

    const remove = await screen.findByRole<HTMLButtonElement>('button', { name: 'Удалить из расписания' });
    await waitFor(() => expect(remove.disabled).toBe(false));
    const requests = () => fetchMock.mock.calls.filter(([url, init]) => url.endsWith('/my-schedule') && init.method === 'GET');
    expect(requests().length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('link', { name: 'Моё расписание 1' })).toBeTruthy();

    fireEvent.click(remove);
    await screen.findByRole('button', { name: 'Добавить в моё расписание' });
    expect(schedule).toEqual([]);
  });

  it('показывает 409, обновляет список и даёт перейти к конфликтующему докладу', async () => {
    const client = open('/talks/1');
    const add = await screen.findByRole<HTMLButtonElement>('button', { name: 'Добавить в моё расписание' });
    await waitFor(() => expect(add.disabled).toBe(false));
    schedule.push(third);
    intercept = (url, init) => url.pathname.endsWith('/my-schedule/1') && init.method === 'POST'
      ? Response.json({
        code: 'SCHEDULE_CONFLICT', details: {
          conflictingTalkId: 3, conflictingTalkTitle: third.talk.title,
          conflictingStartTime: third.talk.startTime, conflictingEndTime: third.talk.endTime,
        },
      }, { status: 409 }) : undefined;
    fireEvent.click(add);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Конфликт расписания');
    expect(within(alert).getByRole('link', { name: third.talk.title }).getAttribute('href')).toBe('/talks/3');
    expect(client.getQueryData(scheduleQuery.queryKey)?.map(talk => talk.id)).toEqual(['3']);
    expect(screen.queryByRole('button', { name: 'Удалить из расписания' })).toBeNull();
  });

  it('проверяет сервер после потери ответа и не повторяет уже выполненное добавление', async () => {
    let failRead = false;
    intercept = (url, init) => {
      if (url.pathname.endsWith('/my-schedule/1') && init.method === 'POST') {
        schedule.push(first);
        failRead = true;
        return Promise.reject(new TypeError('Connection lost after request'));
      }
      if (url.pathname.endsWith('/my-schedule') && failRead) {
        return Response.json({}, { status: 503 });
      }
      return undefined;
    };
    open('/talks/1');
    const add = await screen.findByRole<HTMLButtonElement>('button', { name: 'Добавить в моё расписание' });
    await waitFor(() => expect(add.disabled).toBe(false));
    fireEvent.click(add);
    await screen.findByText('Не удалось изменить расписание');
    failRead = false;
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в моё расписание' }));
    expect(await screen.findByRole('button', { name: 'Удалить из расписания' })).toBeTruthy();
    expect(fetchMock.mock.calls.filter(([url, init]) => url.endsWith('/my-schedule/1') && init.method === 'POST')).toHaveLength(1);
  });

  it('подхватывает внешнее изменение при возврате фокуса', async () => {
    focusManager.setFocused(false);
    open('/my-schedule');
    expect(await screen.findByText('Ваше расписание пусто')).toBeTruthy();
    schedule.push(first);
    act(() => focusManager.setFocused(true));
    expect(await screen.findByRole('link', { name: first.talk.title })).toBeTruthy();
  });
});

describe('Избранное', () => {
  it('показывает оптимистическое изменение до ответа и подтверждает его', async () => {
    const result = deferred<Response>();
    intercept = (url, init) => url.pathname.endsWith('/favorites/1') && init.method === 'POST'
      ? result.promise : undefined;
    open('/talks/1');
    const add = await screen.findByRole<HTMLButtonElement>('button', { name: '☆ В избранное' });
    await waitFor(() => expect(add.disabled).toBe(false));
    fireEvent.click(add);
    const favorite = await screen.findByRole<HTMLButtonElement>('button', { name: '★ В избранном' });
    expect(favorite.disabled).toBe(true);
    expect(screen.getByRole('link', { name: 'Избранное 1' })).toBeTruthy();
    favorites.push(first);
    result.resolve(Response.json(saved(first)));
    await waitFor(() => expect(favorite.disabled).toBe(false));
  });

  it('возвращает карточку и показывает ошибку после неудачного удаления из избранного', async () => {
    favorites.push(first);
    const failed = deferred<Response>();
    intercept = (url, init) => url.pathname.endsWith('/favorites/1') && init.method === 'DELETE'
      ? failed.promise : undefined;
    open('/favorites');
    const remove = await screen.findByRole('button', { name: '★ В избранном' });
    fireEvent.click(remove);
    await screen.findByText('В избранном пока ничего нет');
    failed.resolve(Response.json({}, { status: 503 }));
    expect(await screen.findByRole('link', { name: first.talk.title })).toBeTruthy();
    expect((await screen.findByRole('alert')).textContent).toContain('Сервер временно недоступен');
  });

  it('откатывает только неудачную операцию при одновременных изменениях', async () => {
    const failure = deferred<Response>();
    intercept = (url, init) => url.pathname.endsWith('/favorites/1') && init.method === 'POST'
      ? failure.promise : undefined;
    open('/speakers/1');
    const card = async (label: string) => within((await screen.findByRole('link', { name: label })).closest('article')!);
    const firstCard = await card(first.talk.title);
    const secondCard = await card(second.talk.title);
    fireEvent.click(firstCard.getByRole('button', { name: '☆ В избранное' }));
    fireEvent.click(secondCard.getByRole('button', { name: '☆ В избранное' }));
    expect(await firstCard.findByRole('button', { name: '★ В избранном' })).toBeTruthy();
    expect(await secondCard.findByRole('button', { name: '★ В избранном' })).toBeTruthy();
    failure.resolve(Response.json({}, { status: 500 }));
    expect(await firstCard.findByRole('alert')).toBeTruthy();
    expect(firstCard.getByRole('button', { name: '☆ В избранное' })).toBeTruthy();
    expect(secondCard.getByRole('button', { name: '★ В избранном' })).toBeTruthy();
    expect(favorites).toEqual([second]);
  });
});
