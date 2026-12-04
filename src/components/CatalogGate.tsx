import { useEffect } from 'react';
import { Outlet, useSearchParams } from 'react-router-dom';
import { loadCatalog, selectCatalogStatus, useAppDispatch, useAppSelector } from '../store/store';
import EmptyState from './EmptyState';

export default function CatalogGate() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectCatalogStatus);
  const [params, setParams] = useSearchParams();
  const simulateError = params.get('mockError') === '1';

  useEffect(() => {
    if (status === 'idle') void dispatch(loadCatalog(simulateError));
  }, [dispatch, simulateError, status]);

  if (status === 'idle' || status === 'loading') {
    return <p className="content-block" role="status">Загружаем данные конференций…</p>;
  }

  if (status === 'error') {
    const retry = () => {
      const next = new URLSearchParams(params);
      next.delete('mockError');
      setParams(next, { replace: true });
      void dispatch(loadCatalog(false));
    };

    return (
      <div role="alert">
        <EmptyState
          icon="⚠️"
          title="Не удалось загрузить данные конференций"
          description="Попробуйте загрузить каталог ещё раз."
          action={{ label: 'Повторить попытку', onClick: retry }}
        />
      </div>
    );
  }

  return <Outlet />;
}
