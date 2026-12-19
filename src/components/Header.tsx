import { Link, NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { scheduleQuery } from '../query/queries';
import { useFavorites } from '../query/savedTalks';
import './Header.css';

export default function Header() {
  const scheduleCount = useQuery({ ...scheduleQuery, refetchOnMount: 'always' }).data?.length ?? 0;
  const favoriteCount = useFavorites(true).talks.length;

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
