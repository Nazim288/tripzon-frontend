import type { ServiceOffer } from "../api/instructorMarketplaceApi";

export const GROUP_SIZES = [2, 3, 4, 5];
export const MAX_HOURLY_PRICE = 999999900;
export const lessonTypeName = (type: string) => type === "GROUP" ? "Групповое занятие" : "Индивидуальное занятие";
export const participantLabel = (count: number) => count === 1 ? "1 человек" : count < 5 ? `${count} человека` : `${count} человек`;

export type OfferDraft = {
    activityType: string;
    serviceType: string;
    prices: Record<number, number | "">;
};
export type OfferFieldErrors = Record<string, string>;
export type ServiceTemplate = {
    activityType: string;
    serviceType: string;
    rates: { participants: number; price: number }[];
};

export const emptyOffer = (): OfferDraft => ({ activityType: "", serviceType: "", prices: {} });
export const sizesFor = (type: string): number[] => type === "GROUP" ? GROUP_SIZES : type === "INDIVIDUAL" ? [1] : [];
export const templateKey = (activity: string, type: string) => `${activity}:${type}`;
export function groupOffers(offers: ServiceOffer[]): ServiceOffer[][] {
    const groups = new Map<string, ServiceOffer[]>();
    for (const offer of offers) {
        const key = templateKey(offer.activityType, offer.serviceType);
        const rates = groups.get(key) || [];
        rates.push(offer);
        groups.set(key, rates);
    }
    return [...groups.values()].map(rates => rates.sort((a, b) => a.minParticipants - b.minParticipants));
}
export function groupTemplatesByDirection(templates: ServiceOffer[][]): { direction: string; templates: ServiceOffer[][] }[] {
    const groups = new Map<string, ServiceOffer[][]>();
    for (const rates of templates) {
        if (!rates.length) continue;
        const direction = rates[0].activityType;
        const list = groups.get(direction) || [];
        list.push(rates);
        groups.set(direction, list);
    }
    return [...groups].map(([direction, list]) => ({
        direction,
        templates: [...list].sort((a, b) => Number(a[0].serviceType === "GROUP") - Number(b[0].serviceType === "GROUP")),
    }));
}
export function defaultBookingLesson(offers: ServiceOffer[], direction: string): { lessonType: string; offer: ServiceOffer | null } {
    const rates = offers.filter(rate => rate.activityType === direction);
    const individual = rates.find(rate => rate.serviceType === "INDIVIDUAL");
    if (individual) return { lessonType: "INDIVIDUAL", offer: individual };
    return { lessonType: rates.some(rate => rate.serviceType === "GROUP") ? "GROUP" : "", offer: null };
}
export function templatePayload(offer: OfferDraft): ServiceTemplate {
    return {
        activityType: offer.activityType,
        serviceType: offer.serviceType,
        rates: sizesFor(offer.serviceType).flatMap(participants => {
            const price = offer.prices[participants];
            return typeof price === "number" ? [{ participants, price }] : [];
        }),
    };
}
export function validateOfferDraft(offer: OfferDraft, directions: string[]): OfferFieldErrors {
    const errors: OfferFieldErrors = {};
    if (!offer.activityType || !directions.includes(offer.activityType)) errors.activityType = "Выберите направление";
    const sizes = sizesFor(offer.serviceType);
    if (!sizes.length) errors.serviceType = "Выберите вид занятия";
    if (sizes.length && !templatePayload(offer).rates.length) {
        errors[`price-${sizes[0]}`] = offer.serviceType === "GROUP" ? "Укажите хотя бы один групповой тариф" : "Укажите цену за 1 час";
    }
    for (const count of sizes) {
        const price = offer.prices[count];
        if (typeof price !== "number") continue;
        if (!Number.isFinite(price) || price < 0) errors[`price-${count}`] = "Цена не может быть отрицательной";
        else if (!Number.isSafeInteger(price) || price % 100 !== 0) errors[`price-${count}`] = "Цена должна быть кратна 100 ₽";
        else if (price > MAX_HOURLY_PRICE) errors[`price-${count}`] = "Цена превышает допустимую сумму";
    }
    return errors;
}
export function hourlyTotal(price: number, participants: number, duration: number): number {
    return Math.round(Math.round(price * 100) * participants * duration / 60) / 100;
}
