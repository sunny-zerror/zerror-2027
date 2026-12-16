"use client";

import { createContext, use, useState } from "react";

const MenuContext = createContext(null);

/** The header menu's state, so any client component can open it: const { openMenu } = useMenu() */
export function MenuProvider({ children }) {
  const [open, setOpen] = useState(false);

  const value = {
    open,
    openMenu: () => setOpen(true),
    closeMenu: () => setOpen(false),
  };

  return <MenuContext value={value}>{children}</MenuContext>;
}

export function useMenu() {
  const menu = use(MenuContext);
  if (!menu) throw new Error("useMenu() needs <MenuProvider> around it (components/providers/Providers.jsx)");
  return menu;
}
