import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import { QueryStatus } from '../components/QueryStatus';
import TalkCard from '../components/TalkCard';
import NotFoundPage from './NotFoundPage';
import { isId, speakerQuery, speakerTalksQuery } from '../query/queries';
import { sortTalksByTime } from '../utils/schedule';
import type { Speaker } from '../types';

export default function SpeakerPage() {
  const { speakerId } = useParams<{ speakerId: string }>();
  const query = useQuery(speakerQuery(speakerId));
  if (!isId(speakerId)) return <NotFoundPage title="Спикер не найден" />;

  return (
    <>
      <QueryStatus query={query} notFound="Спикер не найден" />
      {query.data && <SpeakerDetails speaker={query.data} />}
    </>
  );
}

function SpeakerDetails({ speaker }: { speaker: Speaker }) {
  const query = useQuery(speakerTalksQuery(speaker.id));
  const talks = query.data && sortTalksByTime(query.data);

  return (
    <section className="page">
      <div className="toolbar">
        <div>
          <Link to="/conferences" className="back">← К конференциям</Link>
          <h1>{speaker.name}</h1>
          <p className="meta">{speaker.position}, {speaker.company}</p>
        </div>
      </div>
      <article className="content-block speaker-profile">
        <span aria-hidden="true" className="speaker-photo large speaker-initial">{speaker.name.slice(0, 1)}</span>
        <p>{speaker.bio}</p>
      </article>
      <section className="content-block">
        <h2>Доклады</h2>
        <QueryStatus query={query} />
        {talks && (talks.length === 0 ? (
          <EmptyState icon="🎤" title="У этого спикера пока нет докладов" />
        ) : (
          <div className="talk-list">{talks.map(talk => <TalkCard key={talk.id} talk={talk} />)}</div>
        ))}
      </section>
    </section>
  );
}
