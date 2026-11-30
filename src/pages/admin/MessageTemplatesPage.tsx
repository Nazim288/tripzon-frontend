import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../api/client";

type MessageTemplate = {
  id: number;
  code: string;
  title: string;
  systemChannel: string;
  text: string;
  isActive: boolean;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<T>;
}

export function MessageTemplatesPage() {
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [savedId, setSavedId] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setTemplates(await readJson<MessageTemplate[]>(await apiFetch("/api/admin/message-templates")));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось загрузить шаблоны");
      }
    }
    void load();
  }, []);

  async function save(template: MessageTemplate) {
    setError("");
    try {
      const response = await apiFetch(`/api/admin/message-templates/${template.id}`, {
        method: "PUT",
        body: JSON.stringify(template),
      });
      if (!response.ok) throw new Error(await response.text());
      setSavedId(template.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось сохранить шаблон");
    }
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>Шаблоны сообщений</h1>
        <p>Тексты автоматических сообщений Tripzon. Технический код шаблона не изменяется.</p>
      </section>
      <section className="card admin-card">
        <Link className="btn" to="/admin">← Все разделы</Link>
        {error && <p role="alert">{error}</p>}
        <div className="im-manage-list">
          {templates.map(template => (
            <div key={template.id} style={{ display: "grid" }}>
              <b>{template.title}</b>
              <small>{template.code} · {template.systemChannel}</small>
              <textarea className="input" rows={3} value={template.text} onChange={e => {
                const text = e.target.value;
                setTemplates(items => items.map(item => item.id === template.id ? { ...item, text } : item));
                setSavedId(0);
              }} />
              <button className="btn btn-primary" onClick={() => void save(template)}>
                {savedId === template.id ? "Сохранено ✓" : "Сохранить текст"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
