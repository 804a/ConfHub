import EmptyState from '../components/EmptyState';

export default function NotFoundPage({ title = 'Страница не найдена' }: { title?: string }) {
  return (
    <section className="page">
      <h1 className="not-found-heading">404</h1>
      <EmptyState
        icon="🔍"
        title={title}
        description="Проверьте адрес или вернитесь к списку конференций."
        action={{ label: 'К конференциям', to: '/conferences' }}
      />
    </section>
  );
}
