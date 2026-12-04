import { memo } from 'react';
import { Link } from 'react-router-dom';
import { removeScheduleTalk, selectSpeaker, useAppDispatch, useAppSelector } from '../store/store';
import type { Talk } from '../types';
import FavoriteButton from './FavoriteButton';
import TrackBadge from './TrackBadge';
import LevelBadge from './LevelBadge';

interface Props {
  talk: Talk;
  canRemove?: boolean;
}

export default memo(function TalkCard({ talk, canRemove }: Props) {
  const speaker = useAppSelector(state => selectSpeaker(state, talk.speakerId));
  const dispatch = useAppDispatch();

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
          <LevelBadge level={talk.level} />
        </div>
        {speaker && <Link to={`/speakers/${speaker.id}`} className="speaker-link">{speaker.name}</Link>}
      </div>
      <div className="talk-actions">
        <FavoriteButton talkId={talk.id} />
        {canRemove && (
          <button className="btn btn-secondary" onClick={() => dispatch(removeScheduleTalk(talk.id))}>
            Удалить из расписания
          </button>
        )}
      </div>
    </article>
  );
});
