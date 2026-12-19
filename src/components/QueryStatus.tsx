import { type UseQueryResult } from '@tanstack/react-query';
import { ApiError, errorMessage } from '../api/http';
import NotFoundPage from '../pages/NotFoundPage';

export function QueryStatus({ query, notFound }: {
  query: UseQueryResult<unknown>;
  notFound?: string;
}) {
  if (query.error instanceof ApiError && query.error.status === 404 && notFound && query.data === undefined) {
    return <NotFoundPage title={notFound} />;
  }
  if (query.fetchStatus === 'paused' || query.isError) {
    const message = query.fetchStatus === 'paused'
      ? 'Нет соединения. Обновление продолжится после подключения.'
      : errorMessage(query.error);
    return (
      <div className="content-block" role="alert">
        <p>{query.data === undefined ? 'Не удалось загрузить данные.' : 'Показаны данные последней успешной загрузки.'} {message}</p>
        <button className="btn btn-secondary" disabled={query.fetchStatus === 'paused'}
          onClick={() => void query.refetch()}>Повторить попытку</button>
      </div>
    );
  }
  if (query.isPending || query.isFetching) {
    return <p className="meta" role="status">{query.isPending ? 'Загружаем данные…' : 'Обновляем данные…'}</p>;
  }
  return null;
}
