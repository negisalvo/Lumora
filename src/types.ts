export interface User {
  id: number;
  email: string;
  name: string | null;
  photoUrl: string | null;
  createdAt?: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  coverImage: string | null;
  startDate: string;
  endDate: string;
  location: string;
  isPrivate: boolean;
  capacity: number | null;
  approvalRequired: boolean;
  organizerId: number;
  themeColor: string;
  createdAt?: string;
}

export interface EventWithStats extends Event {
  organizerName?: string | null;
  organizerEmail?: string | null;
  organizerPhoto?: string | null;
  guestCount: number;
  pendingCount: number;
  waitlistCount: number;
  isRegistered?: boolean;
  registrationStatus?: 'approved' | 'pending' | 'waitlisted' | 'rejected' | null;
}

export interface Registration {
  id: number;
  eventId: number;
  userId: number | null;
  guestName: string;
  guestEmail: string;
  status: 'approved' | 'pending' | 'waitlisted' | 'rejected';
  ticketType: 'free' | 'paid';
  customAnswers: Record<string, string> | null;
  referralCode: string | null;
  createdAt?: string;
}

export interface Calendar {
  id: number;
  name: string;
  description: string | null;
  isPrivate: boolean;
  ownerId: number;
  createdAt?: string;
}

export interface CalendarWithEventCount extends Calendar {
  eventCount: number;
}

export interface Message {
  id: number;
  eventId: number;
  userId: number;
  message: string;
  createdAt: string;
  userName?: string | null;
  userPhoto?: string | null;
}

export interface Referral {
  id: number;
  eventId: number;
  referrerId: number;
  refereeId: number;
  createdAt: string;
}

export interface ReferralStat {
  referrerName: string;
  referrerEmail: string;
  referrerPhoto: string | null;
  inviteCount: number;
}
