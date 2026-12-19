export interface ConferenceDto {
  id: number;
  name: string;
  description: string;
  city: string;
  venue: string;
  startDate: string;
  endDate: string;
}

export interface SpeakerDto {
  id: number;
  name: string;
  position: string;
  company: string;
  bio: string;
}

export interface TrackDto {
  id: number;
  conferenceId: number;
  name: string;
  description: string;
}

export interface RoomDto {
  id: number;
  conferenceId: number;
  name: string;
  capacity: number;
}

export interface TalkDto {
  id: number;
  conferenceId: number;
  speakerId: number;
  trackId: number;
  roomId: number;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  status: 'ACTIVE' | 'CANCELLED';
}

export interface TalkDetailsDto {
  talk: TalkDto;
  speaker: SpeakerDto;
  track: TrackDto;
  room: RoomDto;
  conference: ConferenceDto;
}

export interface SavedTalkDto {
  id: number;
  talkId: number;
  createdAt: string;
  details: TalkDetailsDto;
}

export interface TalkFilters {
  trackId?: number;
  speakerId?: number;
  roomId?: number;
  search?: string;
  date?: string;
}

export interface ConflictDetails {
  conflictingTalkId: number;
  conflictingTalkTitle: string;
  conflictingStartTime: string;
  conflictingEndTime: string;
}

export interface ErrorResponse {
  status: number;
  code: string;
  message: string;
  details?: ConflictDetails | null;
}
