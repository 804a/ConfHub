import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton';
import LevelBadge from '../components/LevelBadge';
import TrackBadge from '../components/TrackBadge';
import NotFoundPage from './NotFoundPage';
import {
  removeScheduleTalk, selectConference, selectIsScheduled, selectSpeaker, selectTalk, tryAddScheduleTalk,
  useAppDispatch, useAppSelector,
} from '../store/store';
import { formatDate } from '../utils/format';
import { formatTimeRange } from '../utils/schedule';
import type { Talk } from '../types';

export default function TalkPage() {
  const { talkId } = useParams<{ talkId: string }>();
  const talk = useAppSelector(state => selectTalk(state, talkId));
  return talk ? <TalkDetails key={talk.id} talk={talk} /> : <NotFoundPage title="Доклад не найден" />;
}

function TalkDetails({ talk }: { talk: Talk }) {
  const dispatch = useAppDispatch();
  const speaker = useAppSelector(state => selectSpeaker(state, talk.speakerId));
  const conference = useAppSelector(state => selectConference(state, talk.conferenceId));
  const inSchedule = useAppSelector(state => selectIsScheduled(state, talk.id));
  const [conflictId, setConflictId] = useState<string>();
  const conflict = useAppSelector(state =>
    conflictId && selectIsScheduled(state, conflictId) ? selectTalk(state, conflictId) : undefined,
  );

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          {conference && (
            <Link to={`/conferences/${conference.id}/schedule`} className="back">
              ← К программе
            </Link>
          )}
          <h1>{talk.title}</h1>
          <p className="meta">
            {formatDate(talk.date)} · {formatTimeRange(talk.startTime, talk.endTime)} · {talk.room}
          </p>
        </div>
      </div>

      <article className="content-block">
        <div className="badges-row">
          <TrackBadge track={talk.track} />
          <LevelBadge level={talk.level} />
        </div>
        <p>{talk.description}</p>
      </article>

      {speaker && (
        <article className="content-block">
          <h2>Спикер</h2>
          <div className="speaker-inline">
            <img src={speaker.photoUrl} alt={speaker.name} className="speaker-photo" />
            <div>
              <Link to={`/speakers/${speaker.id}`} className="talk-title">
                {speaker.name}
              </Link>
              <p className="meta">
                {speaker.position}, {speaker.company}
              </p>
              <p>{speaker.bio}</p>
            </div>
          </div>
        </article>
      )}

      <div className="talk-actions">
        <FavoriteButton talkId={talk.id} />
        {inSchedule ? (
          <button className="btn btn-secondary" onClick={() => {
            dispatch(removeScheduleTalk(talk.id));
            setConflictId(undefined);
          }}>
            Удалить из расписания
          </button>
        ) : (
          <button className="btn" onClick={() => setConflictId(dispatch(tryAddScheduleTalk(talk.id))?.id)}>
            Добавить в моё расписание
          </button>
        )}
      </div>

      {conflict && !inSchedule && (
        <div className="conflict-message" role="alert">
          <strong>Конфликт расписания</strong>
          <p>«{talk.title}» ({formatTimeRange(talk.startTime, talk.endTime)}) пересекается по времени
            с уже выбранным докладом «{conflict.title}» ({formatTimeRange(conflict.startTime, conflict.endTime)}).</p>
          <button className="btn-link" onClick={() => setConflictId(undefined)}>Понятно</button>
        </div>
      )}
    </section>
  );
}
