// src/layout/useLeftHero.tsx
import React, { useContext, useEffect } from "react";
import { LeftHeroContext } from "../App";

export function useLeftHero(node: React.ReactNode) {
  const setLeftHero = useContext(LeftHeroContext);

  useEffect(() => {
    setLeftHero(node);
    return () => setLeftHero(null); // очистить при уходе со страницы
  }, [setLeftHero, node]);
}
