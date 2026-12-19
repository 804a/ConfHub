import { useOnline } from '../hooks/useOnline';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ScheduleGroups from '../components/ScheduleGroups';
import { QueryStatus } from '../components/QueryStatus';
import { scheduleQuery } from '../query/queries';
import { useSavedMutation } from '../query/savedTalks';
import { errorMessage } from '../api/http';
import { sortTalksByTime } from '../utils/schedule';

export default function MySchedulePage() {
  const query = useQuery({ ...scheduleQuery, refetchInterval: 30_000, refetchIntervalInBackground: false });
  const { change, mutation, pending } = useSavedMutation('schedule');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const online = useOnline();
  const schedule = query.data;

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <h1>Моё расписание</h1>
          {schedule && <p className="meta">Всего докладов: {schedule.length} · время UTC</p>}
        </div>
        {!!schedule?.length && (
          <button className="btn btn-secondary" disabled={!online || pending > 0} onClick={() => setConfirmOpen(true)}>
            {mutation.isPending ? 'Очищаем расписание…' : 'Очистить расписание'}
          </button>
        )}
      </div>
      <QueryStatus query={query} />
      {mutation.isError && <p role="alert">{errorMessage(mutation.error)}</p>}
      {schedule && (schedule.length > 0 ? <ScheduleGroups talks={sortTalksByTime(schedule)} /> : (
        <EmptyState
          icon="📅"
          title="Ваше расписание пусто"
          description="Откройте программу конференции и добавьте интересующие доклады."
          action={{ label: 'К конференциям', to: '/conferences' }}
        />
      ))}
      {confirmOpen && schedule && (
        <ConfirmDialog onCancel={() => setConfirmOpen(false)} onConfirm={() => {
          change({ action: 'clear', talks: schedule });
          setConfirmOpen(false);
        }} />
      )}
    </section>
  );
}
