'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

const SidebarContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

/** Mobile drawer state shared by the sidebar and the top bar's menu button. */
export function SidebarStateProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <SidebarContext.Provider value={{ open, setOpen }}>{children}</SidebarContext.Provider>;
}

export const useSidebarState = () => useContext(SidebarContext);
