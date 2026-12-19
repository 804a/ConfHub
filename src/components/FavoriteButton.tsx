import { errorMessage } from '../api/http';
import { useFavorite, useSavedMutation } from '../query/savedTalks';
import type { Talk } from '../types';
import { useOnline } from '../hooks/useOnline';

export default function FavoriteButton({ talk }: { talk: Talk }) {
  const { ready, pending, favorite, error } = useFavorite(talk.id);
  const { change } = useSavedMutation('favorites');
  const online = useOnline();

  return (
    <div>
      <button className="btn btn-secondary" aria-pressed={favorite} disabled={!online || pending || !ready}
        onClick={() => change({ action: favorite ? 'remove' : 'add', talk })}>
        {favorite ? '★ В избранном' : '☆ В избранное'}
      </button>
      {error && <p className="meta" role="alert">{errorMessage(error)}</p>}
    </div>
  );
}
