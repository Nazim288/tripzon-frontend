import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { apiFetch, fetchWithTimeout } from "./client";

export type Resort = { code: string; name: string; latitude: number; longitude: number };
const defaults: Resort[] = [
  { code: "arkhyz", name: "Архыз", latitude: 43.56, longitude: 41.28 },
  { code: "dombay", name: "Домбай", latitude: 43.29, longitude: 41.62 },
];
const key = "tripzon.resort";

async function readResorts(): Promise<Resort[]> {
  const response = await fetchWithTimeout("/api/resorts");
  if (!response.ok) throw new Error("Не удалось загрузить курорты");
  return response.json();
}

export async function saveResort(resort: Resort, editing: boolean): Promise<void> {
  const response = await apiFetch(editing ? `/api/admin/resorts/${encodeURIComponent(resort.code)}` : "/api/admin/resorts", {
    method: editing ? "PUT" : "POST", body: JSON.stringify(resort),
  });
  if (!response.ok) throw new Error(await response.text() || "Не удалось сохранить курорт");
}

const Context = createContext<{
  resort: Resort;
  resorts: Resort[];
  setResortCode: (code: string) => void;
  reloadResorts: () => Promise<void>;
} | null>(null);

export function ResortProvider({ children }: { children: ReactNode }) {
  const [resorts, setResorts] = useState(defaults);
  const [code, setCode] = useState(() => localStorage.getItem(key) || "arkhyz");
  const setResortCode = useCallback((value: string) => {
    localStorage.setItem(key, value);
    setCode(value);
  }, []);
  const reloadResorts = useCallback(async () => {
    const values = await readResorts();
    if (values.length) setResorts(values);
  }, []);
  useEffect(() => { void reloadResorts().catch(() => undefined); }, [reloadResorts]);
  const resort = resorts.find(value => value.code === code) || resorts[0];
  const value = useMemo(() => ({ resort, resorts, setResortCode, reloadResorts }), [resort, resorts, setResortCode, reloadResorts]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useResort() {
  const value = useContext(Context);
  if (!value) throw new Error("ResortProvider not found");
  return value;
}
