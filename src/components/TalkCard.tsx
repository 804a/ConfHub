import { memo } from 'react';
import { Link } from 'react-router-dom';
import type { Talk } from '../types';
import FavoriteButton from './FavoriteButton';
import ScheduleButton from './ScheduleButton';
import TrackBadge from './TrackBadge';

export default memo(function TalkCard({ talk }: { talk: Talk }) {
  return (
    <article className="card talk-card">
      <div className="talk-time">
        <strong>{talk.startTime}–{talk.endTime}</strong>
        <span className="room">{talk.room}</span>
      </div>
      <div className="talk-body">
        <Link to={`/talks/${talk.id}`} className="talk-title">{talk.title}</Link>
        <div className="talk-badges">
          <TrackBadge track={talk.track} />
          {talk.status === 'CANCELLED' && <span className="meta">Доклад отменён</span>}
        </div>
        <Link to={`/speakers/${talk.speakerId}`} className="speaker-link">{talk.speaker.name}</Link>
      </div>
      <div className="talk-actions">
        <FavoriteButton talk={talk} />
        <ScheduleButton talk={talk} showAdd={false} />
      </div>
    </article>
  );
});
