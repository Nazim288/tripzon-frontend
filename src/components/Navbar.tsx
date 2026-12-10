import { useAdminRequests } from "../api/adminRequests";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useEffect, useState } from "react";
import { FiLogIn, FiUser, FiLogOut, FiSettings, FiVolume2, FiVolumeX, FiBookOpen, FiMessageCircle } from "react-icons/fi";
import { WeatherArkhyz } from "./WeatherArkhyz";
import { useChatRealtime } from "../api/chatRealtime";

import { accountApi, type AccountProfile } from "../api/accountApi";

const navClass = "nav-link";

export function Navbar() {
  const navigate = useNavigate();
  const { token, user, isAdmin, logout } = useAuth();
  const adminCounts = useAdminRequests(isAdmin);
  const adminUnread = Object.values(adminCounts).reduce((sum, value) => sum + (value?.unread || 0), 0);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const { unreadCount, soundEnabled, toggleSound } = useChatRealtime();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  useEffect(() => {
    let active = true;
    setProfile(null);
    const load = () => { if (token) void accountApi.getProfile().then(p => { if (active) setProfile(p); }).catch(() => undefined); };
    load();
    window.addEventListener("tripzon:profile-updated", load);
    window.addEventListener("focus", load);
    return () => { active = false; window.removeEventListener("tripzon:profile-updated", load); window.removeEventListener("focus", load); };
  }, [token]);
  const name = profile?.firstName || user?.email?.split("@")[0] || "Профиль";
  const initials = [profile?.firstName, profile?.lastName].filter(Boolean).map(s => s![0]).join("").toUpperCase() || name.slice(0, 2).toUpperCase();

  const hasInstructorCabinet = Boolean(token && profile && profile.id === user?.personId && profile.roles.some(role => role.replace(/^ROLE_/, "") === "INSTRUCTOR"));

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
              <span>Админка</span>{adminUnread > 0 && <span className="chat-global-badge">{adminUnread}</span>}
            </Link>
          ) : null}

          {token ? (<>
            <Link to="/chats" className="account-link" title="Сообщения" aria-label="Сообщения">
              <FiMessageCircle size={16}/><span>Сообщения</span>{unreadCount > 0 ? <span className="chat-global-badge">{unreadCount}</span> : null}
            </Link>
            {hasInstructorCabinet && <Link to="/instructor-account" className="account-link" title="Кабинет инструктора" aria-label="Мои кабинеты: кабинет инструктора"><FiBookOpen size={16}/><span>Мои кабинеты</span></Link>}
            <Link to="/profile" className="account-link account-link-profile" title="Мой профиль" aria-label="Мой профиль">
              <span className="tz-user-avatar">{profile?.avatarUrl ? <img src={profile.avatarUrl} alt=""/> : initials || <FiUser size={16}/>}</span>
              <span className="tz-user-name">{name}</span>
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
          {token && <button type="button" className="account-link account-link--button" aria-pressed={soundEnabled} aria-label={soundEnabled ? "Отключить звук уведомлений" : "Включить звук уведомлений"} title={soundEnabled ? "Отключить звук уведомлений" : "Включить звук уведомлений"} onClick={toggleSound}>{soundEnabled ? <FiVolume2 size={18}/> : <FiVolumeX size={18}/>}</button>}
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
