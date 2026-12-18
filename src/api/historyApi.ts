import { apiFetch } from "./client";
import type { OrderResponse } from "./accountApi";
import type { InstructorBooking } from "./instructorMarketplaceApi";

export type HistoryItem = { kind: "order"; order: OrderResponse } | { kind: "booking"; booking: InstructorBooking };
export type HistoryPage = { items: HistoryItem[]; page: number; totalPages: number; totalElements: number; counts: Record<string, number> };
export async function getHistory(instructor: boolean, filter: string, page: number, bookingId?: number, serviceType = "ALL"): Promise<HistoryPage> {
    const query = new URLSearchParams({ instructor: String(instructor), filter, page: String(page), serviceType });
    if (bookingId) query.set("bookingId", String(bookingId));
    const response = await apiFetch(`/api/v1/account/history?${query}`);
    if (!response.ok) throw new Error("Не удалось загрузить заказы");
    return response.json();
}
