import { useResort } from "../../api/resort";
import { Pagination, useListPagination } from "../../components/ListControls";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { adminCrudApi, type AdminRecord } from "../../api/adminCrudApi";
import { publicReviewApi, type ReviewDto } from "../../api/publicReviewApi";
import { getAdminResource, type AdminResourceConfig } from "./resourceConfigs";
import { instructorApi } from "../../api/instructorMarketplaceApi";

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Да" : "Нет";
  if (typeof value === "number") {
    return new Intl.NumberFormat("ru-RU").format(value);
  }
  return String(value);
}

function recordTitle(item: AdminRecord, config: AdminResourceConfig) {
  const value = item[config.nameField];

  if (value === null || value === undefined || value === "") {
    return `#${item.id ?? "—"}`;
  }

  return String(value);
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("ru-RU");
}

function targetTypeLabel(value?: string | null) {
  if (value === "ACCOMMODATION") return "Жильё";
  if (value === "INSTRUCTOR") return "Инструктор";
  if (value === "RENTAL_POINT") return "Прокат";
  if (value === "FOOD_PLACE") return "Кухня";
  if (value === "ACTIVITY") return "Активность";
  if (value === "SKI_SLOPE") return "Трасса";
  if (value === "PLACE") return "Место";
  if (value === "TRANSPORT_SERVICE") return "Транспорт";
  if (value === "EVENT") return "Событие";
  if (value === "INFO_ARTICLE") return "Статья";

  return value || "Объект";
}

