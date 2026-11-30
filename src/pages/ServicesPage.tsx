import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  publicServiceResources,
  type ServiceCategory,
  type ServiceSeason,
} from "./services/publicServiceResources";
import "./ServicesPage.css";

const categoryFilters: Array<{ value: "all" | ServiceCategory; label: string }> = [
  { value: "all", label: "Все" },
  { value: "stay", label: "Жильё" },
  { value: "activity", label: "Активный отдых" },
  { value: "food", label: "Еда" },
  { value: "transport", label: "Транспорт" },
  { value: "info", label: "Полезное" },
];

const seasonFilters: Array<{ value: ServiceSeason; label: string }> = [
  { value: "all", label: "Круглый год" },
  { value: "winter", label: "Зима" },
  { value: "summer", label: "Лето" },
];

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function seasonLabel(season: ServiceSeason) {
  if (season === "winter") return "Зимний сезон";
  if (season === "summer") return "Летний сезон";
  return "Круглый год";
}

export function ServicesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ServiceCategory>("all");
  const [season, setSeason] = useState<ServiceSeason>("all");

  const filteredResources = useMemo(() => {
    const q = normalize(query);

    return publicServiceResources.filter((resource) => {
      const matchesQuery = !q || [
        resource.title,
        resource.description,
        resource.eyebrow,
        ...resource.highlights,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);

      const matchesCategory = category === "all" || resource.category === category;
      const matchesSeason = season === "all" || resource.season === "all" || resource.season === season;

      return matchesQuery && matchesCategory && matchesSeason;
    });
  }, [category, query, season]);

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setSeason("all");
  }

  return (
    <div className="services-page">
      <section className="services-hero">
        <div className="services-hero__content">
          <span className="services-kicker">АРХЫЗ · КАТАЛОГ</span>
          <h1>Услуги и отдых в Архызе</h1>
          <p>
            Всё необходимое для поездки в одном месте: размещение, активный отдых,
            инструкторы, прокат, транспорт, питание и полезная информация.
          </p>
        </div>

        <div className="services-hero__stats" aria-label="Информация о каталоге">
          <div>
            <strong>{publicServiceResources.length}</strong>
            <span>разделов каталога</span>
          </div>
          <div>
            <strong>Зима + лето</strong>
            <span>сезонные варианты отдыха</span>
          </div>
          <div>
            <strong>В одном месте</strong>
            <span>цены, контакты и детали</span>
          </div>
        </div>
      </section>

      <section className="services-filter-panel" aria-label="Фильтры услуг">
        <div className="services-search">
          <span className="services-search__icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Найти услугу или раздел..."
            aria-label="Поиск по услугам"
          />
          {query ? (
            <button type="button" className="services-search__clear" onClick={() => setQuery("")}>
              Очистить
            </button>
          ) : null}
        </div>

        <div className="services-filter-groups">
          <div className="services-filter-group">
            <span className="services-filter-label">Категория</span>
            <div className="services-chips">
              {categoryFilters.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={`services-chip ${category === item.value ? "is-active" : ""}`}
                  onClick={() => setCategory(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="services-filter-group services-filter-group--season">
            <span className="services-filter-label">Сезон</span>
            <div className="services-chips">
              {seasonFilters.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={`services-chip ${season === item.value ? "is-active" : ""}`}
                  onClick={() => setSeason(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="services-catalog">
        <div className="services-catalog__head">
          <div>
            <span className="services-catalog__eyebrow">КАТАЛОГ</span>
            <h2>Выберите нужный раздел</h2>
          </div>
          <div className="services-result-count">
            Найдено: <strong>{filteredResources.length}</strong>
          </div>
        </div>

        {filteredResources.length > 0 ? (
          <div className="services-card-grid">
            {filteredResources.map((resource) => (
              <article key={resource.route} className="service-catalog-card">
                <Link to={`/services/${resource.route}`} className="service-catalog-card__media" aria-label={`Открыть ${resource.title}`}>
                  <img src={resource.image} alt={resource.imageAlt} loading="lazy" />
                  <span className="service-catalog-card__season">{seasonLabel(resource.season)}</span>
                </Link>

                <div className="service-catalog-card__body">
                  <div className="service-catalog-card__eyebrow">{resource.eyebrow}</div>
                  <h3>{resource.title}</h3>
                  <p>{resource.description}</p>

                  <div className="service-catalog-card__meta">
                    {resource.highlights.map((highlight) => (
                      <span key={highlight}>{highlight}</span>
                    ))}
                  </div>

                  <div className="service-catalog-card__footer">
                    <Link to={`/services/${resource.route}`} className="service-catalog-card__link">
                      Смотреть варианты <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="services-empty">
            <strong>По выбранным фильтрам ничего не найдено</strong>
            <p>Попробуйте изменить категорию, сезон или поисковый запрос.</p>
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          </div>
        )}
      </section>

      <section className="services-assurance">
        <div>
          <span>01</span>
          <strong>Проверяйте условия</strong>
          <p>На странице каждого раздела собраны основные условия, цены и контакты.</p>
        </div>
        <div>
          <span>02</span>
          <strong>Планируйте заранее</strong>
          <p>В высокий сезон жильё, инструкторов и популярные активности лучше выбирать заранее.</p>
        </div>
        <div>
          <span>03</span>
          <strong>Уточняйте детали</strong>
          <p>Перед поездкой уточняйте актуальность стоимости, расписания и погодных условий.</p>
        </div>
      </section>
    </div>
  );
}
