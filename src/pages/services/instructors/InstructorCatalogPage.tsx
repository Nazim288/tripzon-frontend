import { useResort } from "../../../api/resort";
import { Pagination, useListPagination } from "../../../components/ListControls";
import { directionLabels as labels, getDirections, formatDirections, instructorName } from "../../../types/instructorDirections";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { instructorApi, type Instructor } from "../../../api/instructorMarketplaceApi";
import { InstructorFavoriteButton } from "../../../components/InstructorFavoriteButton";
import "./InstructorMarketplace.css";

const normalize = (value: string) => value.trim().toLocaleLowerCase("ru").replace(/ё/g, "е");

export function InstructorCatalogPage() {
    const { resort } = useResort();
    return <InstructorCatalogContent key={resort.code} resortCode={resort.code} resortName={resort.name}/>;
}

function InstructorCatalogContent({ resortCode, resortName }: { resortCode: string; resortName: string }) {
    const [items, setItems] = useState<Instructor[]>([]);
    const [q, setQ] = useState("");
    const [type, setType] = useState("");
    const [max, setMax] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        let alive = true;
        setLoading(true);
        setLoadError(false);
        instructorApi.list(undefined, resortCode).then(data => {
            if (alive) setItems(data);
        }).catch(() => {
            if (alive) {
                setItems([]);
                setLoadError(true);
            }
        }).finally(() => {
            if (alive) setLoading(false);
        });
        return () => { alive = false; };
    }, [resortCode]);

    const query = normalize(q);
    const data = useMemo(() => items.filter(item =>
        (!type || getDirections(item).includes(type)) &&
        (!max || (item.pricePerHour != null && item.pricePerHour <= Number(max))) &&
        (query.length < 2 || normalize(`${instructorName(item)} ${item.description || ""} ${formatDirections(item)}`).includes(query))
    ), [items, query, type, max]);
    const pagination = useListPagination(data, JSON.stringify([query, type, max]), 12);

    return <div className="im-page">
        <section className="card im-hero">
            <Link className="btn" to="/services">← Все услуги</Link>
            <div><h1>Найдите своего инструктора</h1><p className="help">Выберите специалиста, свободное время и забронируйте занятие.</p></div>
            <div className="im-filters im-catalog-filters">
                <label>Имя или описание<input className="input" type="search" placeholder="Поиск" value={q} onChange={event => setQ(event.target.value)}/></label>
                <label>Направление<select className="input" value={type} onChange={event => setType(event.target.value)}><option value="">Все направления</option>{Object.entries(labels).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
                <label>Цена до, ₽/ч<input className="input" type="number" inputMode="numeric" min="0" placeholder="Без ограничения" value={max} onChange={event => setMax(event.target.value)}/></label>
            </div>
        </section>
        <div className="im-count" role="status">{loading ? "Загрузка…" : `Найдено инструкторов: ${data.length}`}</div>
        <section className="im-grid">{pagination.items.map(item => <InstructorCard key={item.id} x={item}/>)}</section>
        <Pagination current={pagination.current} total={pagination.total} setPage={pagination.setPage}/>
        {loadError ? <div className="card im-empty" role="alert">Не удалось загрузить инструкторов в «{resortName}». Попробуйте позже.</div> : !loading && !data.length ? <div className="card im-empty">В выбранном населённом пункте «{resortName}» инструкторов по вашим параметрам не найдено. Проверьте населённый пункт в шапке или измените фильтры.</div> : null}
    </div>;
}

function InstructorCard({ x }: { x: Instructor }) {
    const [photo, setPhoto] = useState(x.profileImageUrl || "");
    useEffect(() => {
        let active = true;
        instructorApi.images(x.id).then(images => {
            if (active) setPhoto((images.find(image => image.mainImage) || images[0])?.imageUrl || x.profileImageUrl || "");
        }).catch(() => undefined);
        return () => { active = false; };
    }, [x.id, x.profileImageUrl]);
    return <article className="card im-card">
        <div className="im-photo">
            {photo ? <img src={photo} alt={instructorName(x)} loading="lazy" onError={() => setPhoto("")}/> : <div className="im-avatar">{(x.firstName?.[0] || "И") + (x.lastName?.[0] || "")}</div>}
            <span className="im-verified">✓ Проверенный профиль</span>
        </div>
        <div className="im-card-body">
            <div className="im-row"><span className="badge">{formatDirections(x)}</span>{x.rating ? <strong>★ {x.rating.toFixed(1)}</strong> : null}</div>
            <h2>{instructorName(x)}</h2>
            <p className="help im-desc">{x.description || "Профессиональные занятия."}</p>
            <div className="im-meta"><span>Стаж: <b>{x.experienceYears ?? "—"} лет</b></span><span>Языки: <b>{x.languages || "—"}</b></span></div>
            <div className="im-card-foot">
                {x.pricePerHour != null ? <strong>От {x.pricePerHour.toLocaleString("ru-RU")} ₽ / чел. / час</strong> : <small className="help">Услуги пока не указаны</small>}
                <div className="im-card-actions"><InstructorFavoriteButton id={x.id}/><Link className="btn btn-primary" to={`/services/instructors/${x.id}`}>Перейти в профиль</Link></div>
            </div>
        </div>
    </article>;
}
