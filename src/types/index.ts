export type Track = string;
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface Conference {
  id: string;
  title: string;
  shortDescription: string;
  city: string;
  venue: string;
  startDate: string;
  endDate: string;
}

export interface Speaker {
  id: string;
  name: string;
  position: string;
  company: string;
  bio: string;
}

export interface Talk {
  id: string;
  conferenceId: string;
  title: string;
  description: string;
  speakerId: string;
  speaker: Speaker;
  track: Track;
  trackId: string;
  date: string;
  startTime: string;
  endTime: string;
  room: string;
  roomId: string;
  status: 'ACTIVE' | 'CANCELLED';
}
