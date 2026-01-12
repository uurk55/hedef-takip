// src/theme/ThemeProvider.tsx
import React, { createContext, useContext, useMemo } from "react";
import { tokens, type Tokens } from "./tokens";

type Theme = {
  tokens: Tokens;
  mode: "dark" | "light";
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Şimdilik tasarımın ana modu dark. Sonra istersek sistem temasına bağlarız.
  const mode: Theme["mode"] = "dark";

  const value = useMemo<Theme>(() => ({ tokens, mode }), [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
