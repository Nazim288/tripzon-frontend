import { apiFetch } from "./client";

export type PublicCatalogRecord = Record<string, unknown> & {
  id?: number;
  resortCode?: string;
  latitude?: number | null;
  longitude?: number | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  shortDescription?: string | null;
  type?: string | null;
  category?: string | null;
  address?: string | null;
  phone?: string | null;
  website?: string | null;
  telegram?: string | null;
  whatsapp?: string | null;
  slug?: string | null;
  price?: number | null;
  pricePerNight?: number | null;
  pricePerHour?: number | null;
  basePrice?: number | null;
  averageBill?: number | null;
  entryPrice?: number | null;
  currency?: string | null;
  rating?: number | null;
  status?: string | null;
  isActive?: boolean | null;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const publicCatalogApi = {
  async getAll(path: string, resortCode = "arkhyz"): Promise<PublicCatalogRecord[]> {
    const response = await apiFetch(`/api/${path}?resortCode=${encodeURIComponent(resortCode)}`);
    return readJson<PublicCatalogRecord[]>(response);
  },

  async getById(path: string, id: number | string): Promise<PublicCatalogRecord> {
    const response = await apiFetch(`/api/${path}/${id}`);
    return readJson<PublicCatalogRecord>(response);
  },
};
