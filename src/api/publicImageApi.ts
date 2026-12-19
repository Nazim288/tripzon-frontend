import { fetchWithTimeout } from "./client";
export type ImageEntityType =
  | "ACCOMMODATION"
  | "ACCOMMODATION_UNIT"
  | "INSTRUCTOR"
  | "RENTAL_POINT"
  | "FOOD_PLACE"
  | "ACTIVITY"
  | "SKI_SLOPE"
  | "PLACE"
  | "TRANSPORT_SERVICE"
  | "EVENT"
  | "INFO_ARTICLE";

export type EntityImageDto = {
  id?: number;
  entityType: ImageEntityType;
  entityId: number;
  imageUrl: string;
  altText?: string | null;
  sortOrder?: number | null;
  mainImage?: boolean | null;
  isActive?: boolean | null;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const publicImageApi = {
  async getImages(
    entityType: ImageEntityType,
    entityId: number | string,
  ): Promise<EntityImageDto[]> {
    const response = await fetchWithTimeout(`/api/images/${entityType}/${entityId}`);
    return readJson<EntityImageDto[]>(response);
  },
};
