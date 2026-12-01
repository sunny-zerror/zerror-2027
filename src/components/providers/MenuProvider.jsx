"use client";

import { createContext, use, useState } from "react";

const MenuContext = createContext(null);

/**
 * The header menu's state, so any client component can open it — straight onto the project
 * form, say: const { openMenu } = useMenu(); <button onClick={() => openMenu("project")}>
 */
export function MenuProvider({ children }) {
  const [state, setState] = useState({ open: false, panel: "menu" });

  const value = {
    ...state,
    /** panel: "menu" (the links) or "project" (the project form) */
    openMenu: (panel = "menu") => setState({ open: true, panel }),
    closeMenu: () => setState((current) => ({ ...current, open: false })),
    showPanel: (panel) => setState((current) => ({ ...current, panel })),
  };

  return <MenuContext value={value}>{children}</MenuContext>;
}

export function useMenu() {
  const menu = use(MenuContext);
  if (!menu) throw new Error("useMenu() needs <MenuProvider> around it (components/providers/Providers.jsx)");
  return menu;
}
