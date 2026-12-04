import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import CatalogGate from './components/CatalogGate';
import ConferencesPage from './pages/ConferencesPage';
import ConferencePage from './pages/ConferencePage';
import SchedulePage from './pages/SchedulePage';
import TalkPage from './pages/TalkPage';
import SpeakerPage from './pages/SpeakerPage';
import MySchedulePage from './pages/MySchedulePage';
import FavoritesPage from './pages/FavoritesPage';
import NotFoundPage from './pages/NotFoundPage';
import './pages/SchedulePage.css';

export function AppRoutes() {
  return (
    <>
      <Header />
      <main className="shell">
        <Routes>
          <Route element={<CatalogGate />}>
            <Route path="/" element={<ConferencesPage />} />
            <Route path="/conferences" element={<ConferencesPage />} />
            <Route path="/conferences/:conferenceId" element={<ConferencePage />} />
            <Route path="/conferences/:conferenceId/schedule" element={<SchedulePage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/talks/:talkId" element={<TalkPage />} />
            <Route path="/speakers/:speakerId" element={<SpeakerPage />} />
            <Route path="/my-schedule" element={<MySchedulePage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
