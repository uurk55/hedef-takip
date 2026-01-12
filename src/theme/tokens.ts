// src/theme/tokens.ts
export const tokens = {
  colors: {
    primary: "#137fec",

    background: {
      dark: "#101922",
      light: "#f6f7f8",
    },

    surface: {
      // kartlar / paneller
      dark: "#192633",
      // bazı sayfalarda bir tık farklı ton geçmiş; aynı ailede tutuyoruz
      darkAlt: "#1a2632",
      // alt sheet/panel benzeri yüzey
      panelDark: "#0d141c",
    },

    border: {
      surface: "#324d67",
      subtleDark: "rgba(255,255,255,0.05)",
      timeline: "#1f2b38",
    },

    text: {
      primary: "#ffffff",
      secondary: "#92adc9",
      muted: "rgba(255,255,255,0.6)",
    },

    status: {
      success: "#22c55e", // emerald-500
      warning: "#fb923c", // orange-400
      info: "#6366f1",    // indigo-500
      danger: "#ec4899",  // pink-500
      amber: "#fbbf24",   // amber-400
      rose: "#f43f5e",    // rose-500
    },
  },

  typography: {
    fontFamily: {
      display: "Inter",
    },
    fontWeight: {
      regular: "400" as const,
      medium: "500" as const,
      semibold: "600" as const,
      bold: "700" as const,
    },
    fontSize: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 18,
      xl: 20,
      "2xl": 24,
      "3xl": 30,
      "4xl": 36,
      "5xl": 48,
    },
  },

  spacing: {
    // 4'ün katları
    0: 0,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    7: 28,
    8: 32,
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    "2xl": 24,
    full: 9999,
  },

  shadow: {
    // RN'de gölge platforma göre değişir; şimdilik token seviyesinde isim veriyoruz
    // Uygulamada StyleSheet'te platforma göre map'leyeceğiz.
    soft: "soft",
    glowPrimary: "glowPrimary",
  },
} as const;

export type Tokens = typeof tokens;