function AdminReviewsModerationBlock() {
  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const reviewPage = useListPagination(reviews);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function loadReviews() {
    setLoading(true);
    setError("");

    try {
      const data = await publicReviewApi.getPendingReviews();
      setReviews(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить отзывы");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReviews();
  }, []);

  async function approve(id: number) {
    try {
      setActionLoadingId(id);
      await publicReviewApi.approveReview(id);
      await loadReviews();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось одобрить отзыв");
    } finally {
      setActionLoadingId(null);
    }
  }

  async function block(id: number) {
    const confirmed = window.confirm("Заблокировать этот отзыв?");
    if (!confirmed) return;

    try {
      setActionLoadingId(id);
      await publicReviewApi.blockReview(id);
      await loadReviews();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Не удалось заблокировать отзыв",
      );
    } finally {
      setActionLoadingId(null);
    }
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>Админка: отзывы</h1>
        <p>Проверка, одобрение и блокировка отзывов пользователей.</p>
      </section>

      <section className="card admin-card">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>Отзывы на проверке</h2>
            <div className="help">Всего: {reviews.length}</div>
          </div>

          <div className="admin-toolbar__actions">
            <Link className="btn" to="/admin">
              Все разделы
            </Link>

            <button
              type="button"
              className="btn"
              onClick={() => void loadReviews()}
            >
              Обновить
            </button>
          </div>
        </div>

        {loading ? <div className="help admin-state">Загрузка...</div> : null}
        {error ? <div className="error admin-state">{error}</div> : null}

        {!loading && !error && reviews.length === 0 ? (
          <div className="admin-empty">Непроверенных отзывов нет.</div>
        ) : null}

        {!loading && !error && reviews.length > 0 ? (
          <div className="admin-review-list">
            {reviewPage.items.map((review) => (
              <article className="admin-review-card" key={review.id}>
                <div className="admin-review-card__header">
                  <div>
                    <h3>{review.userName || "Пользователь"}</h3>

                    <div className="admin-review-card__target">
                      <b>{targetTypeLabel(review.targetType)}:</b>{" "}
                      {review.targetName || "Неизвестный объект"}
                    </div>

                    <div className="help">
                      ID объекта: {review.targetId ?? "—"} ·{" "}
                      {formatDate(review.createdAt)}
                    </div>
                  </div>

                  <div className="admin-review-card__rating">
                    {review.rating ?? "—"}/10
                  </div>
                </div>

                <p>{review.comment || "Без комментария"}</p>

                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={actionLoadingId === review.id}
                    onClick={() => void approve(review.id)}
                  >
                    Одобрить
                  </button>

                  <button
                    type="button"
                    className="btn"
                    disabled={actionLoadingId === review.id}
                    onClick={() => void block(review.id)}
                  >
                    Заблокировать
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
        <Pagination current={reviewPage.current} total={reviewPage.total} setPage={reviewPage.setPage}/>
      </section>
    </div>
  );
}

export function AdminResourceListPage() {
  const { resorts } = useResort();
  const { resourceKey } = useParams();
  const config = getAdminResource(resourceKey);
  const navigate = useNavigate();

  const [items, setItems] = useState<AdminRecord[]>([]);
  const pagination = useListPagination(items, resourceKey);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isReviewsSection =
    config?.path === "reviews" || resourceKey === "reviews";

  useEffect(() => {
    if (!config || isReviewsSection) return;

    const activeConfig = config;

    async function loadItems() {
      setLoading(true);
      setError(null);

      try {
        const data = await adminCrudApi.getAll(activeConfig.path);
        setItems(data);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Не удалось загрузить данные",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadItems();
  }, [config, isReviewsSection]);

  async function setArchived(item: AdminRecord) {
    if (!config || !item.id) return;

    const confirmed = window.confirm("Скрыть запись и перенести в архив?");
    if (!confirmed) return;

    await adminCrudApi.update(config.path, item.id, {
      status: "ARCHIVED",
      isActive: false,
    });

    const data = await adminCrudApi.getAll(config.path);
    setItems(data);
  }

  async function reloadItems() {
    if (!config) return;
    setItems(await adminCrudApi.getAll(config.path));
  }

  async function verifyInstructor(item: AdminRecord) {
    if (!item.id) return;
    await instructorApi.adminVerify(item.id);
    await reloadItems();
  }

  async function rejectInstructor(item: AdminRecord) {
    if (!item.id) return;
    const reason = window.prompt("Причина отказа в подтверждении:");
    if (!reason?.trim()) return;
    await instructorApi.adminReject(item.id, reason.trim());
    await reloadItems();
  }

  async function suspendInstructor(item: AdminRecord) {
    if (!item.id) return;
    const reason = window.prompt("Причина блокировки действующего инструктора:");
    if (!reason?.trim()) return;
    await instructorApi.adminSuspend(item.id, reason.trim());
    await reloadItems();
  }

  async function setPublished(item: AdminRecord) {
    if (!config || !item.id) return;

    await adminCrudApi.update(config.path, item.id, {
      status: "PUBLISHED",
      isActive: true,
    });

    const data = await adminCrudApi.getAll(config.path);
    setItems(data);
  }

  if (isReviewsSection) {
    return <AdminReviewsModerationBlock />;
  }

  if (!config) {
    return (
      <section className="card admin-card">
        <h1>Раздел не найден</h1>
        <Link className="btn" to="/admin">
          Вернуться в админку
        </Link>
      </section>
    );
  }

  return (
    <div className="admin-page">
      <section className="hero">
        <h1>Админка: {config.title}</h1>
        <p>{config.description}</p>
      </section>

      <section className="card admin-card">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ margin: 0 }}>{config.title}</h2>
            <div className="help">Всего записей: {items.length}</div>
          </div>

          <div className="admin-toolbar__actions">
            <Link className="btn" to="/admin">
              Все разделы
            </Link>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(config.newPath)}
            >
              Добавить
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
                  {config.listColumns.map((column) => (
                    <th key={column}>{column === "resortCode" ? "Курорт" : column}</th>
                  ))}
                  <th>Действия</th>
                </tr>
              </thead>

              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={config.listColumns.length + 1}
                      className="admin-empty"
                    >
                      Пока нет записей.
                    </td>
                  </tr>
                ) : (
                  pagination.items.map((item) => (
                    <tr key={item.id ?? recordTitle(item, config)}>
                      {config.listColumns.map((column) => (
                        <td key={column}>{column === "resortCode" ? resorts.find(resort => resort.code === item[column])?.name || displayValue(item[column]) : displayValue(item[column])}</td>
                      ))}

                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn"
                            disabled={!item.id}
                            onClick={() =>
                              item.id && navigate(config.editPath(item.id))
                            }
                          >
                            Редактировать
                          </button>

                          {config.path === "instructors" && item.verificationStatus === "PENDING_VERIFICATION" ? (
                            <>
                              <button type="button" className="btn btn-primary" onClick={() => void verifyInstructor(item)}>Подтвердить</button>
                              <button type="button" className="btn" onClick={() => void rejectInstructor(item)}>Отклонить</button>
                            </>
                          ) : null}
                          {config.path === "instructors" && item.verificationStatus === "VERIFIED" ? (
                            <button type="button" className="btn" onClick={() => void suspendInstructor(item)}>Заблокировать</button>
                          ) : null}
                          {config.path === "instructors" && item.verificationStatus === "SUSPENDED" ? (
                            <button type="button" className="btn btn-primary" onClick={() => void verifyInstructor(item)}>Разблокировать</button>
                          ) : null}

                          {"status" in item ? (
                            item.status === "ARCHIVED" ||
                            item.isActive === false ? (
                              <button
                                type="button"
                                className="btn"
                                onClick={() => void setPublished(item)}
                              >
                                Опубликовать
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn"
                                onClick={() => void setArchived(item)}
                              >
                                В архив
                              </button>
                            )
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
        {!loading && !error && <Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/>}
      </section>
    </div>
  );
}
