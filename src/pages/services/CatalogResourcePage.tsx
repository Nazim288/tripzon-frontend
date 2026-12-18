import { useResort } from "../../api/resort";
import { Pagination, useListPagination } from "../../components/ListControls";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  publicCatalogApi,
  type PublicCatalogRecord,
} from "../../api/publicCatalogApi";
import { getPublicServiceResource } from "./publicServiceResources";

function normalize(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

function formatMoney(item: PublicCatalogRecord) {
  const value =
    item.pricePerNight ??
    item.price ??
    item.pricePerHour ??
    item.basePrice ??
    item.averageBill ??
    item.entryPrice;

  if (typeof value !== "number") return null;

  const currency = typeof item.currency === "string" ? item.currency : "RUB";
  return `${new Intl.NumberFormat("ru-RU").format(value)} ${currency}`;
}

function primaryTitle(item: PublicCatalogRecord) {
  return item.name || item.title || `Карточка #${item.id ?? ""}`;
}

export function CatalogResourcePage() {
  const { resort, setResortCode } = useResort();
  const { resourceKey } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("item");
  const resource = getPublicServiceResource(resourceKey ?? "accommodation");
  const [items, setItems] = useState<PublicCatalogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!resource) return;
    const currentResource = resource;
    let alive = true;

    async function loadItems() {
      setLoading(true);
      setItems([]);
      setError("");
      try {
        const data = selectedId ? [await publicCatalogApi.getById(currentResource.path, selectedId)] : await publicCatalogApi.getAll(currentResource.path, resort.code);
        if (!alive) return;
        if (selectedId && data[0]?.resortCode) setResortCode(data[0].resortCode);
        setItems(data);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message ?? "Не удалось загрузить раздел");
        setItems([]);
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadItems();

    return () => {
      alive = false;
    };
  }, [resource, selectedId, resort.code, setResortCode]);

  const filtered = useMemo(() => {
    const q = normalize(query);
    const source = selectedId ? items.filter(item => String(item.id) === selectedId) : items;
    if (!q) return source;

    return source.filter((item) =>
      [
        item.name,
        item.title,
        item.description,
        item.shortDescription,
        item.address,
        item.phone,
        item.telegram,
        item.website,
        item.slug,
        item.type,
        item.category,
      ]
        .map((value) =>
          normalize(typeof value === "string" ? value : undefined),
        )
        .join(" ")
        .includes(q),
    );
  }, [items, query, selectedId]);
  const pagination = useListPagination(filtered, JSON.stringify([resourceKey, query, selectedId]), 20);

  if (!resource) {
    return <Navigate to="/services" replace />;
  }

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: 16 }}>
      <section className="card page-hero-card">
        <div>
          <Link to="/services" className="btn">
            ← Все услуги
          </Link>
          <h1 style={{ marginBottom: 8 }}>{resource.title}</h1>
          <p className="help" style={{ maxWidth: 760 }}>
            {resource.description}
          </p>
        </div>

        {selectedId && <button className="btn" type="button" onClick={() => { setSearchParams({}); setQuery(""); }}>Показать все варианты</button>}
        <div className="catalog-filter-row">
          <input
            className="input"
            placeholder="Поиск по названию, адресу, описанию..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button type="button" className="btn" onClick={() => setQuery("")}>
              Сбросить
            </button>
          ) : null}
        </div>
      </section>

      <section style={{ marginTop: 14 }}>
        <div className="help">
          {loading ? "Загрузка..." : `Найдено: ${filtered.length}`}
        </div>

        {error ? (
          <div className="card" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Раздел временно недоступен</h3>
            <p className="help">Попробуйте открыть его позже.</p>
          </div>
        ) : null}

        {!loading && !error && filtered.length === 0 ? (
          <div className="card" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>В «{resort.name}» ничего не найдено</h3>
            <p className="help">Проверьте выбранный населённый пункт в шапке сайта или измените фильтры.</p>
          </div>
        ) : null}

        <div className="catalog-list">
          {pagination.items.map((item) => {
            const money = formatMoney(item);
            return (
              <article
                key={item.id ?? item.slug ?? primaryTitle(item)}
                className="card catalog-card"
              >
                <div>
                  <div className="help" style={{ marginBottom: 6 }}>
                    {[item.type, item.category, item.address]
                      .filter(
                        (value) =>
                          typeof value === "string" && value.length > 0,
                      )
                      .join(" · ")}
                  </div>
                  <h3 style={{ marginTop: 0 }}>{primaryTitle(item)}</h3>
                  {item.description || item.shortDescription ? (
                    <p className="help" style={{ marginTop: 8 }}>
                      {(item.description || item.shortDescription) as string}
                    </p>
                  ) : null}

                  <div className="catalog-actions">
                    {item.id != null && !selectedId && <Link className="btn btn-primary" to={`/services/${resource.route}?item=${item.id}`}>Подробнее</Link>}
                    {item.phone ? (
                      <a className="btn" href={`tel:${item.phone}`}>
                        Позвонить
                      </a>
                    ) : null}
                    {item.website ? (
                      <a
                        className="btn"
                        href={
                          item.website.startsWith("http")
                            ? item.website
                            : `https://${item.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        Сайт
                      </a>
                    ) : null}
                    {item.telegram ? (
                      <span className="help">Telegram: {item.telegram}</span>
                    ) : null}
                    {item.whatsapp ? (
                      <span className="help">WhatsApp: {item.whatsapp}</span>
                    ) : null}
                  </div>
                </div>

                <div className="catalog-price-block">
                  {typeof item.rating === "number" ? (
                    <span className="badge">⭐ {item.rating.toFixed(1)}</span>
                  ) : null}
                  {money ? <strong>{money}</strong> : null}
                </div>
              </article>
            );
          })}
        </div>
        <Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/>
      </section>
    </div>
  );
}
