import { apiFetch } from "./client";
import type { InstructorBooking } from "./instructorMarketplaceApi";

export async function workflowRequest<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const response = await apiFetch(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    if (!response.ok) {
        const text = await response.text();
        let message = text;
        try { message = JSON.parse(text).message || text; } catch { /* Plain-text error. */ }
        throw new Error(message || `Ошибка запроса (${response.status})`);
    }
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
}
export type NotificationSettings = { emailEnabled: boolean; emailEvents: string[] };
export type SupportTicket = { id: number; status: string; created_at: string; updated_at: string; person_id?: number; email?: string; first_name?: string; last_name?: string; last_message?: string };
export type SupportMessage = { id: number; sender_type: string; content: string; created_at: string };
export type SupportCard = { id: number; first_name?: string; last_name?: string; middle_name?: string; email: string; phone_number?: string; email_verified: boolean; phone_verified: boolean; birth_date?: string; status: string; registered_at: string; instructor_id?: number; instructor_profile_created_at?: string; instructor_since?: string; verification_status?: string; public_name?: string; roles: string; customer_bookings: number; instructor_bookings: number; completed_bookings: number; other_orders: number; recent_bookings: { id: number; start_at: string; end_at: string; status: string; service_name: string; booking_role: string }[] };
export type RescheduleDetails = { booking: InstructorBooking; customer: boolean; canPropose: boolean; canRespond: boolean; proposal?: { id: number; startAt: string; endAt: string } | null };
const root = (id: number) => `/api/instructor-bookings/${id}/reschedule`;
export const workflowApi = {
    notificationSettings: () => workflowRequest<NotificationSettings>("/api/v1/notification-settings"),
    saveNotificationSettings: (settings: NotificationSettings) => workflowRequest<NotificationSettings>("/api/v1/notification-settings", "PUT", settings),
    tickets: () => workflowRequest<SupportTicket[]>("/api/v1/support"),
    sendSupport: (content: string) => workflowRequest<{id: number}>("/api/v1/support", "POST", { content }),
    replyUserSupport: (id: number, content: string) => workflowRequest<void>(`/api/v1/support/${id}/messages`, "POST", { content }),
    adminTickets: (page: number) => workflowRequest<SupportTicket[]>(`/api/admin/support?page=${page}`),
    adminTicketPage: (page: number) => workflowRequest<{ items: SupportTicket[]; page: number; totalPages: number; totalElements: number }>(`/api/admin/support/page?page=${page}`),
    supportMessages: (id: number, admin: boolean, afterId = 0) => workflowRequest<SupportMessage[]>(`${admin ? "/api/admin/support" : "/api/v1/support"}/${id}/messages?afterId=${afterId}`),
    supportCard: (id: number) => workflowRequest<SupportCard>(`/api/admin/support/${id}/person`),
    replySupport: (id: number, content: string) => workflowRequest<void>(`/api/admin/support/${id}/reply`, "POST", { content }),
    closeSupport: (id: number) => workflowRequest<void>(`/api/admin/support/${id}/close`, "POST"),
    reschedule: (id: number) => workflowRequest<RescheduleDetails>(root(id)),
    propose: (id: number, startAt: string) => workflowRequest<RescheduleDetails>(root(id), "POST", { startAt }),
    respond: (id: number, proposalId: number, accept: boolean) => workflowRequest<RescheduleDetails>(`${root(id)}/decision`, "POST", { proposalId, accept })
};
