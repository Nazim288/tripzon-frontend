import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useState } from "react";
import { FiLogIn, FiUser, FiLogOut, FiSettings } from "react-icons/fi";
import { WeatherArkhyz } from "./WeatherArkhyz";
import { useChatRealtime } from "../api/chatRealtime";

const navClass = "nav-link";

export function Navbar() {
  const navigate = useNavigate();
  const { token, isAdmin, logout } = useAuth();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const { unreadCount } = useChatRealtime();

  function confirmLogout() {
    logout();
    setIsLogoutOpen(false);
    navigate("/login");
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand">
          <span className="brand-title">Tripzon</span>
        </Link>

        <nav className="nav">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `${navClass} ${isActive ? "is-active" : ""}`
            }
          >
            Главная
          </NavLink>

          <NavLink
            to="/services"
            className={({ isActive }) =>
              `${navClass} ${isActive ? "is-active" : ""}`
            }
          >
            Услуги
          </NavLink>

          <NavLink
            to="/contacts"
            className={({ isActive }) =>
              `${navClass} ${isActive ? "is-active" : ""}`
            }
          >
            Контакты
          </NavLink>

          <NavLink
            to="/map"
            className={({ isActive }) =>
              `${navClass} ${isActive ? "is-active" : ""}`
            }
          >
            Карта
          </NavLink>
        </nav>

        <div className="nav-actions">
          <WeatherArkhyz compact />

          {isAdmin ? (
            <Link to="/admin" className="account-link" title="Админка">
              <FiSettings size={16} />
              <span>Админка</span>
            </Link>
          ) : null}

          {token ? (<>
            <Link to="/chats" className="account-link" title="Сообщения">
              <span>Сообщения</span>{unreadCount > 0 ? <span className="chat-global-badge">{unreadCount}</span> : null}
            </Link>
            <Link to="/profile" className="account-link" title="Профиль">
              <FiUser size={16} />
              <span>Профиль</span>
            </Link>
          </>) : null}

          {!token ? (
            <Link to="/login" className="account-link" title="Войти">
              <FiLogIn size={16} />
              <span>Войти</span>
            </Link>
          ) : (
            <button
              type="button"
              className="account-link account-link--button"
              title="Выйти"
              onClick={() => setIsLogoutOpen(true)}
            >
              <FiLogOut size={16} />
              <span>Выйти</span>
            </button>
          )}
        </div>
      </div>

      {isLogoutOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setIsLogoutOpen(false);
            }
          }}
        >
          <div className="modal card">
            <h3 style={{ marginTop: 0 }}>Выйти из аккаунта?</h3>

            <p className="help" style={{ marginTop: 8 }}>
              Вы точно хотите выйти? Для доступа к профилю потребуется вход.
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 16,
              }}
            >
              <button className="btn" onClick={() => setIsLogoutOpen(false)}>
                Отмена
              </button>

              <button className="btn btn-primary" onClick={confirmLogout}>
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
