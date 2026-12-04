import { getTalkById } from '../data/talks';
import type { Talk } from '../types';
import { findScheduleConflict } from '../utils/schedule';

export const STORAGE_KEY = 'confhub.personal';
export const STORAGE_VERSION = 1;

export interface PersonalState {
  scheduleIds: string[];
  favoriteIds: string[];
  groupTimeSlots: boolean;
}

export const personalDefaults: PersonalState = {
  scheduleIds: [],
  favoriteIds: [],
  groupTimeSlots: true,
};

function parseTalks(value: unknown): Talk[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set(value.filter((id): id is string => typeof id === 'string'));
  return [...ids].flatMap(id => getTalkById(id) ?? []);
}

export function parsePersonalState(raw: string | null): PersonalState {
  if (raw === null) return personalDefaults;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('version' in value) ||
        value.version !== STORAGE_VERSION) return personalDefaults;

    const schedule: Talk[] = [];
    for (const talk of parseTalks('scheduleIds' in value ? value.scheduleIds : undefined)) {
      if (!findScheduleConflict(talk, schedule)) schedule.push(talk);
    }

    return {
      scheduleIds: schedule.map(talk => talk.id),
      favoriteIds: parseTalks('favoriteIds' in value ? value.favoriteIds : undefined).map(talk => talk.id),
      groupTimeSlots: 'groupTimeSlots' in value && typeof value.groupTimeSlots === 'boolean'
        ? value.groupTimeSlots
        : personalDefaults.groupTimeSlots,
    };
  } catch {
    return personalDefaults;
  }
}

export function readPersonalState(storage: Storage): PersonalState {
  try {
    return parsePersonalState(storage.getItem(STORAGE_KEY));
  } catch {
    return personalDefaults;
  }
}
