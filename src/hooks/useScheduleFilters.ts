import { useSearchParams } from 'react-router-dom';
import { parseScheduleFilters, writeScheduleFilters } from '../utils/scheduleFilters';
import type { ScheduleFilters } from '../utils/scheduleFilters';

export function useScheduleFilters(options: Parameters<typeof parseScheduleFilters>[1]) {
  const [params, setParams] = useSearchParams();
  const defaults = parseScheduleFilters(new URLSearchParams(), options);
  const filters = parseScheduleFilters(params, options);

  function update(patch: Partial<ScheduleFilters>) {
    setParams(writeScheduleFilters(params, { ...filters, ...patch }), { replace: 'search' in patch });
  }

  function reset() {
    setParams(writeScheduleFilters(params, defaults));
  }

  return { filters, update, reset };
}
