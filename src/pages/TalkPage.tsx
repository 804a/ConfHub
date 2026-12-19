import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import FavoriteButton from '../components/FavoriteButton';
import ScheduleButton from '../components/ScheduleButton';
import TrackBadge from '../components/TrackBadge';
import { QueryStatus } from '../components/QueryStatus';
import NotFoundPage from './NotFoundPage';
import { isId, talkQuery } from '../query/queries';
import { formatDate } from '../utils/format';
import { formatTimeRange } from '../utils/schedule';

export default function TalkPage() {
  const { talkId } = useParams<{ talkId: string }>();
  const query = useQuery(talkQuery(talkId));
  if (!isId(talkId)) return <NotFoundPage title="Доклад не найден" />;

  const talk = query.data;
  if (!talk) return <QueryStatus query={query} notFound="Доклад не найден" />;
  const { speaker } = talk;

  return (
    <section className="page">
      <QueryStatus query={query} />
      <div className="toolbar">
        <div>
          <Link to={`/conferences/${talk.conferenceId}/schedule`} className="back">← К программе</Link>
          <h1>{talk.title}</h1>
          <p className="meta">
            {formatDate(talk.date)} · {formatTimeRange(talk.startTime, talk.endTime)} UTC · {talk.room}
          </p>
        </div>
      </div>
      <article className="content-block">
        <div className="badges-row">
          <TrackBadge track={talk.track} />
          {talk.status === 'CANCELLED' && <span className="meta">Доклад отменён</span>}
        </div>
        <p>{talk.description}</p>
      </article>
      <article className="content-block">
        <h2>Спикер</h2>
        <div className="speaker-inline">
          <span aria-hidden="true" className="speaker-photo speaker-initial">{speaker.name.slice(0, 1)}</span>
          <div>
            <Link to={`/speakers/${speaker.id}`} className="talk-title">{speaker.name}</Link>
            <p className="meta">{speaker.position}, {speaker.company}</p>
            <p>{speaker.bio}</p>
          </div>
        </div>
      </article>
      <div className="talk-actions" key={talk.id}>
        <FavoriteButton talk={talk} />
        <ScheduleButton talk={talk} />
      </div>
    </section>
  );
}
