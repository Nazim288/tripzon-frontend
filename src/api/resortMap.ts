import { useEffect, useState } from "react";
import { publicCatalogApi } from "./publicCatalogApi";
import type { YandexMapMarker } from "../components/maps/YandexMap";

const categories = [
  { path: "accommodations", label: "Жильё", emoji: "🏠" },
  { path: "rental-points", label: "Прокат", emoji: "🎿" },
  { path: "food-places", label: "Еда", emoji: "🍴" },
  { path: "activities", label: "Активный отдых", emoji: "⛰️" },
  { path: "places", label: "Места", emoji: "📍" },
  { path: "events", label: "События", emoji: "📅" },
  { path: "transport-services", label: "Транспорт", emoji: "🚕" },
];

export const mapCategories = categories;
export type ResortMarker = YandexMapMarker & { category: string };

export function useResortMap(resortCode: string) {
  const [result, setResult] = useState<{ code: string; markers: ResortMarker[]; loading: boolean; error: boolean }>({ code: "", markers: [], loading: true, error: false });
  useEffect(() => {
    let active = true;
    setResult({ code: resortCode, markers: [], loading: true, error: false });
    void Promise.allSettled(categories.map(async category => {
      const records = await publicCatalogApi.getAll(category.path, resortCode);
      return records.flatMap(record => {
        if (typeof record.latitude !== "number" || typeof record.longitude !== "number" || !Number.isFinite(record.latitude)
            || !Number.isFinite(record.longitude) || Math.abs(record.latitude) > 90 || Math.abs(record.longitude) > 180) return [];
        const marker: ResortMarker = {
          id: `${category.path}-${record.id}`, lat: record.latitude, lng: record.longitude,
          title: record.name || record.title || category.label,
          description: record.address || category.label, emoji: category.emoji, category: category.path,
        };
        return [marker];
      });
    })).then(values => {
      if (active) setResult({ code: resortCode, markers: values.flatMap(value => value.status === "fulfilled" ? value.value : []), loading: false, error: values.some(value => value.status === "rejected") });
    });
    return () => { active = false; };
  }, [resortCode]);
  return result.code === resortCode ? result : { code: resortCode, markers: [], loading: true, error: false };
}
