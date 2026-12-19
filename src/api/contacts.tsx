import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchWithTimeout } from "./client";

type Contacts = { email: string; phone: string };
type ContactsState = { contacts: Contacts | null; loading: boolean; error: boolean; reload: () => void };
const ContactsContext = createContext<ContactsState | null>(null);

export function ContactsProvider({ children }: { children: ReactNode }) {
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void fetchWithTimeout("/api/contacts", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Не удалось загрузить контакты");
        const result = await response.json() as Contacts;
        if (!controller.signal.aborted) setContacts(result);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  return <ContactsContext.Provider value={{ contacts, loading, error, reload }}>{children}</ContactsContext.Provider>;
}

export function useContacts() {
  const value = useContext(ContactsContext);
  if (!value) throw new Error("ContactsProvider not found");
  return value;
}

export function phoneHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
