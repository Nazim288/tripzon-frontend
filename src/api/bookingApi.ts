import { apiFetch } from "./client";

export type AvailabilityRequest = { accommodationId: number; unitId?: number; checkIn: string; checkOut: string; adults: number; children: number };
export type AvailabilityResponse = { available: boolean; accommodationId: number; unitId?: number | null; checkIn: string; checkOut: string; nights: number; adults: number; children: number; pricePerNight: number; totalPrice: number; currency: string; provider: string; message: string };
export type CreateBookingRequest = AvailabilityRequest & { guestFirstName: string; guestLastName: string; guestEmail: string; guestPhone: string; specialRequests?: string | null };
export type BookingResponse = { id: number; bookingNumber: string; accommodationId: number; unitId?: number | null; accommodationName: string; unitName?: string | null; checkIn: string; checkOut: string; nights: number; adults: number; children: number; guestFirstName: string; guestLastName: string; guestEmail: string; guestPhone: string; pricePerNight: number; totalPrice: number; currency: string; status: string; paymentStatus: string; specialRequests?: string | null; createdAt: string };
export type PaymentResponse = { bookingId: number; bookingNumber: string; bookingStatus: string; paymentStatus: string; provider: string; message: string };

async function json<T>(r: Response): Promise<T> { if (!r.ok) { const t=await r.text().catch(()=>""); throw new Error(t || `API error: ${r.status}`); } return r.json() as Promise<T>; }
export const bookingApi = {
  async availability(payload: AvailabilityRequest) { return json<AvailabilityResponse>(await apiFetch("/api/bookings/availability", { method:"POST", body:JSON.stringify(payload) })); },
  async create(payload: CreateBookingRequest) { return json<BookingResponse>(await apiFetch("/api/bookings", { method:"POST", body:JSON.stringify(payload) })); },
  async pay(id: number) { return json<PaymentResponse>(await apiFetch(`/api/bookings/${id}/pay`, { method:"POST" })); },
  async my() { return json<BookingResponse[]>(await apiFetch("/api/bookings/my")); },
};
