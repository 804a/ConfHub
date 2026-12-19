import type { Conference, Speaker, Talk } from '../types';
import { request } from './http';
import type {
  ConferenceDto, RoomDto, SavedTalkDto, SpeakerDto, TalkDetailsDto, TalkFilters, TrackDto,
} from './models';

function toConference(dto: ConferenceDto): Conference {
  const { id, name, description, ...venue } = dto;
  return { id: String(id), title: name, shortDescription: description, ...venue };
}

function toSpeaker(dto: SpeakerDto): Speaker {
  return { ...dto, id: String(dto.id) };
}

function toTalk({ talk, speaker, track, room }: TalkDetailsDto): Talk {
  const start = new Date(talk.startTime).toISOString();
  const end = new Date(talk.endTime).toISOString();
  return {
    id: String(talk.id), conferenceId: String(talk.conferenceId), title: talk.title,
    description: talk.description, speakerId: String(speaker.id), speaker: toSpeaker(speaker),
    track: track.name, trackId: String(track.id), room: room.name, roomId: String(room.id),
    date: start.slice(0, 10), startTime: start.slice(11, 16), endTime: end.slice(11, 16), status: talk.status,
  };
}

export const conferenceApi = {
  list: async (signal: AbortSignal) =>
    (await request<ConferenceDto[]>('conferences', 'GET', signal)).map(toConference),
  detail: async (id: string, signal: AbortSignal) =>
    toConference(await request<ConferenceDto>(`conferences/${id}`, 'GET', signal)),
  schedule: async (id: string, signal: AbortSignal) =>
    (await request<TalkDetailsDto[]>(`conferences/${id}/schedule`, 'GET', signal)).map(toTalk),
  tracks: (id: string, signal: AbortSignal) => request<TrackDto[]>(`tracks?conferenceId=${id}`, 'GET', signal),
  rooms: (id: string, signal: AbortSignal) => request<RoomDto[]>(`rooms?conferenceId=${id}`, 'GET', signal),
};

export const talkApi = {
  list: async (id: string, filters: TalkFilters, signal: AbortSignal) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) params.set(key, String(value));
    const query = params.size ? `?${params}` : '';
    return (await request<TalkDetailsDto[]>(`conferences/${id}/talks${query}`, 'GET', signal)).map(toTalk);
  },
  detail: async (id: string, signal: AbortSignal) =>
    toTalk(await request<TalkDetailsDto>(`talks/${id}`, 'GET', signal)),
};

export const speakerApi = {
  detail: async (id: string, signal: AbortSignal) =>
    toSpeaker(await request<SpeakerDto>(`speakers/${id}`, 'GET', signal)),
  talks: async (id: string, signal: AbortSignal) =>
    (await request<TalkDetailsDto[]>(`speakers/${id}/talks`, 'GET', signal)).map(toTalk),
};

export function speakersFromTalks(talks: Talk[]): Speaker[] {
  return [...new Map(talks.map(({ speaker }) => [speaker.id, speaker])).values()];
}

function savedTalkApi(path: 'my-schedule' | 'favorites') {
  return {
    list: async (signal: AbortSignal) =>
      (await request<SavedTalkDto[]>(path, 'GET', signal)).map(item => toTalk(item.details)),
    add: async (id: string) => toTalk((await request<SavedTalkDto>(`${path}/${id}`, 'POST')).details),
    remove: (id: string) => request<void>(`${path}/${id}`, 'DELETE'),
  };
}

export const scheduleApi = savedTalkApi('my-schedule');
export const favoritesApi = savedTalkApi('favorites');
