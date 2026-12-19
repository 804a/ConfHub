import EmptyState from '../components/EmptyState';
import ScheduleGroups from '../components/ScheduleGroups';
import { useFavorites } from '../query/savedTalks';
import { QueryStatus } from '../components/QueryStatus';
import { sortTalksByTime } from '../utils/schedule';

export default function FavoritesPage() {
  const { query, talks: favorites } = useFavorites();

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <h1>Избранное</h1>
          <p className="meta">Всего докладов: {favorites.length} · время UTC</p>
        </div>
      </div>
      <QueryStatus query={query} />
      {query.data && (favorites.length > 0 ? <ScheduleGroups talks={sortTalksByTime(favorites)} /> : (
        <EmptyState
          icon="☆"
          title="В избранном пока ничего нет"
          description="Нажмите звезду рядом с докладом, чтобы сохранить его здесь."
          action={{ label: 'К программе', to: '/schedule' }}
        />
      ))}
    </section>
  );
}
