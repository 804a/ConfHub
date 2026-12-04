import { selectIsFavorite, toggleFavorite, useAppDispatch, useAppSelector } from '../store/store';

export default function FavoriteButton({ talkId }: { talkId: string }) {
  const favorite = useAppSelector(state => selectIsFavorite(state, talkId));
  const dispatch = useAppDispatch();

  return (
    <button className="btn btn-secondary" aria-pressed={favorite} onClick={() => dispatch(toggleFavorite(talkId))}>
      {favorite ? '★ В избранном' : '☆ В избранное'}
    </button>
  );
}
