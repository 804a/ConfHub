// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Profiler } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
import FavoriteButton from '../components/FavoriteButton';
import { createAppStore } from '../store/store';

afterEach(cleanup);

function open(path: string) {
  return render(
    <Provider store={createAppStore()}>
      <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
    </Provider>,
  );
}

describe('Маршруты и состояния каталога', () => {
  it.each([
    ['/missing', 'Страница не найдена'],
    ['/talks/missing', 'Доклад не найден'],
    ['/speakers/missing', 'Спикер не найден'],
  ])('показывает 404 для %s', async (path, title) => {
    open(path);
    expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '404' })).toBeTruthy();
  });

  it('открывает доклад напрямую и показывает загрузку до данных', async () => {
    open('/talks/t1');
    expect(screen.getByRole('status').textContent).toContain('Загружаем');
    expect(await screen.findByRole('heading', { name: 'React Server Components на практике' })).toBeTruthy();
  });

  it('восстанавливает фильтры из прямой ссылки', async () => {
    open('/schedule?day=2&track=backend&search=PostgreSQL');
    expect(await screen.findByRole('link', { name: /PostgreSQL/ })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /TypeScript/ })).toBeNull();
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Трек' }).value).toBe('Backend');
  });

  it('показывает ошибку загрузки и позволяет повторить запрос', async () => {
    open('/talks/t1?mockError=1');
    expect((await screen.findByRole('alert')).textContent).toContain('Не удалось загрузить');
    fireEvent.click(screen.getByRole('button', { name: 'Повторить попытку' }));
    expect(screen.getByRole('status')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'React Server Components на практике' })).toBeTruthy();
  });
});

it('не перерисовывает кнопку другого доклада при изменении избранного', () => {
  const commits = { first: 0, second: 0 };
  render(
    <Provider store={createAppStore()}>
      <div data-testid="first">
        <Profiler id="first" onRender={() => commits.first++}><FavoriteButton talkId="t1" /></Profiler>
      </div>
      <Profiler id="second" onRender={() => commits.second++}><FavoriteButton talkId="t2" /></Profiler>
    </Provider>,
  );
  expect(commits).toEqual({ first: 1, second: 1 });
  fireEvent.click(within(screen.getByTestId('first')).getByRole('button'));
  expect(commits).toEqual({ first: 2, second: 1 });
});
