import { useEffect, useRef } from 'react';

interface Props {
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDialog({ onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="clear-schedule-title"
      aria-describedby="clear-schedule-description"
      onCancel={event => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="clear-schedule-title">Очистить моё расписание?</h2>
      <p id="clear-schedule-description">Все доклады будут удалены из личного расписания.</p>
      <div className="talk-actions">
        <button className="btn btn-secondary" onClick={onCancel} autoFocus>Отмена</button>
        <button className="btn btn-danger" onClick={onConfirm}>Очистить расписание</button>
      </div>
    </dialog>
  );
}
