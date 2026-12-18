import { apiFetch } from "./client";

export type AccommodationType =
  | "HOUSE"
  | "HOTEL"
  | "GUEST_HOUSE"
  | "ROOM"
  | "APARTMENT";

export type PublicationStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type BookingMode = "CONTACT_ONLY" | "ONLINE";
export type AmenityType =
  | "WIFI" | "PARKING" | "KITCHEN" | "BREAKFAST" | "PETS_ALLOWED" | "NON_SMOKING_ROOMS"
  | "FAMILY_ROOMS" | "HEATING" | "AIR_CONDITIONING" | "ELEVATOR" | "ACCESSIBLE" | "SELF_CHECK_IN"
  | "FRONT_DESK_24H" | "LUGGAGE_STORAGE" | "DAILY_HOUSEKEEPING" | "SKI_IN_SKI_OUT" | "SKI_STORAGE"
  | "SKI_DRYER" | "SKI_RENTAL" | "SKI_SCHOOL" | "SKI_PASS_SALES" | "TRANSFER_TO_LIFT" | "HIKING"
  | "BIKE_RENTAL" | "MOUNTAIN_VIEW" | "BALCONY" | "TERRACE" | "GARDEN" | "BBQ" | "FIREPLACE"
  | "CHILD_PLAYGROUND" | "KIDS_CLUB" | "SAUNA" | "BATHHOUSE" | "POOL" | "HEATED_POOL" | "INDOOR_POOL"
  | "OUTDOOR_POOL" | "SPA" | "HAMMAM" | "JACUZZI" | "MASSAGE" | "FITNESS_CENTER" | "RESTAURANT"
  | "BAR" | "CAFE" | "ROOM_SERVICE" | "TEA_COFFEE" | "MINIBAR" | "CHILD_MENU" | "HAIR_DRYER"
  | "BATHROBE" | "SLIPPERS" | "TOILETRIES" | "SHOWER" | "AIRPORT_TRANSFER" | "TRANSFER" | "EV_CHARGING"
  | "COVERED_PARKING" | "ACCESSIBLE_PARKING" | "SAFE" | "SECURITY_24H" | "CCTV" | "SMOKE_DETECTOR"
  | "FIRE_EXTINGUISHER" | "WASHING_MACHINE" | "CHILD_FRIENDLY";


export type AccommodationDto = {
  resortCode?: string;
  id?: number;
  type: AccommodationType;
  name: string;
  description?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  whatsapp?: string | null;
  telegram?: string | null;
  maxMessenger?: string | null;
  website?: string | null;
  bookingMode?: BookingMode | null;
  pricePerNight?: number | null;
  currency?: string | null;
  capacity?: number | null;
  roomsCount?: number | null;
  bedroomsCount?: number | null;
  bathroomsCount?: number | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  amenities?: AmenityType[] | null;
  country?: string | null;
  region?: string | null;
  district?: string | null;
  locality?: string | null;
  area?: string | null;
  street?: string | null;
  houseNumber?: string | null;
  postalCode?: string | null;
  landmark?: string | null;
  distanceToLiftMeters?: number | null;
  distanceToAirportKm?: number | null;
  airportTravelTimeMinutes?: number | null;
  nearestRestaurantDistanceMeters?: number | null;
  nearestGroceryDistanceMeters?: number | null;
  rating?: number | null;
  slug?: string | null;
  mainImageUrl?: string | null;
  isActive?: boolean | null;
  status?: PublicationStatus | null;
};

const ADMIN_API_URL = "/api/admin/accommodations";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `API error: ${response.status}`);
  }

  return (await response.json()) as T;
}

export const adminAccommodationApi = {
  async getAll(): Promise<AccommodationDto[]> {
    const response = await apiFetch(ADMIN_API_URL);
    return readJson<AccommodationDto[]>(response);
  },

  async getById(id: number | string): Promise<AccommodationDto> {
    const response = await apiFetch(`${ADMIN_API_URL}/${id}`);
    return readJson<AccommodationDto>(response);
  },

  async create(payload: AccommodationDto): Promise<AccommodationDto> {
    const response = await apiFetch(ADMIN_API_URL, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return readJson<AccommodationDto>(response);
  },

  async update(
    id: number | string,
    payload: Partial<AccommodationDto>,
  ): Promise<AccommodationDto> {
    const response = await apiFetch(`${ADMIN_API_URL}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return readJson<AccommodationDto>(response);
  },
};
