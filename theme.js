/* Frantech design tokens + light/dark theme (GREEN brand).
   Colours are CSS variables so the whole app can switch theme. Load this AFTER the tailwind script, in <head>. */
(function () {
  const LIGHT = {
    "tertiary": "64 84 72", "primary-fixed": "209 250 223", "on-secondary-fixed-variant": "0 82 53",
    "surface-bright": "247 250 248", "tertiary-container": "84 106 92", "surface-container-low": "240 246 242",
    "on-tertiary": "255 255 255", "on-secondary": "255 255 255", "background": "247 250 248", "error": "186 26 26",
    "secondary-container": "106 249 183", "surface-container": "233 241 236", "outline": "112 126 117",
    "surface-dim": "208 220 212", "primary-container": "11 143 69", "surface-container-highest": "216 228 220",
    "surface-container-high": "225 235 229", "on-error-container": "147 0 10", "primary-fixed-dim": "134 227 170",
    "tertiary-fixed": "211 233 219", "on-tertiary-fixed": "10 32 20", "surface": "247 250 248",
    "inverse-on-surface": "237 245 240", "on-surface": "16 27 21", "on-tertiary-container": "213 240 222",
    "inverse-primary": "110 231 160", "on-secondary-fixed": "0 33 19", "primary": "8 122 59",
    "inverse-surface": "38 50 43", "outline-variant": "191 203 195", "error-container": "255 218 214",
    "surface-container-lowest": "255 255 255", "on-primary-container": "220 252 231", "on-primary": "255 255 255",
    "secondary": "0 108 71", "secondary-fixed": "109 252 186", "on-surface-variant": "64 76 69",
    "on-error": "255 255 255", "on-secondary-container": "0 113 75"
  };
  const DARK = {
    "tertiary": "160 190 172", "primary-fixed": "6 78 43", "on-secondary-fixed-variant": "0 82 53",
    "surface-bright": "45 60 51", "tertiary-container": "84 106 92", "surface-container-low": "17 28 22",
    "on-tertiary": "255 255 255", "on-secondary": "255 255 255", "background": "10 20 15", "error": "255 180 171",
    "secondary-container": "0 113 75", "surface-container": "22 35 28", "outline": "134 150 140",
    "surface-dim": "10 20 15", "primary-container": "11 143 69", "surface-container-highest": "40 55 46",
    "surface-container-high": "30 44 36", "on-error-container": "255 218 214", "primary-fixed-dim": "60 170 110",
    "tertiary-fixed": "211 233 219", "on-tertiary-fixed": "10 32 20", "surface": "10 20 15",
    "inverse-on-surface": "237 245 240", "on-surface": "222 240 229", "on-tertiary-container": "213 240 222",
    "inverse-primary": "110 231 160", "on-secondary-fixed": "0 33 19", "primary": "22 163 74",
    "inverse-surface": "50 64 56", "outline-variant": "64 78 70", "error-container": "147 0 10",
    "surface-container-lowest": "6 14 10", "on-primary-container": "220 252 231", "on-primary": "255 255 255",
    "secondary": "31 157 104", "secondary-fixed": "109 252 186", "on-surface-variant": "190 205 195",
    "on-error": "105 0 5", "on-secondary-container": "200 255 225"
  };

  // CSS variables
  const toCss = o => Object.keys(o).map(k => "--c-" + k + ":" + o[k]).join(";");
  const st = document.createElement("style");
  st.textContent = ":root{" + toCss(LIGHT) + "}html.dark{" + toCss(DARK) + ";color-scheme:dark}";
  document.head.appendChild(st);

  // Browser bar colour
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.setAttribute("content", "#0B8F45");

  // Theme switching: "light" | "dark" | "system" (saved on this device)
  const KEY = "frantech_theme", mq = matchMedia("(prefers-color-scheme: dark)");
  const Theme = {
    get() { return localStorage.getItem(KEY) || "light"; },
    isDark() { const m = this.get(); return m === "dark" || (m === "system" && mq.matches); },
    apply() { document.documentElement.classList.toggle("dark", this.isDark()); },
    set(m) { localStorage.setItem(KEY, m); this.apply(); }
  };
  window.Theme = Theme;
  Theme.apply();
  mq.addEventListener && mq.addEventListener("change", () => { if (Theme.get() === "system") Theme.apply(); });

  // Tailwind config
  const c = {};
  Object.keys(LIGHT).forEach(k => c[k] = "rgb(var(--c-" + k + ") / <alpha-value>)");
  tailwind.config = {
    darkMode: "class",
    theme: { extend: {
      colors: c,
      borderRadius: { DEFAULT: "0.25rem", lg: "0.5rem", xl: "0.75rem", full: "9999px" },
      spacing: { "space-xs": "0.25rem", "space-md": "1rem", "space-lg": "1.5rem", "space-sm": "0.5rem", "gutter": "1rem", "margin": "1.25rem", "space-xl": "2rem" },
      fontFamily: {
        "currency-display": ["Plus Jakarta Sans"], "headline-md": ["Plus Jakarta Sans"], "headline-lg": ["Plus Jakarta Sans"],
        "headline-xl": ["Plus Jakarta Sans"], "headline-sm": ["Plus Jakarta Sans"],
        "label-lg": ["Inter"], "label-md": ["Inter"], "label-sm": ["Inter"],
        "body-lg": ["Inter"], "body-md": ["Inter"], "body-sm": ["Inter"]
      },
      fontSize: {
        "currency-display": ["30px", { lineHeight: "36px", fontWeight: "800" }],
        "headline-md": ["20px", { lineHeight: "28px", fontWeight: "600" }],
        "headline-lg": ["26px", { lineHeight: "34px", fontWeight: "700" }],
        "headline-xl": ["32px", { lineHeight: "40px", fontWeight: "700" }],
        "headline-sm": ["17px", { lineHeight: "24px", fontWeight: "600" }],
        "label-lg": ["14px", { lineHeight: "18px", fontWeight: "600" }],
        "label-md": ["12px", { lineHeight: "16px", fontWeight: "600" }],
        "label-sm": ["11px", { lineHeight: "14px", fontWeight: "500" }],
        "body-lg": ["16px", { lineHeight: "24px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "20px", fontWeight: "400" }],
        "body-sm": ["12px", { lineHeight: "16px", fontWeight: "400" }]
      }
    } }
  };
})();
