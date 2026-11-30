import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

export function SlidingFooter() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY || 0;
      // показываем после 350px (можешь поменять)
      setVisible(y > 350);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`slide-footer ${visible ? "is-visible" : ""}`}>
      <div className="slide-footer__inner">
        <div>
          <div className="slide-footer__title">Tripzon</div>
          <div className="slide-footer__text">
            Быстрое бронирование • Карта • Погода • Поддержка
          </div>
        </div>

        <div className="slide-footer__links">
          <Link className="slide-footer__link" to="/services">
            Услуги
          </Link>
          <Link className="slide-footer__link" to="/map">
            Карта
          </Link>
          <Link className="slide-footer__link" to="/weather">
            Погода
          </Link>
          <Link className="slide-footer__link" to="/contacts">
            Контакты
          </Link>
        </div>

        <div className="slide-footer__actions">
          <Link className="btn btn-primary" to="/services">
            Выбрать услуги
          </Link>
        </div>
      </div>
    </div>
  );
}
