import type { ActivityDifficultyLevel } from '@africatourismgate/types';
import type { ProductGalleryImage } from '../shared/product-images';

export interface ActivitySearchQuery {
  destination?: string;
  date: string;
  participants?: number;
  page?: number;
  limit?: number;
}

export interface ActivityBrowseQuery {
  destination?: string;
  search?: string;
  participants?: number;
  page?: number;
  limit?: number;
}

export interface ActivitySearchResult {
  id: string;
  title: string;
  durationMinutes: number | null;
  priceCents: number;
  currency: string;
  destination: string;
  latitude?: number | null;
  longitude?: number | null;
  providerName: string;
  availableSchedulesCount: number;
  nextStartDatetime?: string;
  imageUrl?: string | null;
  difficultyLevel?: ActivityDifficultyLevel | null;
  allowBookingRequestsWhenUnavailable?: boolean;
  averageRating?: number | null;
  reviewCount?: number;
}

export interface ActivityDetailQuery {
  /** Omit to load activity metadata without schedule offers. */
  date?: string;
  participants?: number;
}

export interface ActivityScheduleOffer {
  scheduleId: string;
  startDatetime: string;
  capacity: number;
  bookedCount: number;
  remainingPlaces: number;
  priceCents: number;
  currency: string;
}

export interface ActivityItineraryStop {
  id: string;
  stopOrder: number;
  name: string;
  latitude: number;
  longitude: number;
  description: string | null;
  durationMinutes?: number | null;
}

export interface ActivityDetail {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number | null;
  priceCents: number;
  currency: string;
  destination: string;
  providerName: string;
  date: string;
  participants: number;
  schedules: ActivityScheduleOffer[];
  images?: ProductGalleryImage[];
  itineraryStops?: ActivityItineraryStop[];
  difficultyLevel?: ActivityDifficultyLevel | null;
  allowBookingRequestsWhenUnavailable?: boolean;
  averageRating?: number | null;
  reviewCount?: number;
}
