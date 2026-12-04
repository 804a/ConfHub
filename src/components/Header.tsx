import { Link, NavLink } from 'react-router-dom';
import { selectFavoriteCount, selectScheduleCount, useAppSelector } from '../store/store';
import './Header.css';

export default function Header() {
  const scheduleCount = useAppSelector(selectScheduleCount);
  const favoriteCount = useAppSelector(selectFavoriteCount);

  return (
    <header className="topbar">
      <Link to="/" className="brand">ConfHub</Link>
      <nav className="topbar-right" aria-label="Основная навигация">
        <NavLink to="/conferences" end>Конференции</NavLink>
        <NavLink to="/my-schedule">
          Моё расписание {scheduleCount > 0 && <span className="nav-badge">{scheduleCount}</span>}
        </NavLink>
        <NavLink to="/favorites">
          Избранное {favoriteCount > 0 && <span className="nav-badge">{favoriteCount}</span>}
        </NavLink>
      </nav>
    </header>
  );
}
