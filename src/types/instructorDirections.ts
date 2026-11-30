export const INSTRUCTOR_DIRECTIONS = [
    { value: "SKI", label: "Горные лыжи" },
    { value: "SNOWBOARD", label: "Сноуборд" },
    { value: "SKATES", label: "Коньки" },
    { value: "CROSS_COUNTRY_SKI", label: "Беговые лыжи" }
];
export const directionLabels: Record<string, string> = Object.fromEntries(INSTRUCTOR_DIRECTIONS.map(x => [x.value, x.label]));
export function getDirections(profile?: {
    type?: string;
    directions?: string[];
} | null): string[] {
    if (profile?.directions?.length)
        return profile.directions;
    return profile?.type ? [profile.type] : [];
}
export function formatDirections(profile?: {
    type?: string;
    directions?: string[];
} | null): string {
    return getDirections(profile).map(x => directionLabels[x] || x).join(", ") || "—";
}
