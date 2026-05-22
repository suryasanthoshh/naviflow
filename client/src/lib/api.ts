import axios, { type AxiosError } from 'axios';
import { toast } from 'sonner';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.response.use(
  (r) => r,
  (err: AxiosError<{ error?: string }>) => {
    const message = err.response?.data?.error ?? err.message ?? 'Network error';
    if (err.code !== 'ERR_CANCELED') {
      console.warn('[api]', err.config?.url, message);
    }
    return Promise.reject(err);
  },
);

export const showApiError = (err: unknown, fallback = 'Something went wrong') => {
  const message =
    (err as AxiosError<{ error?: string }>)?.response?.data?.error ??
    (err as Error)?.message ??
    fallback;
  toast.error(message);
};

export type Destination = {
  id: string;
  name: string;
  country: string;
  region: 'Middle East' | 'India' | 'Other';
  coords: { lat: number; lng: number };
  image: string;
  tagline: string;
  vibes: string[];
  budgetTier: 1 | 2 | 3;
  bestMonths: string[];
  currency: string;
  language: string[];
  visaInfo: string;
  highlights: string[];
  avgDailyCost: { budget: number; mid: number; luxury: number };
  tips: string[];
};

export type ItineraryBlock = {
  time: 'morning' | 'afternoon' | 'evening';
  title: string;
  notes?: string;
  placeId?: string;
};

export type ItineraryDay = {
  id: string;
  date?: string;
  label: string;
  blocks: ItineraryBlock[];
};

export type Trip = {
  id: string;
  title: string;
  destinationId: string | null;
  startDate: string | null;
  endDate: string | null;
  itinerary: ItineraryDay[];
  status: 'planning' | 'upcoming' | 'completed';
  budget: Record<string, number> | null;
  rating: number | null;
  notes: string | null;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChecklistItem = {
  id: string;
  label: string;
  done: boolean;
  note: string | null;
  position: number;
};

export type Checklist = {
  id: string;
  tripId: string | null;
  title: string;
  category: 'documents' | 'packing' | 'predeparture' | 'cultural' | 'custom';
  items: ChecklistItem[];
};

export type Expense = {
  id: string;
  tripId: string;
  category: 'food' | 'transport' | 'lodging' | 'activities' | 'shopping' | 'other';
  amount: number;
  currency: string;
  label: string | null;
  createdAt: string;
};

export const Destinations = {
  list: () => api.get<Destination[]>('/destinations').then((r) => r.data),
  feed: (params: { vibes?: string[]; region?: string; budget?: number; exclude?: string[] }) =>
    api
      .get<Destination[]>('/destinations/feed', {
        params: {
          vibes: params.vibes?.join(','),
          region: params.region,
          budget: params.budget,
          exclude: params.exclude?.join(','),
        },
      })
      .then((r) => r.data),
  get: (id: string) => api.get<Destination>(`/destinations/${id}`).then((r) => r.data),
};

export const Trips = {
  list: () => api.get<Trip[]>('/trips').then((r) => r.data),
  get: (id: string) => api.get<Trip>(`/trips/${id}`).then((r) => r.data),
  create: (data: Partial<Trip>) => api.post<Trip>('/trips', data).then((r) => r.data),
  update: (id: string, data: Partial<Trip>) => api.put<Trip>(`/trips/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/trips/${id}`).then(() => true),
};

export const Checklists = {
  list: () => api.get<Checklist[]>('/checklists').then((r) => r.data),
  forTrip: (tripId: string) => api.get<Checklist[]>(`/checklists/trip/${tripId}`).then((r) => r.data),
  create: (data: { title: string; category?: Checklist['category']; tripId?: string | null; items?: string[] }) =>
    api.post<Checklist>('/checklists', data).then((r) => r.data),
  addItem: (listId: string, label: string) =>
    api.post<Checklist>(`/checklists/${listId}/items`, { label }).then((r) => r.data),
  updateItem: (itemId: string, data: Partial<ChecklistItem>) =>
    api.put<Checklist>(`/checklists/items/${itemId}`, data).then((r) => r.data),
  deleteItem: (itemId: string) =>
    api.delete<Checklist>(`/checklists/items/${itemId}`).then((r) => r.data),
  remove: (id: string) => api.delete(`/checklists/${id}`).then(() => true),
};

export const Memory = {
  profile: () => api.get('/memory').then((r) => r.data),
  event: (type: string, destinationId?: string, metadata?: Record<string, unknown>) =>
    api.post('/memory/event', { type, destinationId, metadata }).then((r) => r.data),
  reset: () => api.delete('/memory').then(() => true),
};

export const Expenses = {
  forTrip: (tripId: string) => api.get<Expense[]>(`/expenses/trip/${tripId}`).then((r) => r.data),
  create: (data: Omit<Expense, 'id' | 'createdAt'>) =>
    api.post<Expense>('/expenses', data).then((r) => r.data),
  remove: (id: string) => api.delete(`/expenses/${id}`).then(() => true),
};

export const Preferences = {
  get: () => api.get('/preferences').then((r) => r.data),
  update: (data: Record<string, unknown>) => api.put('/preferences', data).then((r) => r.data),
  exportAll: () => api.post('/preferences/export').then((r) => r.data),
  wipe: () => api.post('/preferences/wipe').then(() => true),
};

export const AIStatus = {
  check: () => api.get<{ enabled: boolean }>('/ai/status').then((r) => r.data),
};
