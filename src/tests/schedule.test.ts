import { describe, expect, it } from 'vitest';
import { talksOverlap } from '../utils/schedule';
import { parseScheduleFilters, writeScheduleFilters } from '../utils/scheduleFilters';

describe('Пересечение докладов', () => {
  it.each([
    ['10:00', '11:00', '10:00', '12:00', true],
    ['10:00', '11:00', '10:30', '11:30', true],
    ['10:00', '11:00', '10:00', '11:00', true],
    ['10:00', '12:00', '10:30', '11:00', true],
    ['10:00', '11:00', '11:00', '12:00', false],
    ['09:00', '10:00', '11:00', '12:00', false],
  ] as const)('сравнивает %s–%s и %s–%s', (a, b, c, d, overlap) => {
    expect(talksOverlap(a, b, c, d)).toBe(overlap);
    expect(talksOverlap(c, d, a, b)).toBe(overlap);
  });
});

describe('Фильтры расписания в URL', () => {
  const options = { days: ['2025-06-10', '2025-06-11'], tracks: ['Frontend', 'Backend'] as const, speakerIds: ['s2'] };

  it('восстанавливает все фильтры и приводит номер дня к дате', () => {
    const input = new URLSearchParams('day=2&track=backend&level=ADVANCED&speaker=s2&search=PostgreSQL&sort=speaker');
    const filters = parseScheduleFilters(input, options);
    expect(filters).toEqual({
      day: '2025-06-11', track: 'Backend', level: 'ADVANCED', speaker: 's2', room: '', search: 'PostgreSQL', sort: 'speaker',
    });
    const output = writeScheduleFilters(input, filters);
    expect(output.get('day')).toBe('2025-06-11');
    expect(parseScheduleFilters(output, options)).toEqual(filters);
  });

  it('подставляет безопасные значения для неверных параметров', () => {
    const defaults = parseScheduleFilters(new URLSearchParams(), options);
    expect(parseScheduleFilters(new URLSearchParams('day=99&track=bad&speaker=bad&level=bad&sort=bad'), options))
      .toEqual(defaults);
    const reset = writeScheduleFilters(new URLSearchParams('day=2&search=hello&sort=title&unknown=keep'), defaults);
    expect(reset.toString()).toBe('unknown=keep');
  });
});
