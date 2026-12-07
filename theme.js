/* Frantech design tokens + light/dark theme.
   Colours are CSS variables so the whole app can switch theme. Load this AFTER the tailwind script, in <head>. */
(function () {
  const LIGHT = {
    "tertiary": "64 80 90", "primary-fixed": "221 225 255", "on-secondary-fixed-variant": "0 82 53",
    "surface-bright": "250 248 255", "tertiary-container": "87 104 114", "surface-container-low": "242 243 255",
    "on-tertiary": "255 255 255", "on-secondary": "255 255 255", "background": "250 248 255", "error": "186 26 26",
    "secondary-container": "106 249 183", "surface-container": "234 237 255", "outline": "115 118 136",
    "surface-dim": "210 217 244", "primary-container": "0 82 255", "surface-container-highest": "218 226 253",
    "surface-container-high": "226 231 255", "on-error-container": "147 0 10", "primary-fixed-dim": "183 196 255",
    "tertiary-fixed": "211 229 241", "on-tertiary-fixed": "12 30 38", "surface": "250 248 255",
    "inverse-on-surface": "238 240 255", "on-surface": "19 27 46", "on-tertiary-container": "213 231 243",
    "inverse-primary": "183 196 255", "on-secondary-fixed": "0 33 19", "primary": "0 62 199",
    "inverse-surface": "40 48 68", "outline-variant": "195 197 217", "error-container": "255 218 214",
    "surface-container-lowest": "255 255 255", "on-primary-container": "223 227 255", "on-primary": "255 255 255",
    "secondary": "0 108 71", "secondary-fixed": "109 252 186", "on-surface-variant": "67 70 86",
    "on-error": "255 255 255", "on-secondary-container": "0 113 75"
  };
  const DARK = {
    "tertiary": "160 180 194", "primary-fixed": "31 47 107", "on-secondary-fixed-variant": "0 82 53",
    "surface-bright": "52 57 73", "tertiary-container": "87 104 114", "surface-container-low": "22 27 43",
    "on-tertiary": "255 255 255", "on-secondary": "255 255 255", "background": "14 19 34", "error": "255 180 171",
    "secondary-container": "0 113 75", "surface-container": "26 31 47", "outline": "141 144 162",
    "surface-dim": "14 19 34", "primary-container": "0 82 255", "surface-container-highest": "47 52 69",
    "surface-container-high": "37 41 58", "on-error-container": "255 218 214", "primary-fixed-dim": "120 140 230",
    "tertiary-fixed": "211 229 241", "on-tertiary-fixed": "12 30 38", "surface": "14 19 34",
    "inverse-on-surface": "238 240 255", "on-surface": "222 225 248", "on-tertiary-container": "213 231 243",
    "inverse-primary": "183 196 255", "on-secondary-fixed": "0 33 19", "primary": "59 111 255",
    "inverse-surface": "52 57 80", "outline-variant": "67 70 86", "error-container": "147 0 10",
    "surface-container-lowest": "9 14 28", "on-primary-container": "223 227 255", "on-primary": "255 255 255",
    "secondary": "31 157 104", "secondary-fixed": "109 252 186", "on-surface-variant": "195 197 217",
    "on-error": "105 0 5", "on-secondary-container": "200 255 225"
  };

  // CSS variables
  const toCss = o => Object.keys(o).map(k => "--c-" + k + ":" + o[k]).join(";");
  const st = document.createElement("style");
  st.textContent = ":root{" + toCss(LIGHT) + "}html.dark{" + toCss(DARK) + ";color-scheme:dark}";
  document.head.appendChild(st);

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
