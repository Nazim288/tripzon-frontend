import { apiFetch } from "./client";

export type ReviewTargetType =
  | "ACCOMMODATION"
  | "INSTRUCTOR"
  | "RENTAL_POINT"
  | "FOOD_PLACE"
  | "ACTIVITY"
  | "SKI_SLOPE"
  | "PLACE"
  | "TRANSPORT_SERVICE"
  | "EVENT"
  | "INFO_ARTICLE";

export type ReviewDto = {
  id: number;
  userId?: number | null;
  userName?: string | null;

  targetType?: ReviewTargetType | null;
  targetId?: number | null;
  targetName?: string | null;

  rating?: number | null;
  comment?: string | null;

  approved?: boolean | null;
  blocked?: boolean | null;

  createdAt?: string | null;
  updatedAt?: string | null;
};

export type ReviewSummaryDto = {
  averageRating: number;
  reviewsCount: number;
};

export type CreateReviewRequest = {
  targetType: ReviewTargetType;
  targetId: number;
  rating: number;
  comment: string;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const publicReviewApi = {
  async getReviews(
    targetType: ReviewTargetType,
    targetId: number | string,
  ): Promise<ReviewDto[]> {
    const response = await apiFetch(
      `/api/v1/reviews?targetType=${encodeURIComponent(
        targetType,
      )}&targetId=${encodeURIComponent(String(targetId))}`,
    );

    return readJson<ReviewDto[]>(response);
  },

  async getSummary(
    targetType: ReviewTargetType,
    targetId: number | string,
  ): Promise<ReviewSummaryDto> {
    const response = await apiFetch(
      `/api/v1/reviews/summary?targetType=${encodeURIComponent(
        targetType,
      )}&targetId=${encodeURIComponent(String(targetId))}`,
    );

    return readJson<ReviewSummaryDto>(response);
  },

  async createReview(payload: CreateReviewRequest): Promise<ReviewDto> {
    const response = await apiFetch("/api/v1/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return readJson<ReviewDto>(response);
  },

  async getPendingReviews(): Promise<ReviewDto[]> {
    const response = await apiFetch("/api/v1/reviews/check");

    return readJson<ReviewDto[]>(response);
  },

  async approveReview(id: number | string): Promise<void> {
    const response = await apiFetch(`/api/v1/reviews/${id}/approve`, {
      method: "PUT",
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(text || `API error: ${response.status}`);
    }
  },

  async blockReview(id: number | string): Promise<void> {
    const response = await apiFetch(`/api/v1/reviews/${id}/blocked`, {
      method: "PUT",
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(text || `API error: ${response.status}`);
    }
  },
};
