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
  experienceId?: string | null;
  category?: string;
};

export type Experience = {
  id: string;
  name: string;
  category: string;
  vibes: string[];
  duration: number;
  timeOfDay: Array<'morning' | 'afternoon' | 'evening'>;
  budgetTier: 1 | 2 | 3;
  indoor: boolean;
  tags: string[];
};

export type PlanningTip = {
  id: string;
  message: string;
  severity: 'info' | 'warning' | 'tip';
};

export type PackingItem = {
  name: string;
  category: 'essentials' | 'clothing' | 'weather' | 'cultural' | 'gear' | 'extras';
  checked: boolean;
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

export const Assistant = {
  feed: (params: {
    vibes?: string[];
    region?: string;
    budget?: number;
    exclude?: string[];
    limit?: number;
  }) =>
    api
      .get<Destination[]>('/assistant/feed', {
        params: {
          vibes: params.vibes?.join(','),
          region: params.region,
          budget: params.budget,
          exclude: params.exclude?.join(','),
          limit: params.limit,
        },
      })
      .then((r) => r.data),
  itinerary: (body: {
    destinationId: string;
    days: number;
    vibes?: string[];
    budgetTier?: 1 | 2 | 3;
    shuffleSeed?: number;
  }) =>
    api
      .post<{ itinerary: ItineraryDay[]; pool: Experience[] }>('/assistant/itinerary', body)
      .then((r) => r.data),
  tips: (params: {
    destinationId?: string;
    startDate?: string | null;
    days?: number;
    budgetTier?: 1 | 2 | 3;
  }) =>
    api
      .get<PlanningTip[]>('/assistant/tips', {
        params: {
          destinationId: params.destinationId,
          startDate: params.startDate ?? undefined,
          days: params.days,
          budgetTier: params.budgetTier,
        },
      })
      .then((r) => r.data),
  related: (id: string) =>
    api.get<Destination[]>(`/assistant/related/${id}`).then((r) => r.data),
  packing: (body: { destinationId: string; startDate: string | null; days: number; vibes: string[] }) =>
    api.post<PackingItem[]>('/assistant/packing', body).then((r) => r.data),
  recap: (body: {
    itinerary: ItineraryDay[];
    destinationIds?: string[];
    startDate?: string | null;
    days?: number;
  }) => api.post<{ recap: string }>('/assistant/recap', body).then((r) => r.data),
};
