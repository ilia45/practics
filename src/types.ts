export type Role = 'user' | 'admin';

export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  role: Role;
}

export interface EventProperty {
  key: string;
  value: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  eventDate: string;
  location: string;
  imageUrl: string;
  maxGuests: number | null;
  properties: EventProperty[];
}

export interface Registration {
  id: string;
  eventId: string;
  userId: string;
  comment: string;
  createdAt: string;
}
