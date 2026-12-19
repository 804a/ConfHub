import { Link } from 'react-router-dom';
import type { Speaker } from '../types';
import './SpeakerCard.css';

interface Props {
  speaker: Speaker;
  talksCount?: number;
}

export default function SpeakerCard({ speaker, talksCount }: Props) {
  return (
    <article className="card speaker-card">
      <span aria-hidden="true" className="speaker-photo speaker-initial">{speaker.name.slice(0, 1)}</span>
      <h4>{speaker.name}</h4>
      <p className="meta">{speaker.position}, {speaker.company}</p>
      {talksCount !== undefined && <p className="meta">{talksCount} доклад(ов)</p>}
      <Link to={`/speakers/${speaker.id}`} className="btn-link">Подробнее</Link>
    </article>
  );
}