import { useIsMutating, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ApiError, errorMessage } from '../api/http';
import { scheduleQuery } from '../query/queries';
import { useSavedMutation } from '../query/savedTalks';
import type { Talk } from '../types';
import { formatTimeRange } from '../utils/schedule';
import { useOnline } from '../hooks/useOnline';

export default function ScheduleButton({ talk, showAdd = true }: { talk: Talk; showAdd?: boolean }) {
  const query = useQuery(scheduleQuery);
  const { mutation, change, mutationKey, clearing } = useSavedMutation('schedule');
  const pending = useIsMutating({ mutationKey, predicate: entry =>
    (entry.state.variables as { talk?: Talk } | undefined)?.talk?.id === talk.id,
  }) > 0;
  const online = useOnline();
  const selected = query.data?.some(item => item.id === talk.id) ?? false;
  const error = mutation.error;
  const conflict = error instanceof ApiError && error.body?.code === 'SCHEDULE_CONFLICT' ? error.body.details : undefined;

  if (!showAdd && !selected && !error) return null;

  return (
    <div>
      <button className={selected ? 'btn btn-secondary' : 'btn'}
        disabled={!online || pending || clearing || !query.data}
        onClick={() => change({ action: selected ? 'remove' : 'add', talk })}>
        {pending ? 'Обновляем расписание…' : selected ? 'Удалить из расписания' : 'Добавить в моё расписание'}
      </button>
      {error && (
        <div className="conflict-message" role="alert">
          <strong>{conflict ? 'Конфликт расписания' : 'Не удалось изменить расписание'}</strong>
          <p>{errorMessage(error)}</p>
          {conflict && (
            <p>
              <Link to={`/talks/${conflict.conflictingTalkId}`}>{conflict.conflictingTalkTitle}</Link>
              {' · '}
              {formatTimeRange(conflict.conflictingStartTime, conflict.conflictingEndTime)}
            </p>
          )}
          <Link to="/my-schedule">Открыть моё расписание</Link>
        </div>
      )}
    </div>
  );
}
