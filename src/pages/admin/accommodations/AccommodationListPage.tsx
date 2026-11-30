import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  adminAccommodationApi,
  type AccommodationDto,
} from "../../../api/accommodationApi";

function formatPrice(value?: number | null, currency?: string | null) {
  if (value === null || value === undefined) return "—";
  const formatted = new Intl.NumberFormat("ru-RU").format(value);
  return `${formatted} ${currency || "RUB"}`;
}

function statusLabel(status?: string | null) {
  if (status === "PUBLISHED") return "Опубликовано";
  if (status === "DRAFT") return "Черновик";
  if (status === "ARCHIVED") return "Архив";
  return "—";
}

export function AccommodationListPage() {
  const [items, setItems] = useState<AccommodationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function loadItems() {
    setLoading(true);
    setError(null);

    try {
      const data = await adminAccommodationApi.getAll();
      setItems(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить жильё");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadItems();
  }, []);

  async function archiveItem(id?: number) {
    if (!id) return;
    const confirmed = window.confirm(
      "Перенести объект в архив и скрыть с сайта?",
    );
    if (!confirmed) return;

    await adminAccommodationApi.update(id, {
      status: "ARCHIVED",
      isActive: false,
    });

    await loadItems();
  }

  async function publishItem(id?: number) {
    if (!id) return;

    await adminAccommodationApi.update(id, {
      status: "PUBLISHED",
      isActive: true,
    });

    await loadItems();
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>Админка: жильё</h1>
        <p>
          Управление отелями, домиками, комнатами, апартаментами и гостевыми
          домами.
        </p>
      </section>

      <section className="card admin-card">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>Объекты размещения</h2>
            <div className="help">Всего записей: {items.length}</div>
          </div>

          <div className="admin-toolbar__actions">
            <Link className="btn" to="/admin/services">
              Старые услуги
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/admin/accommodations/new")}
            >
              Добавить жильё
            </button>
          </div>
        </div>

        {loading ? <div className="help admin-state">Загрузка...</div> : null}
        {error ? <div className="error admin-state">{error}</div> : null}

        {!loading && !error ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Название</th>
                  <th>Тип</th>
                  <th>Цена</th>
                  <th>Статус</th>
                  <th>Активно</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty">
                      Пока нет объектов размещения.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>
                        <div style={{ fontWeight: 800 }}>{item.name}</div>
                        <div className="help">
                          {item.slug || "slug не задан"}
                        </div>
                      </td>
                      <td>{item.type}</td>
                      <td>{formatPrice(item.pricePerNight, item.currency)}</td>
                      <td>{statusLabel(item.status)}</td>
                      <td>{item.isActive ? "Да" : "Нет"}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn"
                            onClick={() =>
                              navigate(`/admin/accommodations/${item.id}`)
                            }
                          >
                            Редактировать
                          </button>

                          {item.status === "ARCHIVED" || !item.isActive ? (
                            <button
                              type="button"
                              className="btn"
                              onClick={() => void publishItem(item.id)}
                            >
                              Опубликовать
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn"
                              onClick={() => void archiveItem(item.id)}
                            >
                              В архив
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
