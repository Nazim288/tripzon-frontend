import React, { useState } from "react";
import { Outlet } from "react-router-dom";

type LeftHeroCtx = {
  setLeftHero: (node: React.ReactNode) => void;
};

export function AppLayout() {
  const [leftHero, setLeftHero] = useState<React.ReactNode>(null);

  return (
    <div className="app-shell">
      {/* твой topbar */}
      {/* ... */}

      <div className="page-body">
        {/* LEFT: hero контент от страницы */}
        <aside className="page-left" aria-label="Левый блок страницы">
          <div className="page-left__sticky">
            {leftHero ? <div className="card">{leftHero}</div> : null}
          </div>
        </aside>

        {/* CENTER: main content */}
        <main className="page-main">
          <Outlet context={{ setLeftHero } satisfies LeftHeroCtx} />
        </main>

        {/* RIGHT: погода глобально (как у тебя было) */}
        <aside className="page-right" aria-label="Погода">
          {/* тут твой глобальный блок погоды */}
          {/* <WeatherFixed /> или что у тебя */}
        </aside>
      </div>
    </div>
  );
}
