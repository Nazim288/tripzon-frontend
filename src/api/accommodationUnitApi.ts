import { apiFetch } from "./client";

export type AccommodationUnitDto = {
  id?: number;
  accommodationId?: number;
  name: string;
  description?: string | null;
  capacity?: number | null;
  roomsCount?: number | null;
  bedroomsCount?: number | null;
  bathroomsCount?: number | null;
  bedsDescription?: string | null;
  areaSqMeters?: number | null;
  pricePerNight?: number | null;
  currency?: string | null;
  quantity?: number | null;
  isActive?: boolean | null;
  mainImageUrl?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }
  return (await response.json()) as T;
}

export const accommodationUnitApi = {
  async getPublic(accommodationId: number | string): Promise<AccommodationUnitDto[]> {
    const response = await apiFetch(`/api/accommodations/${accommodationId}/units`);
    return readJson<AccommodationUnitDto[]>(response);
  },

  async getPublicById(accommodationId: number | string, unitId: number | string): Promise<AccommodationUnitDto> {
    const response = await apiFetch(`/api/accommodations/${accommodationId}/units/${unitId}`);
    return readJson<AccommodationUnitDto>(response);
  },

  async getAdmin(accommodationId: number | string): Promise<AccommodationUnitDto[]> {
    const response = await apiFetch(`/api/admin/accommodations/${accommodationId}/units`);
    return readJson<AccommodationUnitDto[]>(response);
  },

  async create(accommodationId: number | string, payload: AccommodationUnitDto): Promise<AccommodationUnitDto> {
    const response = await apiFetch(`/api/admin/accommodations/${accommodationId}/units`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return readJson<AccommodationUnitDto>(response);
  },

  async update(unitId: number | string, payload: Partial<AccommodationUnitDto>): Promise<AccommodationUnitDto> {
    const response = await apiFetch(`/api/admin/accommodations/units/${unitId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return readJson<AccommodationUnitDto>(response);
  },

  async remove(unitId: number | string): Promise<void> {
    const response = await apiFetch(`/api/admin/accommodations/units/${unitId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(text || `API error: ${response.status}`);
    }
  },

  async restore(unitId: number | string): Promise<AccommodationUnitDto> {
    const response = await apiFetch(`/api/admin/accommodations/units/${unitId}/restore`, {
      method: "PUT",
    });
    return readJson<AccommodationUnitDto>(response);
  },
};
