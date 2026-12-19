import type { ServiceTemplate } from "../types/instructorTariffs";
import { apiFetch, fetchWithTimeout } from "./client";
export type Instructor = {
    resortCode?: string;
    id: number;
    type: string;
    directions?: string[];
    firstName?: string;
    lastName?: string;
    publicName?: string;
    profileImageUrl?: string;
    description?: string;
    experienceYears?: number;
    pricePerHour?: number;
    currency?: string;
    languages?: string;
    hasOwnEquipment?: boolean;
    worksWithChildren?: boolean;
    worksWithBeginners?: boolean;
    worksWithAdvanced?: boolean;
    worksWithAmateurs?: boolean;
    rating?: number;
    slug?: string;
    videoUrl?: string;
};
export type InstructorProfile = {
    resortCode?: string;
    id: number;
    personId: number;
    type: string;
    directions?: string[];
    firstName?: string;
    lastName?: string;
    publicName?: string;
    profileImageUrl?: string;
    description?: string;
    experienceYears?: number;
    languages?: string;
    hasOwnEquipment?: boolean;
    worksWithChildren?: boolean;
    worksWithBeginners?: boolean;
    worksWithAdvanced?: boolean;
    worksWithAmateurs?: boolean;
    videoUrl?: string;
    workArea?: string;
    certifications?: string;
    rating?: number;
    slug?: string;
    status: string;
    verificationStatus: string;
    verificationComment?: string;
    rejectionReason?: string;
    suspensionReason?: string;
    pendingProfileChange?: InstructorProfileChange;
};
export type InstructorImage = {
    id: number;
    entityType: string;
    entityId: number;
    imageUrl: string;
    altText?: string;
    sortOrder: number;
    mainImage: boolean;
    isActive: boolean;
};
export type InstructorProfileChange = {
    id: number;
    instructorId: number;
    instructorName?: string;
    status: string;
    requestedProfile: any;
    currentProfile?: any;
    adminReason?: string;
    currentImages?: InstructorImage[];
    pendingImages?: InstructorImage[];
    createdAt: string;
};
export type ServiceOffer = {
    id?: number;
    activityType: string;
    serviceType: string;
    priceUnit: string;
    name: string;
    description?: string;
    price: number;
    currency: string;
    durationMinutes: number;
    minParticipants: number;
    maxParticipants: number;
    isActive: boolean;
};
export type ScheduleSlot = {
    id?: number;
    instructorId?: number;
    availableDate: string;
    startTime: string;
    endTime: string;
    available: boolean;
    isActive: boolean;
};
export type InstructorBooking = {
    id: number;
    instructorId: number;
    customerId: number;
    customerName?: string;
    instructorName?: string;
    serviceOfferId: number;
    serviceName: string;
    activityType?: string;
    serviceType?: string;
    startAt: string;
    endAt: string;
    participantsCount: number;
    customerNote?: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    bookingFeePercent: number;
    bookingFeeAmount: number;
    currency: string;
    paymentExpiresAt?: string;
    conversationId?: number;
    customerCompletedAt?: string;
    instructorCompletedAt?: string;
    completionProblem?: string;
    cancellationReason?: string;
    createdAt: string;
};
export type BookingReview = {
    id: number;
    instructorBookingId: number;
    userName?: string;
    targetType: "INSTRUCTOR" | "STUDENT";
    targetId: number;
    rating: number;
    comment?: string;
    approved: boolean;
    blocked: boolean;
    moderationReason?: string;
    publishedAt?: string;
    updatedAt?: string;
};
export type InstructorApplicationAdmin = {
    resortCode?: string;
    instructorId: number;
    personId?: number;
    accountFirstName?: string;
    accountLastName?: string;
    accountMiddleName?: string;
    birthDate?: string;
    email?: string;
    phone?: string;
    type: string;
    directions?: string[];
    publicName?: string;
    description?: string;
    experienceYears?: number;
    languages?: string;
    workArea?: string;
    certifications?: string;
    status: string;
    verificationStatus: string;
    rejectionReason?: string;
    suspensionReason?: string;
    legalFirstName?: string;
    legalLastName?: string;
    legalMiddleName?: string;
    passportSeries?: string;
    passportNumber?: string;
    passportIssuedBy?: string;
    taxId?: string;
    licenseNumber?: string;
    documents: InstructorDocument[];
    images: InstructorImage[];
    submittedAt?: string;
};
export type InstructorDocument = {
    id: number;
    type: string;
    documentNumber?: string;
    fileUrl?: string;
    comment?: string;
    verified?: boolean;
    isActive?: boolean;
};
export type Payment = {
    paymentId: number;
    bookingId: number;
    amount: number;
    currency: string;
    status: string;
    provider: string;
    paymentUrl?: string;
};
export class ApiError extends Error {
    status: number;
    body?: unknown;
    constructor(status: number, message: string, body?: unknown) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.body = body;
    }
}
async function responseError(r: Response): Promise<ApiError> {
    const contentType = r.headers.get("content-type") || "";
    let body: unknown;
    let message = `API error: ${r.status}`;
    try {
        if (contentType.includes("application/json")) {
            body = await r.json();
            if (body && typeof body === "object") {
                const b = body as Record<string, unknown>;
                const candidate = b.message ?? b.error ?? b.detail ?? b.title;
                if (typeof candidate === "string" && candidate.trim())
                    message = candidate;
            }
        }
        else {
            const text = await r.text();
            body = text;
            if (text.trim())
                message = text;
        }
    }
    catch { /* keep fallback */ }
    return new ApiError(r.status, message, body);
}
async function json<T>(request: Response | Promise<Response>): Promise<T> {
    const r = await request;
    if (!r.ok)
        throw await responseError(r);
    if (r.status === 204)
        return undefined as T;
    const text = await r.text();
    return text ? JSON.parse(text) as T : undefined as T;
}
async function empty(request: Response | Promise<Response>): Promise<void> {
    const r = await request;
    if (!r.ok)
        throw await responseError(r);
}
export const instructorApi = {
    list: (type?: string, resortCode = "arkhyz") => json<Instructor[]>(fetchWithTimeout(`/api/instructors?resortCode=${encodeURIComponent(resortCode)}${type ? `&type=${encodeURIComponent(type)}` : ""}`)),
    get: (id: number) => json<Instructor>(fetchWithTimeout(`/api/instructors/${id}`)),
    images: (id: number) => json<any[]>(fetchWithTimeout(`/api/images/INSTRUCTOR/${id}`)),
    services: (id: number) => json<ServiceOffer[]>(fetchWithTimeout(`/api/instructors/${id}/services`)),
    availability: (id: number, date: string) => json<{ startTime: string; endTime: string; state: "OPEN" | "REQUEST" | "BOOKED" | "CLOSED" | "PAST" }[]>(fetchWithTimeout(`/api/instructors/${id}/availability?date=${encodeURIComponent(date)}`)),
    calendar: (month: string) => json<InstructorBooking[]>(apiFetch(`/api/instructor-bookings/instructor/calendar?month=${encodeURIComponent(month + "-01")}`)),
    schedule: (id: number, date?: string) => json<ScheduleSlot[]>(fetchWithTimeout(`/api/instructors/${id}/schedule${date ? `?date=${date}` : ""}`)),
    me: (signal?: AbortSignal) => json<InstructorProfile | undefined>(apiFetch("/api/instructor/me", { signal })),
    createProfile: (q: any) => json<InstructorProfile>(apiFetch("/api/instructor/me", { method: "POST", body: JSON.stringify(q) })),
    updateProfile: (q: any) => json<InstructorProfile>(apiFetch("/api/instructor/me", { method: "PUT", body: JSON.stringify(q) })),
    uploadProfileImage: async (file: File) => { const fd = new FormData(); fd.append("file", file); return json<{
        url: string;
    }>(apiFetch("/api/instructor/me/profile-image", { method: "POST", body: fd })); },
    myImages: () => json<InstructorImage[]>(apiFetch("/api/instructor/me/images")),
    uploadImage: async (file: File, mainImage = false) => { const fd = new FormData(); fd.append("file", file); fd.append("mainImage", String(mainImage)); return json<InstructorImage>(apiFetch("/api/instructor/me/images", { method: "POST", body: fd })); },
    deleteImage: (id: number) => empty(apiFetch(`/api/instructor/me/images/${id}`, { method: "DELETE" })),
    submitVerification: (q: any) => json<InstructorProfile>(apiFetch("/api/instructor/me/verification", { method: "POST", body: JSON.stringify(q) })),
    myServices: () => json<ServiceOffer[]>(apiFetch("/api/instructor/me/services")),
    addService: (q: ServiceOffer) => json<ServiceOffer>(apiFetch("/api/instructor/me/services", { method: "POST", body: JSON.stringify(q) })),
    updateService: (id: number, q: ServiceOffer) => json<ServiceOffer>(apiFetch(`/api/instructor/me/services/${id}`, { method: "PUT", body: JSON.stringify(q) })),
    deleteService: (id: number) => empty(apiFetch(`/api/instructor/me/services/${id}`, { method: "DELETE" })),
    saveServiceTemplate: (q: ServiceTemplate, editing: boolean) => json<ServiceOffer[]>(apiFetch("/api/instructor/me/services/templates", { method: editing ? "PUT" : "POST", body: JSON.stringify(q) })),
    deleteServiceTemplate: (activity: string, type: string) => empty(apiFetch(`/api/instructor/me/services/templates/${encodeURIComponent(activity)}/${encodeURIComponent(type)}`, { method: "DELETE" })),
    mySchedule: () => json<ScheduleSlot[]>(apiFetch("/api/instructor/me/schedule")),
    toggleScheduleRange: (q: ScheduleSlot) => empty(apiFetch("/api/instructor/me/schedule/toggle-range", { method: "POST", body: JSON.stringify(q) })),
    addScheduleRange: (q: ScheduleSlot) => json<ScheduleSlot[]>(apiFetch("/api/instructor/me/schedule/range", { method: "POST", body: JSON.stringify(q) })),
    addSchedule: (q: ScheduleSlot) => json<ScheduleSlot>(apiFetch("/api/instructor/me/schedule", { method: "POST", body: JSON.stringify(q) })),
    deleteSchedule: (id: number) => empty(apiFetch(`/api/instructor/me/schedule/${id}`, { method: "DELETE" })),
    createBooking: (q: {
        serviceOfferId: number;
        startAt: string;
        participantsCount: number;
        note?: string;
        durationMinutes: number;
    }) => json<InstructorBooking>(apiFetch("/api/instructor-bookings", { method: "POST", body: JSON.stringify(q) })),
    completeBooking: (id: number) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/complete`, { method: "POST" })),
    reportBookingProblem: (id: number, problem: string) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/problem`, { method: "POST", body: JSON.stringify({ problem }) })),
    bookingReview: (id: number) => json<BookingReview | undefined>(apiFetch(`/api/instructor-bookings/${id}/review`)),
    receivedBookingReview: (id: number) => json<BookingReview | undefined>(apiFetch(`/api/instructor-bookings/${id}/review/received`)),
    submitBookingReview: (id: number, rating: number, comment: string) => json<BookingReview>(apiFetch(`/api/instructor-bookings/${id}/review`, { method: "PUT", body: JSON.stringify({ rating, comment }) })),
    bookingDisputes: () => json<InstructorBooking[]>(apiFetch("/api/admin/instructor-booking-disputes")),
    resolveBookingDispute: (id: number, reason: string, completed: boolean) => json<InstructorBooking>(apiFetch(`/api/admin/instructor-booking-disputes/${id}/resolve`, { method: "POST", body: JSON.stringify({ reason, completed }) })),
    pendingBookingReviews: () => json<BookingReview[]>(apiFetch("/api/admin/instructor-reviews")),
    moderateBookingReview: (id: number, approved: boolean, reason?: string, expectedUpdatedAt?: string) => json<BookingReview>(apiFetch(`/api/admin/instructor-reviews/${id}/moderate`, { method: "POST", body: JSON.stringify({ approved, reason, expectedUpdatedAt }) })),
    myBooking: (id: number) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/me/${id}`)),
    occupied: (date: string) => json<InstructorBooking[]>(apiFetch(`/api/instructor-bookings/instructor/occupied?date=${encodeURIComponent(date)}`)),
    myBookings: () => json<InstructorBooking[]>(apiFetch("/api/instructor-bookings/me")),
    nextBooking: async () => {
        const response = await apiFetch("/api/instructor-bookings/instructor/next");
        return response.status === 204 ? undefined : json<InstructorBooking>(response);
    },
    instructorBookings: () => json<InstructorBooking[]>(apiFetch("/api/instructor-bookings/instructor/me")),
    createPayment: (id: number) => json<Payment>(apiFetch(`/api/instructor-bookings/${id}/payment`, { method: "POST" })),
    mockSuccess: (id: number) => json<Payment>(apiFetch(`/api/instructor-bookings/payments/${id}/mock/success`, { method: "POST" })),
    acceptBooking: (id: number) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/accept`, { method: "POST" })),
    declineBooking: (id: number, reason: string) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/decline`, { method: "POST", body: JSON.stringify({ reason }) })),
    instructorCancelBooking: (id: number, reason: string) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/instructor-cancel`, { method: "POST", body: JSON.stringify({ reason }) })),
    cancelBooking: (id: number) => json<InstructorBooking>(apiFetch(`/api/instructor-bookings/${id}/cancel`, { method: "POST" })),
    adminProfileChanges: () => json<InstructorProfileChange[]>(apiFetch(`/api/admin/instructors/profile-changes`)),
    adminApproveProfileChange: (id: number) => empty(apiFetch(`/api/admin/instructors/profile-changes/${id}/approve`, { method: "POST" })),
    adminRejectProfileChange: (id: number, reason: string) => empty(apiFetch(`/api/admin/instructors/profile-changes/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) })),
    adminApplications: () => json<InstructorApplicationAdmin[]>(apiFetch(`/api/admin/instructors/applications`)),
    adminApplication: (id: number) => json<InstructorApplicationAdmin>(apiFetch(`/api/admin/instructors/applications/${id}`)),
    adminVerify: (id: number) => empty(apiFetch(`/api/admin/instructors/${id}/verify`, { method: "POST" })),
    adminReject: (id: number, reason: string) => empty(apiFetch(`/api/admin/instructors/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) })),
    adminSuspend: (id: number, reason: string) => empty(apiFetch(`/api/admin/instructors/${id}/suspend`, { method: "POST", body: JSON.stringify({ reason }) }))
};
