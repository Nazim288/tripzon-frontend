import { apiFetch } from "./client";
import type {
  AccommodationDto,
  AccommodationType,
  AmenityType,
} from "./accommodationApi";

const PUBLIC_API_URL = "/api/accommodations";

export type AccommodationSort =
  | "RECOMMENDED"
  | "PRICE_ASC"
  | "PRICE_DESC"
  | "RATING_DESC"
  | "NEWEST";

export type AccommodationSearchParams = {
  resortCode?: string;
  page?: number;
  size?: number;
  query?: string;
  type?: AccommodationType;
  minPrice?: number;
  maxPrice?: number;
  minCapacity?: number;
  minRating?: number;

  /**
   * Новый универсальный фильтр удобств.
   * Backend требует, чтобы объект содержал все выбранные удобства.
   */
  amenities?: AmenityType[];

  /**
   * Старые параметры оставлены для обратной совместимости.
   * Новый каталог их больше не использует.
   */
  hasWifi?: boolean;
  hasParking?: boolean;
  hasKitchen?: boolean;
  hasSauna?: boolean;
  hasPool?: boolean;
  petFriendly?: boolean;

  district?: string;
  maxDistanceToLiftMeters?: number;
  sort?: AccommodationSort;
};

export type AccommodationPage = {
  content: AccommodationDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

function append(
  params: URLSearchParams,
  key: string,
  value: string | number | boolean | undefined,
) {
  if (value !== undefined && value !== "") {
    params.set(key, String(value));
  }
}

function appendAmenities(params: URLSearchParams, amenities?: AmenityType[]) {
  if (!amenities?.length) {
    return;
  }

  amenities.forEach((amenity) => {
    params.append("amenities", amenity);
  });
}

export const publicAccommodationApi = {
  async search(
    filters: AccommodationSearchParams = {},
  ): Promise<AccommodationPage> {
    const params = new URLSearchParams();

    append(params, "resortCode", filters.resortCode ?? "arkhyz");
    append(params, "page", filters.page ?? 0);
    append(params, "size", filters.size ?? 20);
    append(params, "query", filters.query?.trim() || undefined);
    append(params, "type", filters.type);
    append(params, "minPrice", filters.minPrice);
    append(params, "maxPrice", filters.maxPrice);
    append(params, "minCapacity", filters.minCapacity);
    append(params, "minRating", filters.minRating);

    appendAmenities(params, filters.amenities);

    // Старые параметры для обратной совместимости.
    append(params, "hasWifi", filters.hasWifi);
    append(params, "hasParking", filters.hasParking);
    append(params, "hasKitchen", filters.hasKitchen);
    append(params, "hasSauna", filters.hasSauna);
    append(params, "hasPool", filters.hasPool);
    append(params, "petFriendly", filters.petFriendly);

    append(params, "area", filters.district?.trim() || undefined);
    append(params, "maxDistanceToLiftMeters", filters.maxDistanceToLiftMeters);
    append(params, "sort", filters.sort ?? "RECOMMENDED");

    const response = await apiFetch(
      `${PUBLIC_API_URL}/search?${params.toString()}`,
    );

    return readJson<AccommodationPage>(response);
  },

  async getAll(type?: string): Promise<AccommodationDto[]> {
    const url = type
      ? `${PUBLIC_API_URL}?type=${encodeURIComponent(type)}`
      : PUBLIC_API_URL;

    const response = await apiFetch(url);
    return readJson<AccommodationDto[]>(response);
  },

  async getById(id: number | string): Promise<AccommodationDto> {
    const response = await apiFetch(`${PUBLIC_API_URL}/${id}`);

    return readJson<AccommodationDto>(response);
  },

  async getBySlug(slug: string): Promise<AccommodationDto> {
    const response = await apiFetch(
      `${PUBLIC_API_URL}/slug/${encodeURIComponent(slug)}`,
    );

    return readJson<AccommodationDto>(response);
  },
};
