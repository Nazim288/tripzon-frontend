import { useState } from "react";
import { FiSearch } from "react-icons/fi";
import { Link } from "react-router-dom";
import { publicServiceResources } from "./services/publicServiceResources";
import "./ServicesPage.css";

export function ServicesPage() {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase("ru").replace(/ё/g, "е");
  const resources = normalized.length < 2 ? publicServiceResources : publicServiceResources.filter(resource =>
    [resource.title, resource.description, ...resource.highlights].join(" ").toLocaleLowerCase("ru").replace(/ё/g, "е").includes(normalized));

  return <div className="services-page">
    <section className="services-hero services-hero--compact">
      <div className="services-hero__content"><h1>Услуги и отдых</h1><p>Выберите подходящий раздел.</p></div>
    </section>
    <div className="services-layout">
      <aside className="services-sidebar" aria-label="Навигация по услугам">
        <h2>Все услуги</h2>
        <nav className="services-sidebar__links" aria-label="Разделы каталога">
          {publicServiceResources.map(resource => <Link key={resource.route} to={`/services/${resource.route}`}>{resource.title}<span aria-hidden="true">›</span></Link>)}
        </nav>
      </aside>
      <section className="services-catalog">
        <label className="services-live-search"><FiSearch aria-hidden="true"/><input className="input" type="search" aria-label="Поиск услуг" placeholder="Поиск услуг" value={query} onChange={event => setQuery(event.target.value)}/></label>
        {resources.length === 0 && <div className="card" role="status">Услуги по этому запросу не найдены.</div>}
        <div className="services-card-grid">
          {resources.map(resource => <article key={resource.route} className="service-catalog-card">
            <Link to={`/services/${resource.route}`} className="service-catalog-card__media" aria-label={`Открыть ${resource.title}`}><img src={resource.image} alt={resource.imageAlt} loading="lazy"/></Link>
            <div className="service-catalog-card__body"><h3><Link to={`/services/${resource.route}`}>{resource.title}</Link></h3><p>{resource.description}</p>
              <div className="service-catalog-card__meta">{resource.highlights.map(highlight => <span key={highlight}>{highlight}</span>)}</div>
              <div className="service-catalog-card__footer"><Link to={`/services/${resource.route}`} className="service-catalog-card__link">Смотреть варианты <span aria-hidden="true">→</span></Link></div>
            </div>
          </article>)}
        </div>
      </section>
    </div>
  </div>;
}
