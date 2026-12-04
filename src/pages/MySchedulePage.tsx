import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ScheduleGroups from '../components/ScheduleGroups';
import { clearSchedule, selectSchedule, useAppDispatch, useAppSelector } from '../store/store';
import { sortTalksByTime } from '../utils/schedule';

export default function MySchedulePage() {
  const schedule = useAppSelector(selectSchedule);
  const dispatch = useAppDispatch();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <h1>Моё расписание</h1>
          <p className="meta">Всего докладов: {schedule.length}</p>
        </div>
        {schedule.length > 0 && (
          <button className="btn btn-secondary" onClick={() => setConfirmOpen(true)}>
            Очистить расписание
          </button>
        )}
      </div>

      {schedule.length > 0 ? <ScheduleGroups talks={sortTalksByTime(schedule)} canRemove /> : (
        <EmptyState
          icon="📅"
          title="Ваше расписание пусто"
          description="Откройте программу конференции и добавьте интересующие доклады."
          action={{ label: 'К конференциям', to: '/conferences' }}
        />
      )}

      {confirmOpen && (
        <ConfirmDialog
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            dispatch(clearSchedule());
            setConfirmOpen(false);
          }}
        />
      )}
    </section>
  );
}
