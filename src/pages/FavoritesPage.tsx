import EmptyState from '../components/EmptyState';
import ScheduleGroups from '../components/ScheduleGroups';
import { selectFavorites, useAppSelector } from '../store/store';
import { sortTalksByTime } from '../utils/schedule';

export default function FavoritesPage() {
  const favorites = useAppSelector(selectFavorites);

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <h1>Избранное</h1>
          <p className="meta">Всего докладов: {favorites.length}</p>
        </div>
      </div>
      {favorites.length > 0 ? <ScheduleGroups talks={sortTalksByTime(favorites)} /> : (
        <EmptyState
          icon="☆"
          title="В избранном пока ничего нет"
          description="Нажмите звезду рядом с докладом, чтобы сохранить его здесь."
          action={{ label: 'К программе', to: '/schedule' }}
        />
      )}
    </section>
  );
}
