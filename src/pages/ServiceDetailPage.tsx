// ServiceDetailPage.tsx (React + TS)
import { useMemo, useState } from "react";
import type {
  ServiceDetails,
  ServiceOption,
  PurchaseType,
} from "../types/types";

function formatMoney(m: { amount: number; currency: string; from?: boolean }) {
  const prefix = m.from ? "от " : "";
  const formatted = new Intl.NumberFormat("ru-RU").format(m.amount);
  return `${prefix}${formatted} ${m.currency}`;
}

function purchaseLabel(t: PurchaseType) {
  if (t === "book") return "Забронировать";
  if (t === "rent") return "Арендовать";
  return "Купить";
}

export function ServiceDetailPage({
  service,
  onPrimaryAction,
  onSecondaryAction,
}: {
  service: ServiceDetails;
  onPrimaryAction: (opt?: ServiceOption) => void;
  onSecondaryAction?: () => void;
}) {
  const [typeFilter, setTypeFilter] = useState<PurchaseType | "all">("all");

  const filteredOptions = useMemo(() => {
    if (typeFilter === "all") return service.options;
    return service.options.filter((o) => o.purchaseType === typeFilter);
  }, [service.options, typeFilter]);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: 16 }}>
      {/* HERO */}
      <div
        style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}
      >
        <div>
          <h1 style={{ margin: "8px 0" }}>{service.title}</h1>
          <p style={{ fontSize: 16, opacity: 0.9 }}>{service.longDesc}</p>

          <div
            style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}
          >
            <span
              style={{
                padding: "6px 10px",
                border: "1px solid #ddd",
                borderRadius: 999,
              }}
            >
              Сезон: {service.season}
            </span>
            {(service.tags ?? []).map((t) => (
              <span
                key={t}
                style={{
                  padding: "6px 10px",
                  border: "1px solid #ddd",
                  borderRadius: 999,
                }}
              >
                {t}
              </span>
            ))}
          </div>

          {service.locationNote && (
            <p style={{ marginTop: 10, opacity: 0.8 }}>
              📍 {service.locationNote}
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: 10,
              marginTop: 16,
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={() => onPrimaryAction()}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "none",
                cursor: "pointer",
              }}
            >
              {service.contactCTA?.primaryText ?? "Перейти к оформлению"}
            </button>

            {service.contactCTA?.secondaryText && onSecondaryAction && (
              <button
                onClick={onSecondaryAction}
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: "1px solid #ccc",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                {service.contactCTA.secondaryText}
              </button>
            )}
          </div>
        </div>

        <div>
          <img
            src={service.image}
            alt={service.title}
            style={{
              width: "100%",
              height: 280,
              objectFit: "cover",
              borderRadius: 16,
              border: "1px solid #eee",
            }}
          />
        </div>
      </div>

      {/* HIGHLIGHTS */}
      {(service.highlights?.length ?? 0) > 0 && (
        <div style={{ marginTop: 20 }}>
          <h2>Что вы получите</h2>
          <ul>
            {service.highlights!.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}

      {/* FILTERS */}
      <div style={{ marginTop: 18, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          onClick={() => setTypeFilter("all")}
          style={{ padding: "8px 10px", borderRadius: 10 }}
        >
          Все варианты
        </button>
        <button
          onClick={() => setTypeFilter("book")}
          style={{ padding: "8px 10px", borderRadius: 10 }}
        >
          Бронь
        </button>
        <button
          onClick={() => setTypeFilter("rent")}
          style={{ padding: "8px 10px", borderRadius: 10 }}
        >
          Аренда
        </button>
        <button
          onClick={() => setTypeFilter("buy")}
          style={{ padding: "8px 10px", borderRadius: 10 }}
        >
          Покупка
        </button>
      </div>

      {/* OPTIONS */}
      <div style={{ marginTop: 16 }}>
        <h2>Варианты и цены</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 12,
          }}
        >
          {filteredOptions.map((opt) => (
            <div
              key={opt.id}
              style={{
                border: "1px solid #eee",
                borderRadius: 16,
                padding: 14,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <strong>{opt.title}</strong>
                {opt.popular && (
                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: 999,
                      border: "1px solid #ddd",
                    }}
                  >
                    Популярно
                  </span>
                )}
              </div>

              <div style={{ marginTop: 10, fontSize: 18 }}>
                {formatMoney(opt.price)}
                {opt.unit !== "fixed" ? (
                  <span style={{ opacity: 0.7 }}> / {opt.unit}</span>
                ) : null}
              </div>

              <div style={{ marginTop: 8, opacity: 0.85, fontSize: 14 }}>
                {opt.duration ? <div>⏱ {opt.duration}</div> : null}
                {opt.capacity ? <div>👥 {opt.capacity}</div> : null}
                {opt.level ? <div>🎯 Уровень: {opt.level}</div> : null}
              </div>

              {(opt.includes?.length ?? 0) > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>
                    Включено
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {opt.includes!.slice(0, 4).map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                onClick={() => onPrimaryAction(opt)}
                style={{
                  marginTop: 12,
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {purchaseLabel(opt.purchaseType)}
              </button>

              {(opt.cancellation || (opt.requirements?.length ?? 0) > 0) && (
                <div style={{ marginTop: 10, fontSize: 12, opacity: 0.8 }}>
                  {opt.cancellation ? <div>↩ {opt.cancellation}</div> : null}
                  {(opt.requirements?.length ?? 0) > 0 ? (
                    <div style={{ marginTop: 6 }}>
                      Нужно: {opt.requirements!.slice(0, 2).join(", ")}
                      {opt.requirements!.length > 2 ? "…" : ""}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ADDONS */}
      {(service.addOns?.length ?? 0) > 0 && (
        <div style={{ marginTop: 20 }}>
          <h2>Доп. опции</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
              gap: 12,
            }}
          >
            {service.addOns!.map((a) => (
              <div
                key={a.id}
                style={{
                  border: "1px solid #eee",
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <div style={{ fontWeight: 700 }}>{a.title}</div>
                <div style={{ marginTop: 8 }}>{formatMoney(a.price)}</div>
                {a.note ? (
                  <div style={{ marginTop: 6, opacity: 0.8, fontSize: 13 }}>
                    {a.note}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* INFO BLOCKS */}
      <div
        style={{
          marginTop: 20,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 14,
        }}
      >
        {service.included?.length ? (
          <div
            style={{ border: "1px solid #eee", borderRadius: 16, padding: 14 }}
          >
            <h3 style={{ marginTop: 0 }}>Что включено</h3>
            <ul>
              {service.included.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {service.whatToBring?.length ? (
          <div
            style={{ border: "1px solid #eee", borderRadius: 16, padding: 14 }}
          >
            <h3 style={{ marginTop: 0 }}>Что взять с собой</h3>
            <ul>
              {service.whatToBring.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {service.safety?.length ? (
          <div
            style={{ border: "1px solid #eee", borderRadius: 16, padding: 14 }}
          >
            <h3 style={{ marginTop: 0 }}>Безопасность</h3>
            <ul>
              {service.safety.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {service.paymentPolicy ||
        service.weatherPolicy ||
        service.ageLimit ||
        service.fitness ? (
          <div
            style={{ border: "1px solid #eee", borderRadius: 16, padding: 14 }}
          >
            <h3 style={{ marginTop: 0 }}>Условия</h3>
            {service.ageLimit ? <div>Возраст: {service.ageLimit}</div> : null}
            {service.fitness ? <div>Нагрузка: {service.fitness}</div> : null}
            {service.weatherPolicy ? (
              <div>Погода: {service.weatherPolicy}</div>
            ) : null}
            {service.paymentPolicy ? (
              <div>Оплата: {service.paymentPolicy}</div>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* FAQ */}
      {(service.faq?.length ?? 0) > 0 && (
        <div style={{ marginTop: 22 }}>
          <h2>FAQ</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {service.faq!.map((f, idx) => (
              <div
                key={idx}
                style={{
                  border: "1px solid #eee",
                  borderRadius: 16,
                  padding: 14,
                }}
              >
                <div style={{ fontWeight: 700 }}>{f.q}</div>
                <div style={{ marginTop: 6, opacity: 0.9 }}>{f.a}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM CTA */}
      <div
        style={{
          marginTop: 26,
          padding: 16,
          border: "1px solid #eee",
          borderRadius: 16,
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 800 }}>{service.title}</div>
        <div style={{ opacity: 0.85, marginTop: 6 }}>{service.shortDesc}</div>
        <div
          style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}
        >
          <button
            onClick={() => onPrimaryAction()}
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              border: "none",
              cursor: "pointer",
            }}
          >
            {service.contactCTA?.primaryText ?? "Перейти к оформлению"}
          </button>
          {service.contactCTA?.secondaryText && onSecondaryAction && (
            <button
              onClick={onSecondaryAction}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid #ccc",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              {service.contactCTA.secondaryText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
