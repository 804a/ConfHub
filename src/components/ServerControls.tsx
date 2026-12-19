import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { debugStatuses, setApiDebug, type DebugSettings } from '../api/http';
import { useOnline } from '../hooks/useOnline';

export default function ServerControls() {
  const online = useOnline();
  const client = useQueryClient();
  const [settings, setSettings] = useState<DebugSettings>({ delay: 0, status: '', target: 'all' });

  function update(patch: Partial<DebugSettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    setApiDebug(next);
  }

  return (
    <div className="server-controls">
      {!online && <p role="status">Нет соединения. Сохранённые данные могут быть неактуальны.</p>}
      <button className="btn-link" disabled={!online} onClick={() => void client.invalidateQueries()}>
        Обновить данные
      </button>
      {import.meta.env.DEV && (
        <details>
          <summary>Отладка API</summary>
          <div className="filter-panel">
            <label>Задержка, мс <input type="number" min={0} max={5000} step={1} value={settings.delay}
              onChange={event => update({ delay: Math.max(0, Math.min(5000, Math.trunc(Number(event.target.value)))) })} />
            </label>
            <label>Принудительный статус <select value={settings.status}
              onChange={event => update({ status: debugStatuses.find(status => status === Number(event.target.value)) ?? '' })}>
              <option value="">Выключен</option>
              {debugStatuses.map(status => <option key={status} value={status}>{status}</option>)}
            </select></label>
            <label>Запросы <select value={settings.target}
              onChange={event => update({ target: event.target.value === 'reads' ? 'reads' :
                event.target.value === 'writes' ? 'writes' : 'all' })}>
              <option value="all">Все</option><option value="reads">Чтение</option><option value="writes">Изменения</option>
            </select></label>
          </div>
        </details>
      )}
    </div>
  );
}
