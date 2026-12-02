import { useState, useEffect, useId, createContext, useContext, useMemo, useRef } from "react";

type Screen = "user-login" | "user-home" | "user-category" | "user-dish-detail" | "user-cart" | "user-review" | "user-payment" | "user-tracking" | "user-order-detail" | "user-second-notif" | "user-qr-show" | "user-profile" | "admin-login" | "admin-dashboard" | "admin-menus" | "admin-orders" | "admin-qr-scan" | "admin-sales" | "admin-settings";
type Category = "economico" | "universitario" | "ejecutivo" | "especial" | "carta";
type Lang = "es" | "en";
type TextScale = 1 | 1.25 | 1.5;
type OrderStatus = "pendiente" | "preparacion" | "listo" | "entregado";
type AdminOrderStatus = "Pendiente" | "Preparación" | "Listo" | "Entregado";
type PayMethod = "efectivo" | "yape" | "plin";

interface Settings { dark: boolean;  textScale: TextScale;  lang: Lang;  readAloud: boolean;  vibration: boolean;  highContrast: boolean;  colorblind: boolean;  speechRate: number;  voiceAssistant: boolean;}
interface User { email: string; password: string; name: string; }
interface MenuItem { dish: string; price: number; variants?: string[]; disabled?: boolean; }
type MenusState = Record<Category, MenuItem[]>;
interface Entrada { name: string; active: boolean; }
type EntradasState = Entrada[];
interface CartItem { category: Category; dish: string; price: number; qty: number; entrada?: string; variant?: string; }
interface OrderState { category: Category | null; dish: string; price: number; entrada: string; cart: CartItem[]; paymentMethod: PayMethod | ""; }
interface PastOrder { id: string; date: string; email: string; item: CartItem; }
interface AdminOrderItem { dish: string; qty: number; price: number; variant?: string; entrada?: string; category: Category; }
interface AdminOrder { id: string; date: string; user: string; email: string; menu: string; pay: PayMethod; status: AdminOrderStatus; entrada: string; total: number; items: AdminOrderItem[]; }

const TAP = 48; const MIN_QTY = 1; const MAX_QTY = 3; const TOLERANCE_MIN = 10; const EXTRA_MIN = 5; const PAY_NUMBER = "987-654-321";
const DEFAULT_SETTINGS: Settings = {  dark: false,  textScale: 1,  lang: "es",  readAloud: false,  vibration: true,  highContrast: false,  colorblind: false,  speechRate: 1,  voiceAssistant: true, };
const RECO_BUDGET = 9;
const fs = (n: number) => `calc(${n}px * var(--fs, 1))`;

const USERS: User[] = [
  { email: "U21203050@utp.edu.pe", password: "12345678", name: "Valeria Quispe" },
  { email: "U21306040@utp.edu.pe", password: "98765432", name: "Diego Huamán" },
  { email: "U23568914@utp.edu.pe", password: "56234123", name: "Sofía Flores" },
];
const EMPTY_ORDER: OrderState = { category: null, dish: "", price: 0, entrada: "", cart: [], paymentMethod: "" };

const C = {
  page: "var(--page)", bg: "var(--bg)", bg2: "var(--bg2)", bg3: "var(--bg3)", line: "var(--line)", line2: "var(--line2)",
  ink: "var(--ink)", onInk: "var(--on-ink)", text2: "var(--text2)", muted: "var(--muted)", mutedOnInk: "var(--muted-on-ink)",
  disBg: "var(--dis-bg)", disFg: "var(--dis-fg)",
  accent: "var(--accent)", accentFg: "var(--accent-fg)", accentSoft: "var(--accent-soft)", accentSoftFg: "var(--accent-soft-fg)",
  success: "var(--success)", successSoft: "var(--success-soft)", successSoftFg: "var(--success-soft-fg)",
  danger: "var(--danger)", dangerSoft: "var(--danger-soft)", dangerSoftFg: "var(--danger-soft-fg)",
  info: "var(--info)", infoSoft: "var(--info-soft)", infoSoftFg: "var(--info-soft-fg)", warning: "var(--warning)",
};

const THEME_CSS = `
.vt{--fs:1;--page:#eef1f5;--bg:#ffffff;--bg2:#f8fafc;--bg3:#f1f5f9;--line:#e2e8f0;--line2:#475569;
--ink:#0f172a;--on-ink:#ffffff;--text2:#1f2937;--muted:#475569;--muted-on-ink:#e2e8f0;--dis-bg:#e2e8f0;--dis-fg:#64748b;--focus:#c2410c;
--accent:#c2410c;--accent-fg:#ffffff;--accent-soft:#fff7ed;--accent-soft-fg:#7c2d12;
--success:#15803d;--success-fg:#ffffff;--success-soft:#dcfce7;--success-soft-fg:#14532d;
--warning:#b45309;--warning-fg:#ffffff;--warning-soft:#fef3c7;--warning-soft-fg:#78350f;
--danger:#b91c1c;--danger-fg:#ffffff;--danger-soft:#fee2e2;--danger-soft-fg:#7f1d1d;
--info:#0369a1;--info-soft:#e0f2fe;--info-soft-fg:#0c4a6e;
--brand-grad:linear-gradient(135deg,#7c2d12 0%,#9a3412 45%,#c2410c 100%);
--header-grad:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);
--st-pendiente-bg:#fef3c7;--st-pendiente-fg:#78350f;--st-pendiente-bd:#b45309;
--st-preparacion-bg:#dbeafe;--st-preparacion-fg:#1e3a8a;--st-preparacion-bd:#1e40af;
--st-listo-bg:#dcfce7;--st-listo-fg:#14532d;--st-listo-bd:#15803d;
--st-entregado-bg:#e2e8f0;--st-entregado-fg:#1f2937;--st-entregado-bd:#4b5563;
--dish-chicken:linear-gradient(135deg,#fef3c7,#fbbf24);--dish-fish:linear-gradient(135deg,#dbeafe,#60a5fa);
--dish-meat:linear-gradient(135deg,#fecaca,#f87171);--dish-soup:linear-gradient(135deg,#fed7aa,#fb923c);
--dish-salad:linear-gradient(135deg,#dcfce7,#86efac);--dish-pasta:linear-gradient(135deg,#fef9c3,#fde047);
--dish-default:linear-gradient(135deg,#e2e8f0,#cbd5e1)}
.vt.vt-dark{--page:#020617;--bg:#0f172a;--bg2:#151f36;--bg3:#1e293b;--line:#334155;--line2:#94a3b8;
--ink:#f1f5f9;--on-ink:#0f172a;--text2:#e2e8f0;--muted:#cbd5e1;--muted-on-ink:#94a3b8;--dis-bg:#334155;--dis-fg:#cbd5e1;--focus:#fb923c;
--accent:#fb923c;--accent-fg:#0f172a;--accent-soft:#431407;--accent-soft-fg:#fed7aa;
--success:#4ade80;--success-fg:#052e16;--success-soft:#052e16;--success-soft-fg:#86efac;
--warning:#fbbf24;--warning-fg:#451a03;--warning-soft:#451a03;--warning-soft-fg:#fcd34d;
--danger:#f87171;--danger-fg:#450a0a;--danger-soft:#450a0a;--danger-soft-fg:#fecaca;
--info:#38bdf8;--info-soft:#082f49;--info-soft-fg:#bae6fd;
--brand-grad:linear-gradient(135deg,#9a3412 0%,#c2410c 50%,#fb923c 100%);
--header-grad:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);
--st-pendiente-bg:#451a03;--st-pendiente-fg:#fcd34d;--st-pendiente-bd:#f59e0b;
--st-preparacion-bg:#172554;--st-preparacion-fg:#bfdbfe;--st-preparacion-bd:#60a5fa;
--st-listo-bg:#052e16;--st-listo-fg:#86efac;--st-listo-bd:#22c55e;
--st-entregado-bg:#334155;--st-entregado-fg:#f1f5f9;--st-entregado-bd:#94a3b8}
.vt.vt-cb{--accent:#0072B2;--accent-fg:#ffffff;--accent-soft:#e0f2fe;--accent-soft-fg:#0c4a6e;
--success:#4338CA;--success-fg:#ffffff;--success-soft:#e0e7ff;--success-soft-fg:#1e1b4b;
--warning:#E69F00;--warning-fg:#000000;--warning-soft:#fef3c7;--warning-soft-fg:#78350f;
--danger:#CC79A7;--danger-fg:#ffffff;--danger-soft:#fce7f3;--danger-soft-fg:#831843;
--info:#56B4E9;--info-soft:#e0f2fe;--info-soft-fg:#0c4a6e;--focus:#0072B2;
--brand-grad:linear-gradient(135deg,#0c4a6e 0%,#075985 50%,#0072B2 100%);
--st-pendiente-bg:#fef3c7;--st-pendiente-fg:#78350f;--st-pendiente-bd:#E69F00;
--st-preparacion-bg:#e0f2fe;--st-preparacion-fg:#0c4a6e;--st-preparacion-bd:#56B4E9;
--st-listo-bg:#e0e7ff;--st-listo-fg:#1e1b4b;--st-listo-bd:#4338CA;
--st-entregado-bg:#e2e8f0;--st-entregado-fg:#1f2937;--st-entregado-bd:#4b5563;
--dish-chicken:linear-gradient(135deg,#fef3c7,#fbbf24);--dish-fish:linear-gradient(135deg,#e0f2fe,#56b4e9);
--dish-meat:linear-gradient(135deg,#fce7f3,#cc79a7);--dish-soup:linear-gradient(135deg,#fed7aa,#fb923c);
--dish-salad:linear-gradient(135deg,#e0e7ff,#818cf8);--dish-pasta:linear-gradient(135deg,#fef9c3,#fde047);
--dish-default:linear-gradient(135deg,#e2e8f0,#cbd5e1)}
.vt.vt-dark.vt-cb{--accent:#56B4E9;--accent-fg:#0c4a6e;--accent-soft:#082f49;--accent-soft-fg:#bae6fd;
--success:#A5B4FC;--success-fg:#1e1b4b;--success-soft:#1e1b4b;--success-soft-fg:#c7d2fe;
--warning:#fbbf24;--warning-fg:#451a03;--warning-soft:#451a03;--warning-soft-fg:#fcd34d;
--danger:#F9A8D4;--danger-fg:#500724;--danger-soft:#500724;--danger-soft-fg:#fbcfe8;
--info:#7dd3fc;--info-soft:#082f49;--info-soft-fg:#bae6fd;--focus:#56B4E9;
--brand-grad:linear-gradient(135deg,#075985 0%,#0072B2 50%,#56B4E9 100%);
--st-pendiente-bg:#451a03;--st-pendiente-fg:#fcd34d;--st-pendiente-bd:#E69F00;
--st-preparacion-bg:#082f49;--st-preparacion-fg:#bae6fd;--st-preparacion-bd:#56B4E9;
--st-listo-bg:#1e1b4b;--st-listo-fg:#c7d2fe;--st-listo-bd:#818cf8;
--st-entregado-bg:#334155;--st-entregado-fg:#f1f5f9;--st-entregado-bd:#94a3b8}
.vt.vt-contrast{--bg:#fff;--bg2:#fff;--bg3:#f1f5f9;--line:#000;--line2:#000;--ink:#000;--text2:#000;--muted:#111827;--dis-fg:#000}
.vt.vt-dark.vt-contrast{--bg:#000;--bg2:#0a0a0a;--bg3:#1f2937;--line:#fff;--line2:#fff;--ink:#fff;--text2:#fff;--muted:#f3f4f6;--dis-fg:#fff}
.vt button,.vt input,.vt label{font-family:Nunito,system-ui,sans-serif}
.vt button{color:inherit}.vt input{color:var(--ink)}.vt input::placeholder{color:var(--muted);opacity:1}
.vt :focus-visible{outline:3px solid var(--focus);outline-offset:3px;border-radius:6px}.vt h1:focus{outline:none}
@keyframes vt-pulse{0%,100%{box-shadow:0 0 0 0 var(--success)}50%{box-shadow:0 0 0 8px transparent}}.vt-pulse{animation:vt-pulse 1.6s ease-in-out infinite}
@keyframes vt-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}.vt-shake{animation:vt-shake .4s ease-in-out 2}
@keyframes vt-read-hl{0%{background:var(--accent-soft);box-shadow:0 0 0 3px var(--accent);border-radius:8px}100%{background:transparent;box-shadow:none}}.vt-read-hl{animation:vt-read-hl 1s ease-out;border-radius:8px}
@keyframes vt-slide-down{0%{transform:translateY(-100%);opacity:0}100%{transform:translateY(0);opacity:1}}.vt-slide-down{animation:vt-slide-down .3s ease-out}
@keyframes vt-voice-wave{0%,100%{transform:scaleY(.35);opacity:.55}50%{transform:scaleY(1);opacity:1}}.vt-voice-wave{animation:vt-voice-wave .8s ease-in-out infinite;transform-origin:center}
@media (prefers-reduced-motion:reduce){.vt *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
/* ── RESPONSIVE: celular, tablet y vista previa de escritorio ── */
.vt .vt-shell{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--page)}
.vt .vt-device{width:var(--dw);height:var(--dh);max-height:95vh;border:2px solid var(--ink);border-radius:40px;overflow:hidden;background:var(--bg);color:var(--ink);position:relative;box-shadow:0 20px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;container-type:inline-size;container-name:dev}
.vt .vt-statusbar{background:var(--ink);color:var(--on-ink);padding:8px 24px;display:flex;justify-content:space-between;align-items:center;font-size:11px;font-family:"JetBrains Mono",monospace;flex-shrink:0}
.vt .vt-main{flex:1;overflow:hidden;display:flex;flex-direction:column;position:relative;min-height:0}
/* Celular real: pantalla completa, sin marco */
@media (max-width:639px){
.vt .vt-shell{padding:0;align-items:stretch}
.vt .vt-device{width:100%;height:100vh;height:100dvh;max-height:none;border:0;border-radius:0;box-shadow:none;padding-bottom:env(safe-area-inset-bottom)}
.vt .vt-statusbar{display:none}}
/* Tablet: panel amplio y centrado */
@media (min-width:640px) and (max-width:1199px){
.vt .vt-shell{padding:20px}
.vt .vt-device{width:min(100%,820px);height:min(calc(100vh - 40px),1180px);height:min(calc(100dvh - 40px),1180px);max-height:none;border-radius:28px}
.vt .vt-statusbar{display:none}}
/* Contenido adaptable según el ancho del dispositivo */
@container dev (min-width:600px){
.vt .vt-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px!important;align-items:stretch}
.vt .vt-stats{grid-template-columns:repeat(4,minmax(0,1fr))!important}
.vt .phone-scroll>*{max-width:740px;margin-left:auto;margin-right:auto;width:100%}}
@container dev (max-width:359px){
.vt .vt-stats{grid-template-columns:1fr!important}}
`;

const stVars = (k: OrderStatus) => ({ bg: `var(--st-${k}-bg)`, fg: `var(--st-${k}-fg)`, bd: `var(--st-${k}-bd)` });
const STATUS: Record<OrderStatus, { icon: string; es: string; en: string; bg: string; fg: string; bd: string }> = {
  pendiente: { icon: "⏳", es: "Pendiente", en: "Pending", ...stVars("pendiente") },
  preparacion: { icon: "👨‍🍳", es: "En preparación", en: "Preparing", ...stVars("preparacion") },
  listo: { icon: "✅", es: "Listo para recoger", en: "Ready for pickup", ...stVars("listo") },
  entregado: { icon: "📦", es: "Entregado", en: "Delivered", ...stVars("entregado") },
};

const CATEGORIES: { id: Category; label: string; en: string; icon: string; hasEntrada: boolean }[] = [
  { id: "economico", label: "Económico", en: "Budget", icon: "🍽️", hasEntrada: false },
  { id: "universitario", label: "Universitario", en: "University", icon: "🎓", hasEntrada: true },
  { id: "ejecutivo", label: "Ejecutivo", en: "Executive", icon: "💼", hasEntrada: true },
  { id: "especial", label: "Especial", en: "Special", icon: "⭐", hasEntrada: true },
  { id: "carta", label: "Platos a la carta", en: "À la carte", icon: "📋", hasEntrada: false },
];

const DEFAULT_ENTRADAS: EntradasState = [{ name: "Sopa del día", active: true }, { name: "Ensalada mixta", active: true }, { name: "Crema de verduras", active: true }];

const INITIAL_MENUS: MenusState = {
  economico: [{ dish: "Arroz con pollo", price: 7 }, { dish: "Tallarines rojos con carne", price: 7 }, { dish: "Lentejas con arroz", price: 7 }],
  universitario: [{ dish: "Lomo saltado", price: 9 }, { dish: "Pollo a la plancha con arroz", price: 9 }, { dish: "Cau cau", price: 9 }],
  ejecutivo: [{ dish: "Milanesa de pollo", price: 12 }, { dish: "Trucha al vapor con papas", price: 12 }, { dish: "Seco de res con frijoles", price: 12 }],
  especial: [{ dish: "Ceviche especial", price: 10 }, { dish: "Lomo fino al vino", price: 10 }],
  carta: [
    { dish: "Chicharrón de pollo con arroz y papas", price: 15 }, { dish: "Chicharrón de pescado con arroz y papas", price: 15 },
    { dish: "Tollo apanado con arroz y frejoles", price: 15 }, { dish: "Caldo de gallina", price: 15 },
    { dish: "1/4 de pollo a la parrilla con arroz y papas fritas", price: 15 },
    { dish: "Tallarín saltado de carne o pollo", price: 15, variants: ["Carne", "Pollo"] },
    { dish: "Tallarines verdes con filete de pollo", price: 15 }, { dish: "Pollo apanado con arroz y frejoles", price: 15 },
    { dish: "Bistec con arroz y papas fritas", price: 15 },
    { dish: "Cabrito o pato guisado con arroz y frejoles", price: 15, variants: ["Cabrito", "Pato"] },
    { dish: "Lomo saltado de carne o pollo", price: 15, variants: ["Carne", "Pollo"] },
    { dish: "Chuleta o churrasco con arroz y papas fritas", price: 15, variants: ["Chuleta", "Churrasco"] },
  ],
};

const PAST_ORDERS: PastOrder[] = [
  { id: "VT-11201", date: "05/10", email: "U21203050@utp.edu.pe", item: { category: "universitario", dish: "Cau cau", price: 9, qty: 1, entrada: "Sopa del día" } },
  { id: "VT-11185", date: "02/10", email: "U21203050@utp.edu.pe", item: { category: "economico", dish: "Arroz con pollo", price: 7, qty: 2 } },
  { id: "VT-11210", date: "04/10", email: "U21306040@utp.edu.pe", item: { category: "carta", dish: "Lomo saltado de carne o pollo", price: 15, qty: 1, variant: "Pollo" } },
  { id: "VT-11220", date: "06/10", email: "U23568914@utp.edu.pe", item: { category: "especial", dish: "Ceviche especial", price: 10, qty: 1, entrada: "Tostadas" } },
];

const DISH_IMG: Record<string, string> = {
  chicken: "https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=200&h=200&fit=crop&auto=format&q=70",
  fish: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=200&h=200&fit=crop&auto=format&q=70",
  meat: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=200&h=200&fit=crop&auto=format&q=70",
  salad: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&h=200&fit=crop&auto=format&q=70",
  soup: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=200&h=200&fit=crop&auto=format&q=70",
  pasta: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=200&h=200&fit=crop&auto=format&q=70",
  rice: "https://images.unsplash.com/photo-1516684732162-798a0062be99?w=200&h=200&fit=crop&auto=format&q=70",
};

const DISH_EN: Record<string, string> = {
  "Arroz con pollo": "Chicken with rice", "Tallarines rojos con carne": "Red spaghetti with beef", "Lentejas con arroz": "Lentils with rice",
  "Lomo saltado": "Beef stir-fry", "Pollo a la plancha con arroz": "Grilled chicken with rice", "Cau cau": "Cau cau",
  "Milanesa de pollo": "Breaded chicken", "Trucha al vapor con papas": "Steamed trout", "Seco de res con frijoles": "Beef seco",
  "Ceviche especial": "Special ceviche", "Lomo fino al vino": "Beef tenderloin in wine",
  "Chicharrón de pollo con arroz y papas": "Fried chicken bites", "Chicharrón de pescado con arroz y papas": "Fried fish bites",
  "Tollo apanado con arroz y frejoles": "Breaded dogfish", "Caldo de gallina": "Hen soup",
  "1/4 de pollo a la parrilla con arroz y papas fritas": "Quarter grilled chicken",
  "Tallarín saltado de carne o pollo": "Stir-fried noodles", "Tallarines verdes con filete de pollo": "Green spaghetti",
  "Pollo apanado con arroz y frejoles": "Breaded chicken", "Bistec con arroz y papas fritas": "Steak with rice",
  "Cabrito o pato guisado con arroz y frejoles": "Stewed goat or duck", "Lomo saltado de carne o pollo": "Lomo saltado",
  "Chuleta o churrasco con arroz y papas fritas": "Pork chop or steak",
  "Sopa del día": "Soup of the day", "Ensalada mixta": "Mixed salad", "Crema de verduras": "Vegetable cream",
  "Sin entrada": "No starter", "Carne": "Beef", "Pollo": "Chicken", "Cabrito": "Goat", "Pato": "Duck", "Chuleta": "Pork chop", "Churrasco": "Steak",
};

const dn = (name: string, lang: Lang) => (lang === "en" ? DISH_EN[name] ?? name : name);
const catName = (id: Category, lang: Lang) => { const c = CATEGORIES.find((x) => x.id === id)!; return lang === "en" ? c.en : c.label; };

const normalizePay = (p: string | undefined | null): PayMethod => {
  const lower = (p || "").toLowerCase();
  if (lower.includes("efectivo") || lower.includes("cash")) return "efectivo";
  if (lower.includes("yape")) return "yape";
  if (lower.includes("plin")) return "plin";
  return "efectivo";
};
const payLabel = (m: string | undefined | null, lang: Lang): string => {
  const norm = normalizePay(m);
  if (norm === "efectivo") return lang === "en" ? "Cash" : "Efectivo";
  if (norm === "yape") return "Yape";
  return "Plin";
};

const todayShort = (l: Lang) => new Date().toLocaleDateString(l === "es" ? "es-PE" : "en-US", { weekday: "short", day: "2-digit", month: "2-digit" });
const todayFull = (l: Lang) => new Date().toLocaleDateString(l === "es" ? "es-PE" : "en-US", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
const mapStatus = (s: AdminOrderStatus): OrderStatus => s === "Pendiente" ? "pendiente" : s === "Preparación" ? "preparacion" : s === "Listo" ? "listo" : "entregado";

const dishEmoji = (name: string) => {
  const n = name.toLowerCase();
  if (/ceviche|trucha|pescado|tollo/.test(n)) return "🐟";
  if (/sopa|caldo|crema/.test(n)) return "🍲";
  if (/ensalada/.test(n)) return "🥗";
  if (/tallar/.test(n)) return "🍝";
  if (/lentejas/.test(n)) return "🫘";
  if (/cau cau/.test(n)) return "🥘";
  if (/lomo|bistec|seco|churrasco|chuleta|cabrito|pato| res/.test(n)) return "🥩";
  if (/pollo/.test(n)) return "🍗";
  return "🍽️";
};
const dishGradientVar = (name: string) => {
  const n = name.toLowerCase();
  if (/pollo|parrilla/.test(n)) return "var(--dish-chicken)";
  if (/pescado|trucha|tollo|ceviche|calamar/.test(n)) return "var(--dish-fish)";
  if (/res|bistec|lomo|cabrito|pato|chuleta|churrasco/.test(n)) return "var(--dish-meat)";
  if (/sopa|caldo|crema/.test(n)) return "var(--dish-soup)";
  if (/ensalada/.test(n)) return "var(--dish-salad)";
  if (/tallar|lentejas|arroz/.test(n)) return "var(--dish-pasta)";
  return "var(--dish-default)";
};
const getDishImage = (dish: string): string | null => {
  const n = dish.toLowerCase();
  if (/ceviche|pescado|tollo|trucha/.test(n)) return DISH_IMG.fish;
  if (/caldo|sopa|crema/.test(n)) return DISH_IMG.soup;
  if (/ensalada/.test(n)) return DISH_IMG.salad;
  if (/tallar/.test(n)) return DISH_IMG.pasta;
  if (/pollo|parrilla/.test(n)) return DISH_IMG.chicken;
  if (/lomo|bistec|seco|churrasco|chuleta|cabrito|pato| res/.test(n)) return DISH_IMG.meat;
  if (/arroz|lentejas/.test(n)) return DISH_IMG.rice;
  return null;
};

function cleanForSpeech(el: HTMLElement | null): string {
  if (!el) return "";
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[aria-hidden="true"], [hidden], [data-no-read]').forEach((n) => n.remove());
  let text = clone.innerText || clone.textContent || "";
  text = text.replace(/[\u{1F000}-\u{1FAFF}\u{2300}-\u{23FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, "");
  text = text.replace(/[↶↻⇄→←↑↓▶⏸⏹⏱⏰›‹«»◆◇■□▪▫▸▹]/g, " ");
  text = text.replace(/[·•]/g, ", ");
  text = text.replace(/S\/\s*([\d.]+)/g, (_, num: string) => { const n = parseFloat(num); if (isNaN(n)) return num + " soles"; if (n % 1 === 0) return `${n} soles`; return `${n.toFixed(2)} soles`; });
  text = text.replace(/\b(VT|AC|PT)-(\d{3,})/g, "$1 $2");
  text = text.replace(/×/g, " por ");
  text = text.replace(/[—–]/g, ", ");
  text = text.replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
  return text;
}

interface A11y { s: Settings; t: (es: string, en: string) => string; say: (text: string) => void; update: (patch: Partial<Settings>) => void; }
const A11yContext = createContext<A11y>({ s: DEFAULT_SETTINGS, t: (es) => es, say: () => {}, update: () => {} });
const useA11y = () => useContext(A11yContext);

function speak(text: string, lang: Lang, rate: number = 1) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang === "es" ? "es-PE" : "en-US"; u.rate = rate;
  window.speechSynthesis.speak(u);
}
function vibrate(p: number[]) { if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(p); }

const svgProps = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true, focusable: "false" } as const;
const HomeIcon = () => (<svg {...svgProps}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>);
const OrdersIcon = () => (<svg {...svgProps}><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="1" /><line x1="9" y1="12" x2="15" y2="12" /><line x1="9" y1="16" x2="12" y2="16" /></svg>);
const SettingsIcon = () => (<svg {...svgProps}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>);
const BackIcon = () => (<svg {...svgProps}><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>);
const CartIcon = () => (<svg {...svgProps}><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>);
const MicIcon = ({ size = 26 }: { size?: number }) => (<svg {...svgProps} width={size} height={size} viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" /></svg>);
const QrIcon = () => (<svg {...svgProps} width={56} height={56} strokeWidth={1.5}><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="5" y="5" width="3" height="3" fill="currentColor" /><rect x="16" y="5" width="3" height="3" fill="currentColor" /><rect x="5" y="16" width="3" height="3" fill="currentColor" /><line x1="14" y1="14" x2="14" y2="14" strokeLinecap="round" strokeWidth="3" /><line x1="17" y1="14" x2="17" y2="14" strokeLinecap="round" strokeWidth="3" /><line x1="20" y1="14" x2="20" y2="14" strokeLinecap="round" strokeWidth="3" /><line x1="14" y1="17" x2="14" y2="17" strokeLinecap="round" strokeWidth="3" /><line x1="17" y1="17" x2="17" y2="17" strokeLinecap="round" strokeWidth="3" /><line x1="20" y1="17" x2="20" y2="17" strokeLinecap="round" strokeWidth="3" /><line x1="14" y1="20" x2="14" y2="20" strokeLinecap="round" strokeWidth="3" /><line x1="20" y1="20" x2="20" y2="20" strokeLinecap="round" strokeWidth="3" /></svg>);

function PhoneFrame({ children, scale }: { children: React.ReactNode; scale: number }) {
  // Tamaño de la vista previa de escritorio (marco de teléfono). En celular y tablet reales
  // el CSS responsive lo reemplaza por pantalla completa / panel de tablet.
  const width = scale === 1 ? 375 : scale === 1.25 ? 410 : 450;
  const height = scale === 1 ? 780 : scale === 1.25 ? 850 : 910;
  return (
    <div className="vt-shell">
      <div className="vt-device" style={{ "--dw": `${width}px`, "--dh": `${height}px` } as React.CSSProperties}>
        <div aria-hidden="true" className="vt-statusbar">
          <span>9:41</span><div style={{ width: 80, height: 14, background: C.text2, borderRadius: 8 }} /><span>●●●</span>
        </div>
        <main className="vt-main">{children}</main>
      </div>
    </div>
  );
}

const iconBtn: React.CSSProperties = { width: TAP, height: TAP, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: `1.5px solid ${C.line2}`, borderRadius: 12, cursor: "pointer", color: C.text2 };

function BottomNav({ active, onNavigate }: { active: string; onNavigate: (s: Screen) => void }) {
  const { t } = useA11y();
  const items = [
    { key: "home", label: t("Inicio", "Home"), icon: <HomeIcon />, screen: "user-home" as Screen },
    { key: "orders", label: t("Pedidos", "Orders"), icon: <OrdersIcon />, screen: "user-tracking" as Screen },
    { key: "settings", label: t("Ajustes", "Settings"), icon: <SettingsIcon />, screen: "user-profile" as Screen },
  ];
  return (
    <nav aria-label={t("Navegación principal", "Main navigation")} style={{ borderTop: `1.5px solid ${C.line}`, display: "flex", background: C.bg, flexShrink: 0 }}>
      {items.map((item) => {
        const isActive = active === item.key || (item.key === "settings" && active === "profile");
        return (
          <button key={item.key} onClick={() => onNavigate(item.screen)} aria-current={isActive ? "page" : undefined} aria-label={item.label}
            style={{ flex: 1, minHeight: 68, padding: "10px 4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, background: "none", border: "none", boxShadow: isActive ? `inset 0 4px 0 0 ${C.accent}` : "none", cursor: "pointer", color: isActive ? C.accent : C.muted, fontSize: fs(15), fontWeight: isActive ? 800 : 600 }}>
            {item.icon}<span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function TopBar({ title, onBack, rightAction, speakText }: { title: string; onBack?: () => void; rightAction?: React.ReactNode; speakText?: string }) {
  const { s, t, say } = useA11y();
  return (
    <header style={{ padding: "10px 12px", minHeight: 64, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", borderBottom: `1.5px solid ${C.line}`, flexShrink: 0, background: C.bg }}>
      {onBack && (<button onClick={onBack} aria-label={t("Volver", "Back")} style={{ ...iconBtn, border: "none" }}><BackIcon /></button>)}
      <h1 tabIndex={-1} style={{ fontWeight: 800, fontSize: fs(19), flex: 1, minWidth: 0, margin: 0, lineHeight: 1.25, wordBreak: "break-word" }}>{title}</h1>
      {s.readAloud && speakText && (<button onClick={() => say(speakText)} aria-label={t("Leer en voz alta", "Read aloud")} style={{ ...iconBtn, fontSize: fs(20) }}>🔊</button>)}
      {rightAction}
    </header>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", fullWidth = true, hint, ariaLabel }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "outline" | "ghost" | "danger"; fullWidth?: boolean; hint?: string; ariaLabel?: string; }) {
  const hintId = useId();
  const base: React.CSSProperties = { width: fullWidth ? "100%" : undefined, minHeight: TAP, padding: "14px 20px", borderRadius: 12, fontSize: fs(16), fontWeight: 800, cursor: disabled ? "not-allowed" : "pointer", borderWidth: 2, borderStyle: "solid", fontFamily: "Nunito, sans-serif", lineHeight: 1.3, wordBreak: "break-word", whiteSpace: "normal", textAlign: "center", transition: "background 0.15s ease" };
  const look: React.CSSProperties = disabled ? { background: C.disBg, color: C.disFg, borderColor: C.line2, borderStyle: "dashed" }
    : variant === "primary" ? { background: C.accent, color: C.accentFg, borderColor: C.accent }
    : variant === "danger" ? { background: C.danger, color: "#ffffff", borderColor: C.danger }
    : variant === "outline" ? { background: C.bg, color: C.text2, borderColor: C.line2 }
    : { background: "none", color: C.text2, borderColor: "transparent" };
  return (
    <div style={{ width: fullWidth ? "100%" : undefined, minWidth: 0 }}>
      <button onClick={disabled ? undefined : onClick} aria-disabled={disabled || undefined} aria-describedby={disabled && hint ? hintId : undefined} aria-label={ariaLabel} style={{ ...base, ...look }}>{children}</button>
      {disabled && hint && (<p id={hintId} role="note" style={{ fontSize: fs(15), color: C.muted, marginTop: 6, textAlign: "center", lineHeight: 1.4 }}>⚠ {hint}</p>)}
    </div>
  );
}

function Input({ label, type = "text", placeholder, value, onChange, autoComplete, min, error }: { label: string; type?: string; placeholder?: string; value?: string; onChange?: (v: string) => void; autoComplete?: string; min?: string; error?: string; }) {
  const id = useId(); const errId = useId(); const { t } = useA11y();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label htmlFor={id} style={{ fontSize: fs(15), fontWeight: 700, color: C.text2 }}>{label}</label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input id={id} type={isPassword && show ? "text" : type} placeholder={placeholder} autoComplete={autoComplete} value={value} onChange={(e) => onChange?.(e.target.value)} min={min} aria-invalid={!!error} aria-describedby={error ? errId : undefined}
          style={{ flex: "1 1 140px", minWidth: 0, minHeight: 52, padding: "12px 14px", border: `2px solid ${error ? C.danger : C.line2}`, borderRadius: 10, fontSize: fs(16), background: C.bg2 }} />
        {isPassword && (<button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} style={{ minHeight: 52, padding: "0 16px", border: `2px solid ${C.line2}`, borderRadius: 10, background: C.bg, color: C.text2, fontSize: fs(15), fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>{show ? t("Ocultar", "Hide") : t("Mostrar", "Show")}</button>)}
      </div>
      {error && <p id={errId} role="alert" style={{ fontSize: fs(15), color: C.danger, fontWeight: 700 }}>⚠ {error}</p>}
    </div>
  );
}

function Badge({ children, color = "gray" }: { children: React.ReactNode; color?: "gray" | "accent" | "success" | "danger" | "info" | "dark" | "light" }) {
  const styles: Record<string, React.CSSProperties> = {
    gray: { background: C.bg3, color: C.text2, border: `1px solid ${C.line2}` }, dark: { background: C.ink, color: C.onInk, border: `1px solid ${C.ink}` }, light: { background: C.bg, color: C.text2, border: `1px solid ${C.line2}` },
    accent: { background: C.accentSoft, color: C.accentSoftFg, border: `1px solid ${C.accent}` }, success: { background: C.successSoft, color: C.successSoftFg, border: `1px solid ${C.success}` },
    danger: { background: C.dangerSoft, color: C.dangerSoftFg, border: `1px solid ${C.danger}` }, info: { background: C.infoSoft, color: C.infoSoftFg, border: `1px solid ${C.info}` },
  };
  return <span style={{ ...styles[color], padding: "2px 8px", borderRadius: 6, fontSize: fs(15), fontWeight: 700, fontFamily: "JetBrains Mono, monospace", whiteSpace: "nowrap" }}>{children}</span>;
}

function StatusBadge({ status, lang }: { status: OrderStatus; lang?: Lang }) {
  const { s } = useA11y(); const st = STATUS[status];
  return (<span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 999, background: st.bg, color: st.fg, border: `2px solid ${st.bd}`, fontSize: fs(15), fontWeight: 800, whiteSpace: "nowrap" }}><span aria-hidden="true">{st.icon}</span>{st[lang ?? s.lang]}</span>);
}

function Progress({ step, total }: { step: number; total: number }) {
  const { t } = useA11y();
  const label = t(`Paso ${step} de ${total}`, `Step ${step} of ${total}`);
  return (
    <div style={{ padding: "12px 16px 0", flexShrink: 0 }}>
      <p style={{ fontSize: fs(15), fontWeight: 800, color: C.text2, marginBottom: 6 }}>{label}</p>
      <div role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} style={{ display: "flex", gap: 4 }}>
        {Array.from({ length: total }, (_, i) => (<div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i < step ? C.accent : C.line }} />))}
      </div>
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const { t } = useA11y();
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 72, padding: "14px 16px", border: `2px solid ${checked ? C.accent : C.line2}`, borderRadius: 12, background: checked ? C.accentSoft : C.bg, cursor: "pointer", textAlign: "left", flexWrap: "wrap" }}>
      <span style={{ flex: "1 1 160px", minWidth: 0 }}>
        <span style={{ display: "block", fontSize: fs(16), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{label}</span>
        {desc && <span style={{ display: "block", fontSize: fs(15), color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{desc}</span>}
      </span>
      <span aria-hidden="true" style={{ padding: "6px 14px", borderRadius: 999, border: `2px solid ${checked ? C.success : C.line2}`, background: checked ? C.success : C.bg, color: checked ? "#ffffff" : C.text2, fontSize: fs(15), fontWeight: 800, flexShrink: 0 }}>
        {checked ? `✓ ${t("Sí", "On")}` : `✕ ${t("No", "Off")}`}
      </span>
    </button>
  );
}

function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {options.map((o) => { const on = o.value === value; return (
        <button key={String(o.value)} role="radio" aria-checked={on} onClick={() => onChange(o.value)}
          style={{ flex: "1 1 90px", minHeight: 52, padding: "10px 6px", border: `2px solid ${on ? C.accent : C.line2}`, borderRadius: 12, background: on ? C.accent : C.bg, color: on ? C.accentFg : C.text2, fontSize: fs(15), fontWeight: 800, cursor: "pointer", lineHeight: 1.3 }}>
          {on ? "✓ " : ""}{o.label}
        </button>
      );})}
    </div>
  );
}

function DishPhoto({ dish, size = 56, decorative = false }: { dish: string; size?: number; decorative?: boolean }) {
  const { s, t } = useA11y();
  const [imgFailed, setImgFailed] = useState(false);
  const imgUrl = getDishImage(dish);
  return (
    <div role={decorative ? undefined : "img"} aria-label={decorative ? undefined : t(`Foto de ${dish}`, `Photo of ${dn(dish, s.lang)}`)} aria-hidden={decorative || undefined}
      style={{ width: size, height: size, flexShrink: 0, borderRadius: 12, border: `2px solid ${C.line2}`, background: dishGradientVar(dish), display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.5, overflow: "hidden", boxShadow: "inset 0 -6px 10px -6px rgba(0,0,0,0.2)" }}>
      {imgUrl && !imgFailed
        ? <img src={imgUrl} alt="" loading="lazy" onError={() => setImgFailed(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : <span aria-hidden="true">{dishEmoji(dish)}</span>}
    </div>
  );
}

function Choice({ name, value, label, desc, icon, checked, onChange }: { name: string; value: string; label: string; desc?: string; icon?: string; checked: boolean; onChange: () => void }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 64, padding: "14px 16px", border: `2px solid ${checked ? C.accent : C.line2}`, borderRadius: 12, cursor: "pointer", background: checked ? C.accentSoft : C.bg, flexWrap: "wrap" }}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} style={{ accentColor: C.accent, width: 26, height: 26, flexShrink: 0 }} />
      {icon && <span aria-hidden="true" style={{ fontSize: fs(22), flexShrink: 0 }}>{icon}</span>}
      <span style={{ flex: "1 1 120px", minWidth: 0 }}>
        <span style={{ display: "block", fontSize: fs(16), fontWeight: checked ? 800 : 600, color: C.ink, lineHeight: 1.3 }}>{label}</span>
        {desc && <span style={{ display: "block", fontSize: fs(15), color: C.muted, lineHeight: 1.4 }}>{desc}</span>}
      </span>
    </label>
  );
}

const fieldsetReset: React.CSSProperties = { border: "none", padding: 0, margin: 0, minWidth: 0 };
const legendStyle: React.CSSProperties = { fontSize: fs(16), fontWeight: 800, color: C.text2, marginBottom: 10, padding: 0 };

function TtsBar() {
  const { s, t, say, update } = useA11y();
  const [playing, setPlaying] = useState(false); const [paused, setPaused] = useState(false);
  const speeds = [0.75, 1, 1.25, 1.5, 1.75];
  const readScreen = () => { const main = document.querySelector(".vt main") as HTMLElement | null; const text = cleanForSpeech(main); if (text) say(text); setPlaying(true); setPaused(false); };
  const pause = () => { if ("speechSynthesis" in window) { window.speechSynthesis.pause(); setPaused(true); } };
  const resume = () => { if ("speechSynthesis" in window) { window.speechSynthesis.resume(); setPaused(false); } };
  const stop = () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); setPlaying(false); setPaused(false); };
  const cycleSpeed = () => { const i = speeds.indexOf(s.speechRate); const next = speeds[(i + 1) % speeds.length]; update({ speechRate: next }); if (playing && !paused) { stop(); setTimeout(readScreen, 100); } };
  const btn = (ariaLabel: string, content: string, onClick: () => void, extra?: React.CSSProperties): React.ReactNode => (
    <button onClick={onClick} aria-label={ariaLabel} style={{ minWidth: 48, minHeight: 48, padding: "0 12px", border: "none", background: "transparent", borderRadius: 999, cursor: "pointer", fontSize: fs(16), fontWeight: 800, color: C.accentFg, display: "flex", alignItems: "center", justifyContent: "center", ...extra }}>{content}</button>
  );
  return (
    <div data-no-read role="toolbar" aria-label={t("Controles de lectura", "Read-aloud controls")}
      style={{ position: "absolute", bottom: 154, right: 12, display: "flex", gap: 2, background: C.accent, border: `2px solid ${C.accent}`, borderRadius: 999, padding: 6, boxShadow: "0 6px 16px rgba(0,0,0,0.25)", zIndex: 60, flexWrap: "wrap", maxWidth: "calc(100% - 24px)" }}>
      {!playing ? btn(t("Leer pantalla", "Read screen"), "▶", readScreen) : paused ? btn(t("Reanudar", "Resume"), "▶", resume) : btn(t("Pausar", "Pause"), "⏸", pause)}
      {btn(t("Detener", "Stop"), "⏹", stop, { opacity: playing ? 1 : 0.5 })}
      {btn(t(`Velocidad ${s.speechRate}×`, `Speed ${s.speechRate}×`), `${s.speechRate}×`, cycleSpeed)}
    </div>
  );
}

// ── Términos actualizados ──
const getTerms = (t: (es: string, en: string) => string) => [
  t(`Recoge tu pedido en máximo ${TOLERANCE_MIN} minutos.`, `Pick up your order within ${TOLERANCE_MIN} minutes.`),
  t("Te avisamos por vibración, sonido y pantalla cuando esté listo.", "We notify you by vibration, sound and screen when ready."),
  t(`Si te demoras, puedes pedir ${EXTRA_MIN} minutos más.`, `If you're late, you can ask for ${EXTRA_MIN} more minutes.`),
  t("Puedes cancelar antes de pagar sin ningún costo. Una vez confirmado el pago, no se puede cancelar ni hay devoluciones.", "You can cancel before paying at no cost. Once payment is confirmed, it cannot be cancelled and there are no refunds."),
];

function TermsModal({ onClose }: { onClose: () => void }) {
  const { t } = useA11y();
  const terms = getTerms(t);
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 100 }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t("Términos y condiciones", "Terms and conditions")}
        style={{ background: C.bg, borderRadius: 16, padding: 22, width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 16, border: `2px solid ${C.accent}`, maxHeight: "90vh", overflow: "auto" }}
        onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: fs(18), fontWeight: 800, color: C.ink, margin: 0 }}>{t("Términos y condiciones", "Terms and conditions")}</h2>
          <button onClick={onClose} aria-label={t("Cerrar", "Close")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: fs(20), color: C.muted, minWidth: 48, minHeight: 48 }}>✕</button>
        </div>
        <ul style={{ listStyle: "none", margin: 0, padding: 16, border: `2px solid ${C.info}`, borderRadius: 12, background: C.infoSoft, display: "flex", flexDirection: "column", gap: 12 }}>
          {terms.map((txt, i) => (<li key={i} style={{ fontSize: fs(15), color: C.infoSoftFg, lineHeight: 1.55, paddingLeft: 12, borderLeft: `3px solid ${C.info}` }}>{txt}</li>))}
        </ul>
        <Btn onClick={onClose}>{t("Entendido", "Got it")}</Btn>
      </div>
    </div>
  );
}

function TermsAcceptModal({ onAccept, onClose }: { onAccept: () => void; onClose: () => void }) {
  const { t } = useA11y();
  const [checked, setChecked] = useState(false);
  const terms = getTerms(t);
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 100 }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="terms-accept-title"
        style={{ background: C.bg, borderRadius: 16, padding: 22, width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 16, border: `2px solid ${C.accent}`, boxShadow: "0 20px 50px rgba(0,0,0,0.3)", maxHeight: "90vh", overflow: "auto" }}
        onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 id="terms-accept-title" style={{ fontSize: fs(18), fontWeight: 800, color: C.ink, margin: 0 }}>{t("Antes de continuar", "Before continuing")}</h2>
          <button onClick={onClose} aria-label={t("Cerrar", "Close")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: fs(20), color: C.muted, minWidth: 48, minHeight: 48 }}>✕</button>
        </div>
        <ul style={{ listStyle: "none", margin: 0, padding: 16, border: `2px solid ${C.info}`, borderRadius: 12, background: C.infoSoft, display: "flex", flexDirection: "column", gap: 12 }}>
          {terms.map((txt, i) => (<li key={i} style={{ fontSize: fs(15), color: C.infoSoftFg, lineHeight: 1.55, paddingLeft: 12, borderLeft: `3px solid ${C.info}` }}>{txt}</li>))}
        </ul>
        <label style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 64, padding: "14px 16px", border: `2px solid ${checked ? C.success : C.line2}`, borderRadius: 12, cursor: "pointer", background: checked ? C.successSoft : C.bg, flexWrap: "wrap" }}>
          <input type="checkbox" checked={checked} onChange={() => setChecked((v) => !v)} style={{ accentColor: C.success, width: 28, height: 28, flexShrink: 0 }} />
          <span style={{ fontSize: fs(16), fontWeight: 800, color: C.ink }}>{t("Acepto los términos", "I accept the terms")}</span>
        </label>
        <Btn onClick={onAccept} disabled={!checked} hint={t("Marca la casilla para continuar.", "Tick the box to continue.")}>{t("Aceptar y continuar", "Accept and continue")}</Btn>
      </div>
    </div>
  );
}

function OrderSuccessModal({ order, onClose, onViewOrders }: { order: AdminOrder; onClose: () => void; onViewOrders: () => void }) {
  const { t } = useA11y();
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 100 }}>
      <div role="dialog" aria-modal="true" aria-labelledby="order-success-title"
        style={{ background: C.bg, borderRadius: 20, padding: 22, width: "100%", maxWidth: 340, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, border: `2px solid ${C.success}`, boxShadow: "0 20px 50px rgba(0,0,0,0.3)" }}>
        <div aria-hidden="true" style={{ width: 68, height: 68, borderRadius: "50%", background: C.successSoft, border: `3px solid ${C.success}`, color: C.success, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 800 }}>✓</div>
        <h2 id="order-success-title" style={{ fontSize: fs(19), fontWeight: 800, color: C.ink, textAlign: "center", margin: 0 }}>{t("¡Pedido confirmado!", "Order confirmed!")}</h2>
        <div style={{ width: "100%", border: `1.5px solid ${C.line}`, borderRadius: 12, padding: 14, background: C.bg2, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><span style={{ fontSize: fs(15), color: C.muted }}>{t("Número", "Number")}</span><span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>{order.id}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><span style={{ fontSize: fs(15), color: C.muted }}>{t("Total", "Total")}</span><span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>S/ {order.total.toFixed(2)}</span></div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", alignItems: "center" }}><span style={{ fontSize: fs(15), color: C.muted }}>{t("Estado", "Status")}</span><StatusBadge status="pendiente" /></div>
        </div>
        <p style={{ fontSize: fs(14), color: C.muted, textAlign: "center", lineHeight: 1.5 }}>{t("Puedes seguir explorando mientras lo preparamos.", "You can keep browsing while we prepare it.")}</p>
        <Btn onClick={onViewOrders}>{t("Ver en Pedidos", "View in Orders")}</Btn>
        <Btn variant="outline" onClick={onClose}>{t("Seguir comprando", "Keep shopping")}</Btn>
      </div>
    </div>
  );
}

function UserLoginScreen({ onLogin, onAdminSwitch }: { onLogin: (email: string, password: string) => boolean; onAdminSwitch: () => void; }) {
  const { t } = useA11y();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState("");
  const handleSubmit = () => { const ok = onLogin(email, password); if (!ok) setError(t("Credenciales inválidas. Verifica tu correo y contraseña.", "Invalid credentials.")); else setError(""); };
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }} className="phone-scroll">
      <div style={{ background: "var(--brand-grad)", padding: "36px 24px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div aria-hidden="true" style={{ width: 72, height: 72, border: `2px solid #ffffff`, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, background: "rgba(255,255,255,0.15)" }}>🍽️</div>
        <span style={{ color: "#ffffff", fontSize: fs(26), fontWeight: 800, letterSpacing: -0.5 }}>Vitute</span>
        <span style={{ color: "#ffffff", opacity: 0.9, fontSize: fs(15) }}>{t("Comedor Universitario · UTP", "University Canteen · UTP")}</span>
      </div>
      <div style={{ flex: 1, padding: "28px 22px 28px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div>
          <h2 style={{ fontSize: fs(20), fontWeight: 800, color: C.ink, marginBottom: 6 }}>{t("Iniciar sesión", "Log in")}</h2>
          <p style={{ fontSize: fs(15), color: C.muted }}>{t("Ingresa con tu correo institucional UTP.", "Sign in with your UTP email.")}</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Input label={t("Correo institucional", "Institutional email")} type="email" value={email} onChange={(v) => { setEmail(v); setError(""); }} placeholder="usuario@utp.edu.pe" autoComplete="email" />
          <Input label={t("Contraseña", "Password")} type="password" value={password} onChange={(v) => { setPassword(v); setError(""); }} placeholder="••••••••" autoComplete="current-password" />
        </div>
        {error && <p role="alert" style={{ fontSize: fs(15), color: C.danger, fontWeight: 700, padding: "12px 14px", background: C.dangerSoft, border: `2px solid ${C.danger}`, borderRadius: 10 }}>⚠ {error}</p>}
        <Btn onClick={handleSubmit}>{t("Iniciar sesión", "Log in")}</Btn>
        <Btn variant="outline" onClick={() => onLogin(USERS[0].email, USERS[0].password)}>👆 {t("Entrar con huella o rostro", "Sign in with fingerprint or face")}</Btn>
        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 12, textAlign: "center" }}>
          <button onClick={onAdminSwitch} style={{ minHeight: TAP, padding: "0 12px", fontSize: fs(15), color: C.text2, background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}>{t("Acceso administrador", "Admin access")} →</button>
        </div>
      </div>
    </div>
  );
}

type VoiceResult = { cat: Category; item: MenuItem; score: number };

const normalizeVoiceText = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[¿?¡!.,;:]/g, " ")
  .replace(/\b(donde encuentro|estoy buscando|me gustaria|por favor|quiero|deseo|buscar|busco|quisiera|quisiese|podria|puedes|pedir|un plato de|el plato|plato)\b/g, " ")
  .replace(/\b(un|una|el|la|los|las)\b/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const voiceTokens = (value: string) => normalizeVoiceText(value).split(" ").filter(Boolean).map((word) => {
  if (word.endsWith("ines")) return word.slice(0, -2);
  if (word.length > 5 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith("s")) return word.slice(0, -1);
  return word;
});

function findVoiceResults(query: string, menus: MenusState): VoiceResult[] {
  const normalizedQuery = normalizeVoiceText(query);
  const queryWords = voiceTokens(query);
  if (!normalizedQuery || queryWords.length === 0) return [];

  return (Object.keys(menus) as Category[])
    .flatMap((cat) => menus[cat].filter((item) => !item.disabled).map((item) => {
      const normalizedDish = normalizeVoiceText(item.dish);
      const dishWords = voiceTokens(item.dish);
      const matches = queryWords.filter((word) => dishWords.includes(word)).length;
      const coverage = matches / queryWords.length;
      const union = new Set([...queryWords, ...dishWords]).size;
      const similarity = union ? matches / union : 0;
      const score = normalizedDish === normalizedQuery ? 1
        : normalizedDish.includes(normalizedQuery) || normalizedQuery.includes(normalizedDish) ? 0.92
        : coverage * 0.75 + similarity * 0.25;
      return { cat, item, score };
    }))
    .filter((result) => result.score >= 0.56)
    .sort((a, b) => b.score - a.score);
}

function VoiceAssistant({
  menus,
  onSelectDish,
  openTrigger,
  onStartListening,
}: {
  menus: MenusState;
  onSelectDish: (cat: Category, dish: string, price: number) => void;
  openTrigger: number;
  onStartListening?: () => void;
}) {
  const { s, t } = useA11y();
  const [open, setOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [typedQuery, setTypedQuery] = useState("");
  const [response, setResponse] = useState("");
  const [results, setResults] = useState<VoiceResult[]>([]);
  const [error, setError] = useState("");
  const recognitionRef = useRef<any>(null);
  const triedFallbackRef = useRef(false);
  const SpeechRecognition = typeof window !== "undefined"
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : undefined;
  const supported = !!SpeechRecognition;

  const processQuery = (query: string) => {
    const cleanQuery = query.trim();
    setTranscript(cleanQuery);
    setTypedQuery(cleanQuery);
    setError("");
    const matches = findVoiceResults(cleanQuery, menus);
    if (matches.length === 0) {
      setResults([]);
      setResponse(t("No encontré ese plato en los menús disponibles. ¿Quieres intentar con otro nombre?", "I couldn't find that dish in the available menus. Would you like to try another name?"));
      return;
    }

    const top = matches[0];
    const isClear = matches.length === 1 || top.score === 1 || top.score - matches[1].score >= 0.18;
    if (isClear) {
      setResults([top]);
      setResponse(t(
        `¡Encontré lo que buscas! ${top.item.dish} está disponible en el menú ${catName(top.cat, "es")}.`,
        `I found it! ${dn(top.item.dish, "en")} is available in the ${catName(top.cat, "en")} menu.`,
      ));
    } else {
      const closeMatches = matches.filter((match) => top.score - match.score <= 0.15).slice(0, 5);
      setResults(closeMatches);
      setResponse(t("Encontré varias opciones similares. Elige el plato que deseas ver.", "I found several similar options. Choose the dish you want to view."));
    }
  };

  const lastTriggerRef = useRef(openTrigger);

  useEffect(() => {
    if (openTrigger > 0 && openTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = openTrigger;
      startListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTrigger]);

  useEffect(() => {
    if (!supported) return;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "es-PE";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError("");
    };
    recognition.onresult = (event: any) => {
      let text = "";
      let hasFinalResult = false;
      for (let i = 0; i < event.results.length; i += 1) {
        text += `${event.results[i][0].transcript} `;
        if (event.results[i].isFinal) hasFinalResult = true;
      }
      const cleanText = text.trim();
      setTranscript(cleanText);
      if (hasFinalResult) processQuery(cleanText);
    };
    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === "aborted") return;
      if (event.error === "language-not-supported" && !triedFallbackRef.current) {
        triedFallbackRef.current = true;
        recognition.lang = "es-ES";
        try { recognition.start(); } catch { /* The browser may still be finishing the previous session. */ }
        return;
      }
      const messages: Record<string, string> = {
        "not-allowed": t("No se concedió permiso para usar el micrófono. Puedes escribir el nombre del plato.", "Microphone permission was not granted. You can type the dish name."),
        "service-not-allowed": t("El reconocimiento de voz está bloqueado en este navegador. Usa la búsqueda escrita.", "Voice recognition is blocked in this browser. Use text search."),
        "audio-capture": t("No se encontró un micrófono disponible. Puedes escribir el nombre del plato.", "No available microphone was found. You can type the dish name."),
        "no-speech": t("No pude oírte. Intenta hablar de nuevo o escribe el nombre del plato.", "I couldn't hear you. Try speaking again or type the dish name."),
        "network": t("El servicio de voz no está disponible en este momento. Usa la búsqueda escrita.", "The voice service is currently unavailable. Use text search."),
      };
      setError(messages[event.error] || t("No se pudo iniciar el reconocimiento de voz. Intenta nuevamente.", "Voice recognition could not start. Please try again."));
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    return () => {
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
    };
  }, [SpeechRecognition, supported, menus, s.lang]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeAssistant(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  
const startListening = async () => {
  setOpen(true);
  setTranscript("");
  setTypedQuery("");
  setResponse("");
  setResults([]);
  setError("");

  if (!recognitionRef.current) {
    setError(
      "El reconocimiento de voz no está disponible en este navegador."
    );
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    setError(
      "El navegador o entorno no permite solicitar acceso al micrófono. Prueba en Chrome con una conexión HTTPS."
    );
    return;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  triedFallbackRef.current = false;

  try {
    // 1. Solicitar acceso real al micrófono
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });

    // 2. Liberar el flujo de prueba
    stream.getTracks().forEach((track) => track.stop());

    // 3. Configurar el reconocimiento
    if (!recognitionRef.current) return;

    recognitionRef.current.lang = "es-PE";

    // 4. Iniciar el reconocimiento de voz
    recognitionRef.current.start();

  } catch (err: any) {
    setIsListening(false);

    console.error("Error de acceso al micrófono:", err);

    if (
      err.name === "NotAllowedError" ||
      err.name === "SecurityError"
    ) {
      setError(
        "El navegador o el entorno de Figma está bloqueando el acceso al micrófono. Comprueba los permisos del sitio."
      );
    } else if (err.name === "NotFoundError") {
      setError(
        "No se encontró ningún micrófono conectado a tu computadora."
      );
    } else if (err.name === "NotReadableError") {
      setError(
        "El micrófono está siendo utilizado por otra aplicación o no está disponible."
      );
    } else {
      setError(
        "No se pudo acceder al micrófono. Intenta nuevamente."
      );
    }
  }
};

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const closeAssistant = () => {
    recognitionRef.current?.abort();
    setIsListening(false);
    setOpen(false);
  };

  const selectResult = (result: VoiceResult) => {
    closeAssistant();
    onSelectDish(result.cat, result.item.dish, result.item.price);
  };

  const restartListening = () => {
    stopListening();
    window.setTimeout(startListening, 120);
  };

  return (
    <>
      

      {open && (
        <div onClick={closeAssistant} style={{ position: "absolute", inset: 0, zIndex: 120, background: "rgba(15,23,42,0.72)", display: "flex", alignItems: "flex-end", padding: 12 }}>
          <section role="dialog" aria-modal="true" aria-labelledby="voice-title" onClick={(event) => event.stopPropagation()}
            style={{ width: "100%", maxHeight: "92%", overflow: "auto", background: C.bg, color: C.ink, border: `2px solid ${C.accent}`, borderRadius: 20, padding: 18, boxShadow: "0 18px 50px rgba(0,0,0,0.35)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div aria-hidden="true" style={{ width: 48, height: 48, borderRadius: 14, background: "var(--brand-grad)", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: fs(20), fontWeight: 800, flexShrink: 0 }}>V</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 id="voice-title" style={{ margin: 0, fontSize: fs(19), fontWeight: 800 }}>{t("Asistente Vitute", "Vitute Assistant")}</h2>
                <p style={{ margin: "2px 0 0", color: C.muted, fontSize: fs(14) }}>{t("Busca un plato con tu voz o teclado", "Find a dish by voice or keyboard")}</p>
              </div>
              <button onClick={closeAssistant} aria-label={t("Cerrar asistente de voz", "Close voice assistant")}
                style={{ ...iconBtn, borderRadius: "50%", fontSize: fs(18) }}>✕</button>
            </div>

            <div aria-live="polite" aria-atomic="true">
              <div style={{ background: isListening ? C.accentSoft : C.bg2, border: `2px solid ${isListening ? C.accent : C.line}`, borderRadius: 14, padding: 16, textAlign: "center" }}>
                <div aria-hidden="true" style={{ height: 42, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                  {[18, 32, 24, 38, 20].map((height, index) => (
                    <span key={index} className={isListening ? "vt-voice-wave" : undefined} style={{ width: 5, height: isListening ? height : 5, borderRadius: 999, background: C.accent, animationDelay: `${index * 0.12}s` }} />
                  ))}
                </div>
                <p style={{ margin: "8px 0 0", fontSize: fs(17), fontWeight: 800 }}>
                  {isListening ? t("Te escucho, ¿qué plato deseas buscar?", "I'm listening. Which dish would you like to find?")
                    : t("Dime qué plato deseas buscar", "Tell me which dish you would like to find")}
                </p>
                {transcript && <p style={{ margin: "10px 0 0", color: C.text2, fontSize: fs(16) }}><strong>{t("Escuché:", "I heard:")}</strong> “{transcript}”</p>}
              </div>

              {(response || error) && (
                <div role={error ? "alert" : "status"} style={{ marginTop: 12, padding: 14, borderRadius: 12, background: error ? C.dangerSoft : C.infoSoft, color: error ? C.dangerSoftFg : C.infoSoftFg, border: `2px solid ${error ? C.danger : C.info}`, fontSize: fs(15), fontWeight: 700, lineHeight: 1.45 }}>
                  {error || response}
                </div>
              )}
            </div>

            {results.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
                {results.map((result) => (
                  <button key={`${result.cat}-${result.item.dish}`} onClick={() => selectResult(result)}
                    aria-label={t(`Ver ${result.item.dish}, menú ${catName(result.cat, "es")}, ${result.item.price.toFixed(2)} soles`, `View ${dn(result.item.dish, "en")}, ${catName(result.cat, "en")} menu, ${result.item.price.toFixed(2)} soles`)}
                    style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 72, padding: 12, borderRadius: 12, background: C.bg, border: `2px solid ${results.length === 1 ? C.accent : C.line2}`, color: C.ink, cursor: "pointer", textAlign: "left", flexWrap: "wrap" }}>
                    <DishPhoto dish={result.item.dish} size={48} decorative />
                    <span style={{ flex: "1 1 130px", minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: fs(15), lineHeight: 1.3 }}>{dn(result.item.dish, s.lang)}</strong>
                      <span style={{ display: "block", marginTop: 3, color: C.muted, fontSize: fs(14) }}>{catName(result.cat, s.lang)} · S/ {result.item.price.toFixed(2)}</span>
                    </span>
                    <span style={{ color: C.accent, fontWeight: 800, fontSize: fs(14) }}>{t("Ver plato", "View dish")}</span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={(event) => { event.preventDefault(); processQuery(typedQuery); }} style={{ marginTop: 14 }}>
              <label htmlFor="voice-text-search" style={{ display: "block", marginBottom: 7, color: C.text2, fontSize: fs(14), fontWeight: 700 }}>
                {supported ? t("También puedes escribir", "You can also type") : t("La voz no está disponible. Escribe el plato", "Voice isn't available. Type the dish")}
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input id="voice-text-search" value={typedQuery} onChange={(event) => setTypedQuery(event.target.value)} placeholder={t("Ej. lomo saltado", "E.g. lomo saltado")}
                  style={{ flex: "1 1 170px", minWidth: 0, minHeight: 48, padding: "10px 12px", border: `2px solid ${C.line2}`, borderRadius: 10, background: C.bg2, fontSize: fs(15) }} />
                <button type="submit" disabled={!typedQuery.trim()} style={{ minHeight: 48, padding: "0 16px", borderRadius: 10, border: `2px solid ${C.accent}`, background: typedQuery.trim() ? C.accent : C.disBg, color: typedQuery.trim() ? C.accentFg : C.disFg, fontWeight: 800, cursor: typedQuery.trim() ? "pointer" : "not-allowed" }}>{t("Buscar", "Search")}</button>
              </div>
            </form>

            <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
              {supported && (isListening
                ? <Btn fullWidth={false} variant="outline" onClick={stopListening}>{t("Detener escucha", "Stop listening")}</Btn>
                : <Btn fullWidth={false} onClick={restartListening}><MicIcon size={20} /> {t("Volver a escuchar", "Listen again")}</Btn>)}
              <Btn fullWidth={false} variant="ghost" onClick={closeAssistant}>{t("Cerrar", "Close")}</Btn>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function UserHomeScreen({
  menus, cartCount, userName, userEmail, adminOrders, categoryOrder, searchHistory, pushNotif,
  onClearPushNotif, onGoToOrder, onCategory, onSelectDish, onNavigate, onAddSearch, onClearHistory,
  showVoiceBtn, onOpenVoice,
}: {
  menus: MenusState; cartCount: number; userName: string; userEmail: string; adminOrders: AdminOrder[];
  categoryOrder: Category[]; searchHistory: string[];
  pushNotif: { orderId: string; newStatus: AdminOrderStatus } | null;
  onClearPushNotif: () => void; onGoToOrder: (id: string) => void;
  onCategory: (cat: Category) => void; onSelectDish: (cat: Category, dish: string, price: number) => void;
  onNavigate: (s: Screen) => void; onAddSearch: (q: string) => void; onClearHistory: () => void;
  showVoiceBtn: boolean; onOpenVoice: () => void;
}) {
  const { s, t, say } = useA11y();
  const [q, setQ] = useState("");
  const searchId = useId();
  const query = q.trim().toLowerCase();
  const results = query ? (Object.keys(menus) as Category[]).flatMap((cat) => menus[cat].filter((m) => !m.disabled && (m.dish.toLowerCase().includes(query) || dn(m.dish, s.lang).toLowerCase().includes(query))).map((m) => ({ cat, item: m }))) : [];
  const sortedCategories = useMemo(() => [...CATEGORIES].sort((a, b) => categoryOrder.indexOf(a.id) - categoryOrder.indexOf(b.id)), [categoryOrder]);
  const [dismissedReco, setDismissedReco] = useState<string[]>([]);
  const daySeed = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
  const recoPool = useMemo(() => {
    type Reco = { cat: Category; dish: string; price: number; kind: "history" | "budget"; recent?: boolean };
    const email = userEmail.toLowerCase();
    const findDish = (dish: string) => { for (const cat of Object.keys(menus) as Category[]) { const item = menus[cat].find((m) => m.dish === dish && !m.disabled); if (item) return { cat, item }; } return null; };
    const dayKey = (d: string) => { const [dd, mm] = d.split("/").map(Number); return (mm || 0) * 100 + (dd || 0); };
    const seen = new Set<string>();
    const history: Reco[] = [];
    const addHistory = (dish: string, recent: boolean) => {
      if (seen.has(dish)) return; const f = findDish(dish); if (!f) return;
      seen.add(dish); history.push({ cat: f.cat, dish, price: f.item.price, kind: "history", recent });
    };
    adminOrders.filter((o) => o.email.toLowerCase() === email).forEach((o) => o.items.forEach((i) => addHistory(i.dish, true)));
    PAST_ORDERS.filter((p) => p.email.toLowerCase() === email).sort((a, b) => dayKey(b.date) - dayKey(a.date)).forEach((p) => addHistory(p.item.dish, false));
    const budget: Reco[] = [];
    (Object.keys(menus) as Category[]).forEach((cat) => menus[cat].forEach((m) => {
      if (m.disabled || m.price > RECO_BUDGET || seen.has(m.dish)) return;
      seen.add(m.dish); budget.push({ cat, dish: m.dish, price: m.price, kind: "budget" });
    }));
    const rotate = (arr: Reco[]) => arr.length ? [...arr.slice(daySeed % arr.length), ...arr.slice(0, daySeed % arr.length)] : arr;
    const h = rotate(history); const b = rotate(budget);
    const mixed: Reco[] = []; const max = Math.max(h.length, b.length);
    for (let i = 0; i < max; i++) { if (h[i]) mixed.push(h[i]); if (b[i]) mixed.push(b[i]); }
    return mixed;
  }, [menus, adminOrders, userEmail, daySeed]);
  const recos = recoPool.filter((r) => !dismissedReco.includes(r.dish));
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [recoIdx, setRecoIdx] = useState(0);

  useEffect(() => {
    if (recos.length === 0) {
      setRecoIdx(0);
    } else if (recoIdx >= recos.length) {
      setRecoIdx(0);
      carouselRef.current?.scrollTo({ left: 0, behavior: "smooth" });
    }
  }, [recos.length, recoIdx]);

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el || recos.length <= 1) return;

    const nextIdx = (recoIdx + dir + recos.length) % recos.length;
    setRecoIdx(nextIdx);

    const cardW = Math.max(240, el.clientWidth * 0.84) + 14;
    el.scrollTo({ left: nextIdx * cardW, behavior: "smooth" });
  };

  const handleSelectResult = (cat: Category, dish: string, price: number) => { if (q.trim()) onAddSearch(q.trim()); onSelectDish(cat, dish, price); };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {pushNotif && (
        <div role="alert" aria-live="assertive" className="vt-slide-down"
          style={{ background: C.info, color: "#ffffff", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", borderBottom: `2px solid ${C.info}` }}>
          <span aria-hidden="true" style={{ fontSize: fs(22) }}>🔔</span>
          <div style={{ flex: "1 1 180px", minWidth: 0 }}>
            <p style={{ fontSize: fs(16), fontWeight: 800, lineHeight: 1.3 }}>{t("Tu pedido cambió de estado", "Your order changed status")}</p>
            <p style={{ fontSize: fs(15), opacity: 0.9, lineHeight: 1.3 }}>{t(`Pedido ${pushNotif.orderId} ahora está ${pushNotif.newStatus}`, `Order ${pushNotif.orderId} is now ${pushNotif.newStatus}`)}</p>
          </div>
          <button onClick={() => onGoToOrder(pushNotif.orderId)} aria-label={t("Ver pedido", "View order")}
            style={{ minHeight: 44, padding: "0 14px", background: "#ffffff", color: C.info, border: "none", borderRadius: 10, fontSize: fs(15), fontWeight: 800, cursor: "pointer", flexShrink: 0 }}>{t("Ver", "View")}</button>
          <button onClick={onClearPushNotif} aria-label={t("Cerrar aviso", "Dismiss")}
            style={{ minWidth: 44, minHeight: 44, background: "transparent", color: "#ffffff", border: "2px solid rgba(255,255,255,0.5)", borderRadius: 10, fontSize: fs(18), fontWeight: 800, cursor: "pointer", flexShrink: 0 }}>✕</button>
        </div>
      )}

      <div style={{ flex: 1, overflow: "auto", paddingBottom: 96 }} className="phone-scroll">
        <div style={{ padding: "16px 16px 14px", borderBottom: `1.5px solid ${C.line}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: fs(15), color: C.muted }}>{t("Bienvenido/a,", "Welcome,")}</p>
              <h1 style={{ fontSize: fs(22), fontWeight: 800, color: C.ink, letterSpacing: -0.3, margin: 0 }}>{userName} <span aria-hidden="true">👋</span></h1>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {s.readAloud && (<button onClick={() => { const main = document.querySelector(".vt main") as HTMLElement | null; const text = cleanForSpeech(main); if (text) say(text); }} aria-label={t("Leer pantalla", "Read screen")} style={{ ...iconBtn, fontSize: fs(20) }}>🔊</button>)}
              <button onClick={() => onNavigate("user-cart")} aria-label={t(`Carrito, ${cartCount} platos`, `Cart, ${cartCount} items`)}
                style={{ ...iconBtn, width: "auto", minWidth: TAP, padding: "0 12px", gap: 6, fontWeight: 800, fontSize: fs(16) }}>
                <CartIcon />{cartCount > 0 && <span>{cartCount}</span>}
              </button>
            </div>
          </div>

          <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
            <label htmlFor={searchId} style={{ fontSize: fs(16), fontWeight: 700, color: C.text2 }}>{t("Buscar platos", "Search dishes")}</label>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
  <input
    id={searchId}
    type="search"
    value={q}
    onChange={(e) => setQ(e.target.value)}
    placeholder={t("Buscar platos…", "Search dishes…")}
    style={{ flex: 1, minWidth: 0, minHeight: 52, padding: "12px 14px", border: `2px solid ${C.line2}`, borderRadius: 12, fontSize: fs(16), background: C.bg3 }}
  />
  {showVoiceBtn && (
    <button
      type="button"
      onClick={onOpenVoice}
      aria-label={t("Abrir asistente de voz", "Open voice assistant")}
      style={{
        width: 52,
        height: 52,
        flexShrink: 0,
        borderRadius: 12,
        background: C.accent,
        color: C.accentFg,
        border: `2px solid ${C.accent}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
      }}
    >
      <MicIcon size={24} />
    </button>
  )}
</div>
      {!query && searchHistory.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <p style={{ fontSize: fs(15), fontWeight: 700, color: C.muted }}>{t("Búsquedas recientes", "Recent searches")}</p>
                  <button onClick={onClearHistory} style={{ minHeight: 36, padding: "0 10px", fontSize: fs(15), fontWeight: 700, color: C.accent, background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}>{t("Borrar", "Clear")}</button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {searchHistory.map((h) => (
                    <button key={h} onClick={() => setQ(h)} aria-label={t(`Buscar: ${h}`, `Search: ${h}`)}
                      style={{ minHeight: 40, padding: "6px 12px", border: `1.5px solid ${C.line2}`, borderRadius: 999, background: C.bg, color: C.text2, fontSize: fs(15), fontWeight: 700, cursor: "pointer" }}>
                      🔍 {h}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {query ? (
          <div style={{ padding: 16 }} aria-live="polite">
            <p style={{ fontSize: fs(16), fontWeight: 700, color: C.text2, marginBottom: 12 }}>
              {results.length > 0 ? t(`${results.length} resultados`, `${results.length} results`) : t("No encontramos platos con ese nombre.", "We found no dishes.")}
            </p>
            <div className="vt-grid" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {results.map(({ cat, item }, i) => (
                <button key={i} onClick={() => handleSelectResult(cat, item.dish, item.price)}
                  style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 88, padding: "14px 16px", background: C.bg, border: `2px solid ${C.line2}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", flexWrap: "wrap" }}>
                  <DishPhoto dish={item.dish} size={60} decorative />
                  <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                    <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{dn(item.dish, s.lang)}</p>
                    <p style={{ fontSize: fs(15), color: C.muted }}>{catName(cat, s.lang)}</p>
                  </div>
                  <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 700, color: C.text2, flexShrink: 0 }}>S/ {item.price.toFixed(2)}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div style={{ padding: "18px 16px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                <h2 style={{ fontSize: fs(19), fontWeight: 800, color: C.ink, margin: 0 }}>{t("Menú del día", "Today's menu")}</h2>
                <Badge color="accent">{todayShort(s.lang)}</Badge>
              </div>
              <button onClick={() => { onAddSearch("Lomo saltado"); onSelectDish("universitario", "Lomo saltado", 9); }} aria-label={t("Ver Lomo saltado, 9 soles", "View Lomo saltado, 9 soles")}
                style={{ width: "100%", background: "var(--brand-grad)", borderRadius: 14, padding: "18px", color: "#ffffff", marginBottom: 18, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", border: "none", cursor: "pointer", textAlign: "left", boxShadow: "0 4px 14px rgba(0,0,0,0.15)" }}>
                <DishPhoto dish="Lomo saltado" size={68} decorative />
                <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                  <p style={{ fontSize: fs(15), color: "#ffffff", opacity: 0.92, marginBottom: 2 }}>{t("Destacado hoy", "Featured today")}</p>
                  <p style={{ fontSize: fs(18), fontWeight: 800, lineHeight: 1.3 }}>{t("Lomo saltado + Sopa del día", "Lomo saltado + Soup of the day")}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, flexWrap: "wrap", gap: 8 }}>
                    <Badge color="light">{catName("universitario", s.lang)}</Badge>
                    <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(17), fontWeight: 800 }}>S/ 9.00</span>
                  </div>
                  <p style={{ fontSize: fs(15), color: "#ffffff", marginTop: 10, fontWeight: 700 }}>{t("Toca para pedir →", "Tap to order →")}</p>
                </div>
              </button>
            </div>

          <div style={{ padding: "0 16px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 8 }}>
                <h2 style={{ fontSize: fs(19), fontWeight: 800, color: C.ink, margin: 0, whiteSpace: "nowrap" }}>
                  <span aria-hidden="true">✨ </span>{t("Recomendado para ti", "Recommended for you")}
                </h2>
              </div>

              {recos.length > 0 && (
                <div aria-live="polite">
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    {recos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => scrollCarousel(-1)}
                        aria-label={t("Anterior recomendación", "Previous recommendation")}
                        style={{
                          position: "absolute", left: -6, zIndex: 10,
                          width: 42, height: 42, borderRadius: "50%",
                          background: C.bg, color: C.ink, border: `2px solid ${C.line2}`,
                          boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
                          cursor: "pointer",
                          fontSize: fs(22), fontWeight: 800,
                          display: "flex", alignItems: "center", justifyContent: "center"
                        }}
                      >
                        ‹
                      </button>
                    )}

                    <div
                      ref={carouselRef}
                      className="vt-no-scrollbar"
                      onScroll={(e) => {
                        const el = e.currentTarget;
                        const cardW = Math.max(240, el.clientWidth * 0.84) + 14;
                        const idx = Math.round(el.scrollLeft / cardW);
                        if (idx !== recoIdx && idx >= 0 && idx < recos.length) setRecoIdx(idx);
                      }}
                      style={{
                        display: "flex",
                        flexDirection: "row",
                        gap: 14,
                        overflowX: "auto",
                        scrollSnapType: "x mandatory",
                        padding: "4px 26px 8px",
                        width: "100%",
                        scrollbarWidth: "none"
                      }}
                    >
                      {recos.map((r) => {
                        const reason = r.kind === "budget"
                          ? t(`Presupuesto S/ ${RECO_BUDGET}`, `S/ ${RECO_BUDGET} budget`)
                          : r.recent ? t("Pedido hace poco", "Ordered recently") : t("Pedido antes", "Ordered before");
                        return (
                          <div
                            key={r.dish}
                            style={{
                              flex: "0 0 min(88%, 350px)",
                              scrollSnapAlign: "start",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              gap: 14,
                              padding: "16px",
                              background: C.bg,
                              border: `2px solid ${C.line2}`,
                              borderRadius: 16,
                              boxShadow: "0 4px 12px rgba(0,0,0,0.06)"
                            }}
                          >
                            <button
                              onClick={() => onSelectDish(r.cat, r.dish, r.price)}
                              aria-label={t(`Ver ${r.dish}, ${r.price} soles. ${reason}`, `View ${dn(r.dish, s.lang)}, ${r.price} soles. ${reason}`)}
                              style={{ display: "flex", alignItems: "center", gap: 14, padding: 0, background: "none", border: "none", cursor: "pointer", textAlign: "left", width: "100%" }}
                            >
                              <DishPhoto dish={r.dish} size={66} decorative />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink, lineHeight: 1.25 }}>{dn(r.dish, s.lang)}</p>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                                  <Badge color="accent">{catName(r.cat, s.lang)}</Badge>
                                  <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 800, color: C.ink }}>S/ {r.price.toFixed(2)}</span>
                                </div>
                              </div>
                              <span aria-hidden="true" style={{ color: C.accent, fontSize: fs(24), flexShrink: 0, fontWeight: 800 }}>›</span>
                            </button>

                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, paddingTop: 10, borderTop: `1px solid ${C.line}` }}>
                              <span style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                padding: "6px 10px",
                                background: r.kind === "budget" ? C.successSoft : C.infoSoft,
                                color: r.kind === "budget" ? C.successSoftFg : C.infoSoftFg,
                                border: `1px solid ${r.kind === "budget" ? C.success : C.info}`,
                                borderRadius: 10, fontSize: fs(13), fontWeight: 700, lineHeight: 1.2
                              }}>
                                <span aria-hidden="true">{r.kind === "budget" ? "💰" : "🔁"}</span>
                                <span>{reason}</span>
                              </span>

                              <button
                                type="button"
                                onClick={() => setDismissedReco((d) => [...d, r.dish])}
                                aria-label={t(`No me interesa ${r.dish}`, `Not interested in ${dn(r.dish, s.lang)}`)}
                                style={{
                                  minHeight: 38, padding: "0 12px",
                                  background: C.bg2, color: C.ink,
                                  border: `1.5px solid ${C.line2}`, borderRadius: 10,
                                  fontSize: fs(13), fontWeight: 800, cursor: "pointer",
                                  flexShrink: 0, whiteSpace: "nowrap"
                                }}
                              >
                                {t("No me interesa", "Not interested")}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {recos.length > 1 && (
                      <button
                        type="button"
                        onClick={() => scrollCarousel(1)}
                        aria-label={t("Siguiente recomendación", "Next recommendation")}
                        style={{
                          position: "absolute", right: -6, zIndex: 10,
                          width: 42, height: 42, borderRadius: "50%",
                          background: C.bg, color: C.ink, border: `2px solid ${C.line2}`,
                          boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
                          cursor: "pointer",
                          fontSize: fs(22), fontWeight: 800,
                          display: "flex", alignItems: "center", justifyContent: "center"
                        }}
                      >
                        ›
                      </button>
                    )}
                  </div>

                  {recos.length > 1 && (
                    <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: fs(13), fontWeight: 700, color: C.muted, whiteSpace: "nowrap" }}>
                      {recoIdx + 1} / {recos.length}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div style={{ padding: "0 16px 18px" }}>
              <h2 style={{ fontSize: fs(19), fontWeight: 800, color: C.ink, margin: "0 0 12px" }}>{t("Categorías", "Categories")}</h2>
              <div className="vt-grid" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {sortedCategories.map((cat) => (
                  <button key={cat.id} onClick={() => onCategory(cat.id)} aria-label={`${catName(cat.id, s.lang)}. ${cat.hasEntrada ? t("Con entrada opcional", "Optional starter") : t("Sin entrada", "No starter")}`}
                    style={{ display: "flex", alignItems: "center", gap: 14, minHeight: 82, padding: "14px 18px", background: C.bg, border: `2px solid ${C.line2}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%", flexWrap: "wrap" }}>
                    <span aria-hidden="true" style={{ fontSize: fs(28), flexShrink: 0 }}>{cat.icon}</span>
                    <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                      <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{catName(cat.id, s.lang)}</p>
                      <p style={{ fontSize: fs(15), color: C.muted }}>{cat.hasEntrada ? t("Con entrada opcional", "Optional starter") : t("Sin entrada", "No starter")}</p>
                    </div>
                    <span aria-hidden="true" style={{ color: C.accent, fontSize: fs(24), flexShrink: 0, fontWeight: 800 }}>›</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <BottomNav active="home" onNavigate={onNavigate} />
    </div>
  );
}

function CategoryScreen({
  category,
  menus,
  onBack,
  onSelectDish,
}: {
  category: Category;
  menus: MenusState;
  onBack: () => void;
  onSelectDish: (dish: string, price: number) => void;
}) {
  const { s, t } = useA11y();
  const cat = CATEGORIES.find((c) => c.id === category);
  const items = menus[category] ?? [];
  const title = catName(category, s.lang);

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={title} onBack={onBack} speakText={title} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        {cat && (
          <p style={{ fontSize: fs(15), color: C.muted, margin: "0 0 14px" }}>
            {cat.hasEntrada
              ? t("Incluye opción de entrada en el detalle.", "Includes starter option in details.")
              : t("Sin entrada.", "No starter.")}
          </p>
        )}

        {items.length === 0 ? (
          <p style={{ fontSize: fs(16), color: C.muted, textAlign: "center", padding: "32px 12px" }}>
            {t("No hay platos registrados en esta categoría.", "No dishes in this category.")}
          </p>
        ) : (
          <div className="vt-grid" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {items.map((item, i) => {
              const disabled = !!item.disabled;
              return (
                <button
                  key={`${item.dish}-${i}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => !disabled && onSelectDish(item.dish, item.price)}
                  aria-disabled={disabled || undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    minHeight: 88,
                    padding: "14px 16px",
                    background: disabled ? C.disBg : C.bg,
                    border: `2px ${disabled ? "dashed" : "solid"} ${disabled ? C.line2 : C.line2}`,
                    borderRadius: 12,
                    cursor: disabled ? "not-allowed" : "pointer",
                    textAlign: "left",
                    width: "100%",
                    opacity: disabled ? 0.75 : 1,
                    flexWrap: "wrap",
                  }}
                >
                  <DishPhoto dish={item.dish} size={60} decorative />
                  <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                    <p style={{ fontSize: fs(17), fontWeight: 800, color: disabled ? C.disFg : C.ink, lineHeight: 1.3 }}>
                      {dn(item.dish, s.lang)}
                    </p>
                    {disabled && (
                      <div style={{ marginTop: 6 }}>
                        <Badge color="danger">{t("No disponible", "Unavailable")}</Badge>
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontFamily: "JetBrains Mono",
                      fontSize: fs(16),
                      fontWeight: 800,
                      color: disabled ? C.disFg : C.ink,
                      flexShrink: 0,
                    }}
                  >
                    S/ {item.price.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function DishDetailScreen({ category, dish, price, menus, entradas, onBack, onAddToCart }: { category: Category; dish: string; price: number; menus: MenusState; entradas: EntradasState; onBack: () => void; onAddToCart: (entrada: string, qty: number, variant?: string) => void; }) {
  const { s, t } = useA11y();
  const cat = CATEGORIES.find((c) => c.id === category)!;
  const menuItem = menus[category].find((m) => m.dish === dish);
  const [selectedEntrada, setSelectedEntrada] = useState("Sin entrada"); const [variant, setVariant] = useState(""); const [qty, setQty] = useState(1);
  const needsVariant = !!menuItem?.variants?.length;
  const canAdd = (!needsVariant || variant !== "") && qty >= MIN_QTY && qty <= MAX_QTY;
  const atMax = qty >= MAX_QTY; const atMin = qty <= MIN_QTY;
  const activeEntradas = entradas.filter((e) => e.active).map((e) => e.name);
  const hint = !canAdd ? ((needsVariant && !variant) ? t("Elige una opción para continuar.", "Choose an option.") : t("Elige una cantidad entre 1 y 3.", "Choose 1 to 3.")) : undefined;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Detalle del pedido", "Order details")} onBack={onBack} speakText={`${dn(dish, s.lang)}, ${price.toFixed(2)} soles`} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <div style={{ marginBottom: 16 }}><Badge color="accent">{catName(category, s.lang).toUpperCase()}</Badge></div>
        <div style={{ border: `2px solid ${C.line}`, borderRadius: 12, padding: 16, marginBottom: 20, background: C.bg2 }}>
          <p style={{ fontSize: fs(15), color: C.muted, marginBottom: 10 }}>{t("Plato principal", "Main dish")}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <DishPhoto dish={dish} size={80} />
            <p style={{ flex: "1 1 160px", minWidth: 0, fontSize: fs(17), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{dn(dish, s.lang)}</p>
            <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 700, color: C.ink, flexShrink: 0 }}>S/ {price.toFixed(2)}</span>
          </div>
        </div>
        {needsVariant && menuItem?.variants && (
          <fieldset style={{ ...fieldsetReset, marginBottom: 20 }}>
            <legend style={legendStyle}>{t("Elige una opción", "Choose")} <span style={{ fontWeight: 700, color: C.danger }}>*{t("obligatorio", "required")}</span></legend>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {menuItem.variants.map((v) => (<Choice key={v} name="variant" value={v} label={dn(v, s.lang)} checked={variant === v} onChange={() => setVariant(v)} />))}
            </div>
          </fieldset>
        )}
        {cat.hasEntrada && activeEntradas.length > 0 && (
          <fieldset style={{ ...fieldsetReset, marginBottom: 20 }}>
            <legend style={legendStyle}>{t("Entrada", "Starter")} <span style={{ fontWeight: 600, color: C.muted }}>{t("(opcional)", "(optional)")}</span></legend>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["Sin entrada", ...activeEntradas].map((e) => (<Choice key={e} name="entrada" value={e} label={dn(e, s.lang)} checked={selectedEntrada === e} onChange={() => setSelectedEntrada(e)} />))}
            </div>
          </fieldset>
        )}
        <div style={{ marginBottom: 22 }}>
          <p style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, marginBottom: 10 }}>{t("Cantidad", "Quantity")} <span style={{ fontWeight: 600, color: C.muted }}>({t("máx. 3", "max 3")})</span></p>
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <button onClick={() => setQty((q) => Math.max(MIN_QTY, q - 1))} disabled={atMin} aria-label={t("Disminuir", "Decrease")}
              style={{ width: 60, height: 60, background: atMin ? C.disBg : C.bg, border: `2px solid ${C.line2}`, borderRadius: 12, fontSize: fs(26), cursor: atMin ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: atMin ? C.disFg : C.text2, opacity: atMin ? 0.5 : 1 }}>−</button>
            <span aria-live="polite" style={{ fontSize: fs(24), fontWeight: 800, minWidth: 44, textAlign: "center" }}>{qty}</span>
            <button onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={atMax} aria-label={t("Aumentar", "Increase")}
              style={{ width: 60, height: 60, background: atMax ? C.disBg : C.bg, border: `2px solid ${C.line2}`, borderRadius: 12, fontSize: fs(26), cursor: atMax ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: atMax ? C.disFg : C.text2, opacity: atMax ? 0.5 : 1 }}>+</button>
          </div>
          {atMax && <p style={{ fontSize: fs(15), color: C.warning, marginTop: 8, fontWeight: 700 }}>⚠ {t("Máximo 3 por pedido.", "Max 3 per order.")}</p>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderTop: `2px solid ${C.line}`, marginBottom: 18, gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: fs(16), fontWeight: 700, color: C.text2 }}>{t("Total", "Total")}</span>
          <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(20), fontWeight: 800, color: C.ink }}>S/ {(price * qty).toFixed(2)}</span>
        </div>
        <Btn onClick={() => onAddToCart(selectedEntrada, qty, variant || undefined)} disabled={!canAdd} hint={hint}>{t("Agregar al carrito", "Add to cart")}</Btn>
      </div>
    </div>
  );
}

function CartScreen({ cart, onBack, onContinue, onRemove, onRestore, onUpdateQty }: { cart: CartItem[]; onBack: () => void; onContinue: () => void; onRemove: (i: number) => void; onRestore: (item: CartItem, index: number) => void; onUpdateQty: (i: number, qty: number) => void; }) {
  const { s, t } = useA11y();
  const [removed, setRemoved] = useState<{ item: CartItem; index: number } | null>(null);
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const remove = (i: number) => { setRemoved({ item: cart[i], index: i }); onRemove(i); };
  const undo = () => { if (removed) { onRestore(removed.item, removed.index); setRemoved(null); } };
  const hasItems = cart.length > 0;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Carrito", "Cart")} onBack={onBack} speakText={`${t("Total a pagar", "Total to pay")} ${total.toFixed(2)} soles`} />
      {hasItems && <Progress step={1} total={3} />}
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <div role="status" aria-live="polite">
          {removed && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: `2px solid ${C.danger}`, borderRadius: 12, padding: "12px 12px 12px 16px", marginBottom: 14, background: C.dangerSoft, flexWrap: "wrap" }}>
              <span style={{ fontSize: fs(15), fontWeight: 800, color: C.dangerSoftFg }}>🗑 {t("Plato eliminado.", "Dish removed.")}</span>
              <button onClick={undo} style={{ minHeight: 48, padding: "0 18px", border: `2px solid ${C.danger}`, borderRadius: 10, background: C.bg, color: C.dangerSoftFg, fontSize: fs(15), fontWeight: 800, cursor: "pointer" }}>↶ {t("Deshacer", "Undo")}</button>
            </div>
          )}
        </div>
        {!hasItems ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: C.muted, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <CartIcon />
            <p style={{ fontSize: fs(16) }}>{t("Tu carrito está vacío", "Your cart is empty")}</p>
            <Btn variant="outline" onClick={onBack}>{t("Ver el menú", "See the menu")}</Btn>
          </div>
        ) : (
          <>
            <div className="vt-grid" style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 18 }}>
              {cart.map((item, i) => (
                <div key={i} style={{ border: `2px solid ${C.line}`, borderRadius: 12, padding: 14, background: C.bg }}>
                  <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                    <DishPhoto dish={item.dish} size={60} decorative />
                    <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                      <Badge color="accent">{catName(item.category, s.lang)}</Badge>
                      <p style={{ fontSize: fs(16), fontWeight: 800, color: C.ink, marginTop: 6, lineHeight: 1.3 }}>{dn(item.dish, s.lang)}</p>
                      {item.variant && <p style={{ fontSize: fs(15), color: C.text2, marginTop: 4 }}>{t("Opción: ", "Option: ")}{dn(item.variant, s.lang)}</p>}
                      {item.entrada && item.entrada !== "Sin entrada" && <p style={{ fontSize: fs(15), color: C.muted, marginTop: 4 }}>{t("Entrada: ", "Starter: ")}{dn(item.entrada, s.lang)}</p>}
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <button onClick={() => onUpdateQty(i, Math.max(MIN_QTY, item.qty - 1))} disabled={item.qty <= MIN_QTY} aria-label={t(`Disminuir`, `Decrease`)}
                        style={{ width: 48, height: 48, background: item.qty <= MIN_QTY ? C.disBg : C.bg, border: `2px solid ${C.line2}`, borderRadius: 10, fontSize: fs(22), fontWeight: 800, cursor: item.qty <= MIN_QTY ? "not-allowed" : "pointer", opacity: item.qty <= MIN_QTY ? 0.5 : 1, color: C.text2 }}>−</button>
                      <span aria-live="polite" style={{ minWidth: 36, textAlign: "center", fontSize: fs(18), fontWeight: 800 }}>{item.qty}</span>
                      <button onClick={() => onUpdateQty(i, Math.min(MAX_QTY, item.qty + 1))} disabled={item.qty >= MAX_QTY} aria-label={t(`Aumentar`, `Increase`)}
                        style={{ width: 48, height: 48, background: item.qty >= MAX_QTY ? C.disBg : C.bg, border: `2px solid ${C.line2}`, borderRadius: 10, fontSize: fs(22), fontWeight: 800, cursor: item.qty >= MAX_QTY ? "not-allowed" : "pointer", opacity: item.qty >= MAX_QTY ? 0.5 : 1, color: C.text2 }}>+</button>
                    </div>
                    <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 800, color: C.ink }}>S/ {(item.price * item.qty).toFixed(2)}</span>
                  </div>
                  <button onClick={() => remove(i)} aria-label={t(`Eliminar`, `Remove`)}
                    style={{ marginTop: 14, minHeight: 52, width: "100%", border: `2px solid ${C.danger}`, borderRadius: 10, background: C.dangerSoft, color: C.dangerSoftFg, fontSize: fs(16), fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    🗑 {t("Eliminar del carrito", "Remove from cart")}
                  </button>
                </div>
              ))}
            </div>
            <div style={{ border: `2px solid ${C.accent}`, borderRadius: 12, padding: 16, marginBottom: 18, background: C.accentSoft }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: fs(16), fontWeight: 700, color: C.accentSoftFg }}>{t("Total a pagar", "Total to pay")}</span>
                <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(22), fontWeight: 800, color: C.accentSoftFg }}>S/ {total.toFixed(2)}</span>
              </div>
            </div>
            <Btn onClick={onContinue}>{t("Continuar", "Continue")}</Btn>
          </>
        )}
      </div>
    </div>
  );
}

// ── NUEVO ReviewScreen: resumen + método + aviso + confirmar ──
function ReviewScreen({ cart, selectedMethod, onSelectMethod, total, onBack, onConfirm }: { cart: CartItem[]; selectedMethod: PayMethod | ""; onSelectMethod: (m: PayMethod) => void; total: number; onBack: () => void; onConfirm: () => void; }) {
  const { s, t } = useA11y();
  const methods: { id: PayMethod; label: string; desc: string; icon: string }[] = [
    { id: "efectivo", label: t("Efectivo", "Cash"), desc: t("Pagaré en el comedor al recoger", "I'll pay at the canteen on pickup"), icon: "💵" },
    { id: "yape", label: "Yape", desc: t("Pago digital inmediato", "Instant digital payment"), icon: "📱" },
    { id: "plin", label: "Plin", desc: t("Pago digital inmediato", "Instant digital payment"), icon: "💳" },
  ];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Revisar pedido", "Review order")} onBack={onBack} />
      <Progress step={2} total={3} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <section aria-labelledby="review-items-title" style={{ marginBottom: 20 }}>
          <h2 id="review-items-title" style={{ fontSize: fs(17), fontWeight: 800, color: C.ink, margin: "0 0 12px" }}>{t("Tu pedido", "Your order")}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {cart.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", padding: 12, border: `2px solid ${C.line}`, borderRadius: 12, background: C.bg, flexWrap: "wrap" }}>
                <DishPhoto dish={it.dish} size={52} decorative />
                <div style={{ flex: "1 1 140px", minWidth: 0 }}>
                  <p style={{ fontSize: fs(15), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{it.qty}× {dn(it.dish, s.lang)}</p>
                  {it.variant && <p style={{ fontSize: fs(14), color: C.muted }}>{dn(it.variant, s.lang)}</p>}
                  {it.entrada && it.entrada !== "Sin entrada" && <p style={{ fontSize: fs(14), color: C.muted }}>+ {dn(it.entrada, s.lang)}</p>}
                </div>
                <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>S/ {(it.price * it.qty).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, padding: 16, background: C.accentSoft, border: `2px solid ${C.accent}`, borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: fs(16), fontWeight: 800, color: C.accentSoftFg }}>{t("Total a pagar", "Total to pay")}</span>
            <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(22), fontWeight: 800, color: C.accentSoftFg }}>S/ {total.toFixed(2)}</span>
          </div>
        </section>

        <fieldset style={{ ...fieldsetReset, marginBottom: 20 }}>
          <legend style={legendStyle}>{t("Método de pago", "Payment method")}</legend>
          <div role="radiogroup" aria-label={t("Método de pago", "Payment method")} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {methods.map((m) => {
              const selected = selectedMethod === m.id;
              return (
                <button key={m.id} role="radio" aria-checked={selected} onClick={() => onSelectMethod(m.id)}
                  style={{ display: "flex", alignItems: "center", gap: 16, minHeight: 80, padding: "16px 18px", border: `2px solid ${selected ? C.accent : C.line2}`, borderRadius: 12, background: selected ? C.accentSoft : C.bg, cursor: "pointer", textAlign: "left", width: "100%" }}>
                  <span aria-hidden="true" style={{ fontSize: fs(30), flexShrink: 0 }}>{m.icon}</span>
                  <span style={{ flex: "1 1 120px", minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: fs(17), fontWeight: 800, color: C.ink }}>{m.label}</span>
                    <span style={{ display: "block", fontSize: fs(15), color: C.muted }}>{m.desc}</span>
                  </span>
                  <span aria-hidden="true" style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${selected ? C.accent : C.line2}`, background: selected ? C.accent : C.bg, color: C.accentFg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, flexShrink: 0 }}>{selected ? "✓" : ""}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Aviso accesible */}
        <div role="alert" aria-live="polite"
          style={{ background: C.dangerSoft, border: `3px solid ${C.danger}`, borderRadius: 12, padding: 18, marginBottom: 20, display: "flex", gap: 14, alignItems: "flex-start" }}>
          <span aria-hidden="true" style={{ fontSize: fs(28), flexShrink: 0, lineHeight: 1 }}>⚠</span>
          <div style={{ flex: "1 1 200px", minWidth: 0 }}>
            <p style={{ fontSize: fs(17), fontWeight: 800, color: C.dangerSoftFg, marginBottom: 8 }}>{t("Importante", "Important")}</p>
            <ul style={{ margin: 0, padding: "0 0 0 20px", display: "flex", flexDirection: "column", gap: 8 }}>
              <li style={{ fontSize: fs(15), color: C.dangerSoftFg, lineHeight: 1.5 }}>{t("Una vez confirmado el pago, no se puede cancelar ni devolver el dinero.", "Once payment is confirmed, it cannot be cancelled or refunded.")}</li>
              <li style={{ fontSize: fs(15), color: C.dangerSoftFg, lineHeight: 1.5 }}>{t("Si necesitas cambiar algo, puedes volver al carrito ahora.", "If you need to change something, you can go back to the cart now.")}</li>
            </ul>
          </div>
        </div>

        <Btn onClick={onConfirm} disabled={!selectedMethod} hint={t("Elige un método de pago para continuar.", "Choose a payment method to continue.")}>{t("Confirmar pedido", "Confirm order")}</Btn>
        <div style={{ marginTop: 12 }}>
          <Btn variant="outline" onClick={onBack}>{t("Volver al carrito", "Back to cart")}</Btn>
        </div>
      </div>
    </div>
  );
}

// ── PaymentScreen: paso final, QR o mensaje presencial ──
function PaymentScreen({ method, total, onBack, onFinalize }: { method: PayMethod | ""; total: number; onBack: () => void; onFinalize: () => void; }) {
  const { s, t } = useA11y();
  const [copied, setCopied] = useState(false);
  const qrPattern = useMemo(() => Array.from({ length: 49 }, () => Math.random() > 0.5), []);
  const appName = method === "yape" ? "Yape" : "Plin";
  const copyNumber = () => { navigator.clipboard?.writeText(PAY_NUMBER.replace(/-/g, ""))?.catch(() => {}); setCopied(true); vibrate([80]); };
  if (!method) return null;

  if (method === "efectivo") {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <TopBar title={t("Pago en efectivo", "Cash payment")} onBack={onBack} />
        <Progress step={3} total={3} />
        <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
          <div style={{ border: `3px solid ${C.accent}`, borderRadius: 16, padding: 24, background: C.accentSoft, textAlign: "center", marginBottom: 18 }}>
            <div aria-hidden="true" style={{ fontSize: fs(56), marginBottom: 12 }}>💵</div>
            <p style={{ fontSize: fs(15), fontWeight: 700, color: C.accentSoftFg, marginBottom: 8 }}>{t("Pago en el comedor", "Pay at the canteen")}</p>
            <p style={{ fontFamily: "JetBrains Mono", fontSize: fs(36), fontWeight: 800, color: C.accentSoftFg, lineHeight: 1.1 }}>S/ {total.toFixed(2)}</p>
            <p style={{ fontSize: fs(16), color: C.accentSoftFg, marginTop: 12, lineHeight: 1.5 }}>
              {t("Pagarás este monto cuando recojas tu pedido.", "You will pay this amount when you pick up your order.")}
            </p>
          </div>
          <div role="note" style={{ background: C.infoSoft, border: `2px solid ${C.info}`, borderRadius: 12, padding: 16, marginBottom: 20, display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span aria-hidden="true" style={{ fontSize: fs(22) }}>ℹ️</span>
            <p style={{ fontSize: fs(15), color: C.infoSoftFg, lineHeight: 1.5 }}>
              {t("Al finalizar, te comprometes a pagar en efectivo al recoger tu pedido.", "By finalizing, you commit to paying in cash when picking up your order.")}
            </p>
          </div>
          <Btn onClick={onFinalize}>✓ {t("Acepto y finalizo el pedido", "I accept and finalize the order")}</Btn>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t(`Pago con ${appName}`, `Pay with ${appName}`)} onBack={onBack} />
      <Progress step={3} total={3} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <div style={{ background: C.bg3, border: `3px solid ${C.line2}`, borderRadius: 12, padding: 20, marginBottom: 18, display: "flex", flexDirection: "column", gap: 16 }}>
          <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink, textAlign: "center" }}>{t(`Captura este QR y paga desde ${appName}`, `Screenshot this QR and pay from ${appName}`)}</p>
          <div role="img" aria-label={t(`QR de pago de ${appName}`, `Payment QR`)}
            style={{ width: 200, height: 200, border: `2px solid ${C.ink}`, borderRadius: 12, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, padding: 10, background: "#fff", margin: "0 auto" }}>
            {qrPattern.map((filled, i) => (<div key={i} style={{ background: filled ? "#111827" : "#fff", borderRadius: 1 }} />))}
          </div>
          <p style={{ textAlign: "center", fontFamily: "JetBrains Mono", fontSize: fs(24), fontWeight: 800, color: C.ink, wordBreak: "break-all" }}>{PAY_NUMBER}</p>
          <Btn variant="outline" onClick={copyNumber}>{copied ? `✓ ${t("Copiado", "Copied")}` : `📋 ${t("Copiar número", "Copy number")}`}</Btn>
        </div>
        <div role="note" style={{ background: C.infoSoft, border: `2px solid ${C.info}`, borderRadius: 12, padding: 16, marginBottom: 20, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span aria-hidden="true" style={{ fontSize: fs(22) }}>ℹ️</span>
          <p style={{ fontSize: fs(15), color: C.infoSoftFg, lineHeight: 1.5 }}>
            {t("Después de pagar en la app, toca el botón para finalizar tu pedido.", "After paying in the app, tap the button to finalize your order.")}
          </p>
        </div>
        <Btn onClick={onFinalize}>✓ {t("Ya pagué, finalizar pedido", "I've paid, finalize order")}</Btn>
      </div>
    </div>
  );
}

function UserOrdersScreen({ currentUser, adminOrders, onNavigate, onOpenOrder, onRepeatItem, onRepeatOrder }: { currentUser: User | null; adminOrders: AdminOrder[]; onNavigate: (s: Screen) => void; onOpenOrder: (id: string) => void; onRepeatItem: (item: CartItem) => void; onRepeatOrder: (order: AdminOrder) => void; }) {
  const { s, t } = useA11y();
  const email = currentUser?.email.toLowerCase() || "";
  const activeOrders = adminOrders.filter((o) => o.email.toLowerCase() === email && o.status !== "Entregado");
  const deliveredOrders = adminOrders.filter((o) => o.email.toLowerCase() === email && o.status === "Entregado");
  const pastOrders = PAST_ORDERS.filter((p) => p.email.toLowerCase() === email);
  const hasActive = activeOrders.length > 0;
  const hasHistory = deliveredOrders.length + pastOrders.length > 0;
  const renderActiveOrder = (o: AdminOrder) => {
    const first = o.items[0]; const restCount = o.items.length - 1;
    if (!first) return null;
    return (
      <button key={o.id} onClick={() => onOpenOrder(o.id)} aria-label={t(`Ver pedido ${o.id}`, `View order ${o.id}`)}
        style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, background: C.bg, border: `2px solid ${C.accent}`, borderRadius: 12, cursor: "pointer", textAlign: "left", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>{o.id}</span>
          <StatusBadge status={mapStatus(o.status)} />
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <DishPhoto dish={first.dish} size={56} decorative />
          <div style={{ flex: "1 1 140px", minWidth: 0 }}>
            <p style={{ fontSize: fs(15), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{first.qty}× {dn(first.dish, s.lang)}</p>
            {restCount > 0 && <p style={{ fontSize: fs(14), color: C.muted, marginTop: 2 }}>+{restCount} {restCount === 1 ? t("plato más", "more dish") : t("platos más", "more dishes")}</p>}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>S/ {o.total.toFixed(2)}</span>
          <span style={{ fontSize: fs(14), fontWeight: 800, color: C.accent }}>{t("Ver seguimiento →", "Track order →")}</span>
        </div>
      </button>
    );
  };
  const renderDeliveredOrder = (o: AdminOrder) => {
    const first = o.items[0]; const restCount = o.items.length - 1;
    if (!first) return null;
    return (
      <div key={o.id} style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, background: C.bg, border: `2px solid ${C.line}`, borderRadius: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>{o.id}</span>
          <span style={{ fontSize: fs(13), color: C.muted }}>{o.date}</span>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <DishPhoto dish={first.dish} size={56} decorative />
          <div style={{ flex: "1 1 140px", minWidth: 0 }}>
            <p style={{ fontSize: fs(15), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{first.qty}× {dn(first.dish, s.lang)}</p>
            {restCount > 0 && <p style={{ fontSize: fs(14), color: C.muted, marginTop: 2 }}>+{restCount} {restCount === 1 ? t("plato más", "more dish") : t("platos más", "more dishes")}</p>}
          </div>
          <StatusBadge status="entregado" />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>S/ {o.total.toFixed(2)}</span>
          <Btn variant="outline" fullWidth={false} onClick={() => onRepeatOrder(o)}>↻ {t("Repetir pedido", "Repeat order")}</Btn>
        </div>
      </div>
    );
  };
  const renderPastOrder = (p: PastOrder) => (
    <div key={p.id} style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, background: C.bg, border: `2px solid ${C.line}`, borderRadius: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 800, color: C.ink }}>{p.id}</span>
        <span style={{ fontSize: fs(13), color: C.muted }}>{p.date}</span>
      </div>
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <DishPhoto dish={p.item.dish} size={52} decorative />
        <div style={{ flex: "1 1 140px", minWidth: 0 }}>
          <p style={{ fontSize: fs(15), fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{p.item.qty}× {dn(p.item.dish, s.lang)}</p>
          <p style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 700, color: C.text2 }}>S/ {(p.item.price * p.item.qty).toFixed(2)}</p>
        </div>
        <StatusBadge status="entregado" />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Btn variant="outline" fullWidth={false} onClick={() => onRepeatItem(p.item)}>↻ {t("Repetir pedido", "Repeat order")}</Btn>
      </div>
    </div>
  );
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Mis pedidos", "My orders")} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        {!hasActive && !hasHistory ? (
          <div style={{ textAlign: "center", padding: "48px 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 18, color: C.muted }}>
            <span style={{ fontSize: fs(56) }} aria-hidden="true">📦</span>
            <h2 style={{ fontSize: fs(18), fontWeight: 800, color: C.ink, margin: 0 }}>{t("Aún no tienes pedidos", "You don't have orders yet")}</h2>
            <p style={{ fontSize: fs(15), textAlign: "center", maxWidth: 280, lineHeight: 1.5 }}>{t("Cuando hagas tu primer pedido, aparecerá aquí.", "Your first order will appear here.")}</p>
            <Btn onClick={() => onNavigate("user-home")}>{t("Ver el menú", "See the menu")}</Btn>
          </div>
        ) : (
          <>
            {hasActive && (
              <section style={{ marginBottom: 22 }}>
                <h2 style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, margin: "0 0 12px" }}>{t("En curso", "In progress")}</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{activeOrders.map(renderActiveOrder)}</div>
              </section>
            )}
            {hasHistory && (
              <section>
                <h2 style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, margin: "0 0 12px" }}>{t("Historial", "History")}</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {deliveredOrders.map(renderDeliveredOrder)}
                  {pastOrders.map(renderPastOrder)}
                </div>
              </section>
            )}
          </>
        )}
      </div>
      <BottomNav active="orders" onNavigate={onNavigate} />
    </div>
  );
}

function OrderDetailScreen({ order, onBack, onShowNotif, onShowQR }: { order: AdminOrder; onBack: () => void; onShowNotif: () => void; onShowQR: () => void; }) {
  const { s, t } = useA11y();
  const currentStatus = mapStatus(order.status);
  const [prevStatus, setPrevStatus] = useState(currentStatus); const [changed, setChanged] = useState(false);
  useEffect(() => {
    if (currentStatus !== prevStatus) {
      setChanged(true); setPrevStatus(currentStatus);
      if (s.vibration) vibrate(currentStatus === "listo" ? [200, 100, 200, 100, 200] : [120]);
      const timer = setTimeout(() => setChanged(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [currentStatus, prevStatus, s.vibration]);
  const stepOrder: OrderStatus[] = ["pendiente", "preparacion", "listo", "entregado"];
  const currentIdx = stepOrder.indexOf(currentStatus);
  const steps = [
    { key: "pendiente" as OrderStatus, label: t("Pedido recibido", "Order received"), done: currentIdx >= 0 },
    { key: "preparacion" as OrderStatus, label: t("En preparación", "Preparing"), done: currentIdx >= 1 },
    { key: "listo" as OrderStatus, label: t("Listo para recoger", "Ready for pickup"), done: currentIdx >= 2 },
    { key: "entregado" as OrderStatus, label: t("Entregado", "Delivered"), done: currentIdx >= 3 },
  ];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      <TopBar title={t(`Pedido ${order.id}`, `Order ${order.id}`)} onBack={onBack} speakText={currentStatus === "listo" ? t("¡Tu pedido está listo!", "Your order is ready!") : t("Estado del pedido", "Order status")} />
      {changed && (
        <div role="alert" aria-live="assertive" className="vt-slide-down" style={{ background: C.accent, color: C.accentFg, padding: "14px 16px", fontWeight: 800, fontSize: fs(15), textAlign: "center" }}>
          🔔 {t(`Estado actualizado: ${STATUS[currentStatus][s.lang]}`, `Status updated: ${STATUS[currentStatus][s.lang]}`)}
        </div>
      )}
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        {currentStatus === "listo" && (
          <div role="alert" aria-live="assertive" className="vt-pulse"
            style={{ background: STATUS.listo.bg, color: STATUS.listo.fg, border: `3px solid ${STATUS.listo.bd}`, borderRadius: 12, padding: "16px", marginBottom: 18, display: "flex", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
            <span aria-hidden="true" style={{ fontSize: fs(30), flexShrink: 0 }}>🔔</span>
            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
              <p style={{ fontSize: fs(17), fontWeight: 800 }}>{t("¡Tu pedido está listo!", "Your order is ready!")}</p>
              <p style={{ fontSize: fs(16), marginTop: 4 }}>{t("Acércate al comedor para recogerlo.", "Go to the canteen to pick it up.")}</p>
              <p style={{ fontSize: fs(16), marginTop: 8, fontWeight: 700 }}>{t(`Tienes ${TOLERANCE_MIN} minutos.`, `You have ${TOLERANCE_MIN} minutes.`)}</p>
            </div>
          </div>
        )}
        {currentStatus === "entregado" && (
          <div role="status" style={{ background: STATUS.entregado.bg, color: STATUS.entregado.fg, border: `3px solid ${STATUS.entregado.bd}`, borderRadius: 12, padding: 18, marginBottom: 18, textAlign: "center" }}>
            <p style={{ fontSize: fs(30), marginBottom: 8 }} aria-hidden="true">📦</p>
            <p style={{ fontSize: fs(17), fontWeight: 800 }}>{t("Pedido entregado. ¡Buen provecho!", "Order delivered. Enjoy your meal!")}</p>
          </div>
        )}
        {currentStatus === "preparacion" && (
          <div role="status" style={{ background: STATUS.preparacion.bg, color: STATUS.preparacion.fg, border: `3px solid ${STATUS.preparacion.bd}`, borderRadius: 12, padding: "16px", marginBottom: 18, display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: fs(26) }} aria-hidden="true">👨‍🍳</span>
            <p style={{ fontSize: fs(16), fontWeight: 700 }}>{t("Tu pedido está en preparación.", "Your order is being prepared.")}</p>
          </div>
        )}
        <div style={{ border: `2px solid ${C.line}`, borderRadius: 12, padding: 16, background: C.bg2, marginBottom: 18 }}>
          <p style={{ fontSize: fs(15), fontWeight: 800, color: C.text2, marginBottom: 12 }}>{t("Resumen", "Summary")}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {order.items.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <DishPhoto dish={it.dish} size={40} decorative />
                <span style={{ flex: "1 1 140px", fontSize: fs(15), color: C.ink }}>{it.qty}× {dn(it.dish, s.lang)}{it.variant ? ` (${dn(it.variant, s.lang)})` : ""}{it.entrada && it.entrada !== "Sin entrada" ? ` + ${dn(it.entrada, s.lang)}` : ""}</span>
                <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), color: C.ink }}>S/ {(it.price * it.qty).toFixed(2)}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${C.line}`, paddingTop: 10, marginTop: 6 }}>
              <span style={{ fontSize: fs(16), fontWeight: 800, color: C.ink }}>{t("Total", "Total")}</span>
              <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 800, color: C.ink }}>S/ {order.total.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: fs(15), color: C.muted }}>{t("Pago", "Payment")}</span>
              <span style={{ fontSize: fs(15), fontWeight: 700, color: C.ink }}>{payLabel(order.pay, s.lang)}</span>
            </div>
          </div>
        </div>
        <div style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, margin: "0 0 14px" }}>{t("Estado del pedido", "Order status")}</h2>
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {steps.map((step, i) => {
              const st = STATUS[step.key]; const isCurrent = i === currentIdx;
              return (
                <li key={step.key} aria-current={isCurrent ? "step" : undefined} style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: "50%", border: step.done ? `2px solid ${st.bd}` : `2px dashed ${C.line2}`, background: step.done ? st.bg : C.bg, color: step.done ? st.fg : C.muted, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, flexShrink: 0 }}>{step.done ? "✓" : "○"}</div>
                    {i < steps.length - 1 && <div aria-hidden="true" style={{ width: 3, height: 30, background: step.done ? C.accent : C.line }} />}
                  </div>
                  <div style={{ paddingTop: 4, paddingBottom: i < steps.length - 1 ? 18 : 0, minWidth: 0 }}>
                    <p style={{ fontSize: fs(16), color: step.done ? C.ink : C.muted, fontWeight: step.done ? 800 : 600, lineHeight: 1.3 }}>{step.label}</p>
                    {isCurrent ? <StatusBadge status={step.key} /> : <p style={{ fontSize: fs(15), color: C.muted }}>{step.done ? t("Completado", "Completed") : t("Pendiente", "Pending")}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        {currentStatus === "listo" && (
          <div style={{ border: `2px solid ${C.accent}`, borderRadius: 12, padding: 18, marginBottom: 16, textAlign: "center", background: C.accentSoft }}>
            <p style={{ fontSize: fs(15), fontWeight: 700, color: C.accentSoftFg, marginBottom: 12 }}>{t("Tu código QR de retiro", "Your pickup QR code")}</p>
            <button onClick={onShowQR} aria-label={t(`Ampliar QR`, `Enlarge QR`)}
              style={{ minHeight: TAP, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, margin: "0 auto", color: C.accentSoftFg }}>
              <QrIcon />
              <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(16), fontWeight: 800, color: C.accentSoftFg }}>{order.id}</span>
              <span style={{ fontSize: fs(15), color: C.accentSoftFg, textDecoration: "underline" }}>{t("Toca para ampliar", "Tap to enlarge")}</span>
            </button>
          </div>
        )}
        {currentStatus === "listo" && <Btn variant="outline" onClick={onShowNotif}>{t("Simular: 2 min sin recoger", "Simulate: 2 min not picked up")}</Btn>}
      </div>
    </div>
  );
}

function SecondNotifScreen({ orderId, onBack }: { orderId: string; onBack: () => void; }) {
  const { s, t } = useA11y(); const [extended, setExtended] = useState(false);
  const msg = t(`Recordatorio: tu pedido ${orderId} sigue listo.`, `Reminder: order ${orderId} is still ready.`);
  useEffect(() => { if (s.vibration) vibrate([400, 150, 400, 150, 400]); }, [s.vibration]);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Recordatorio", "Reminder")} onBack={onBack} speakText={msg} />
      <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, gap: 18 }} className="phone-scroll">
        <div aria-hidden="true" style={{ fontSize: 52 }}>⏰</div>
        <div role="alert" aria-live="assertive" className="vt-shake" style={{ background: STATUS.pendiente.bg, color: STATUS.pendiente.fg, border: `3px solid ${STATUS.pendiente.bd}`, borderRadius: 14, padding: "22px 18px", textAlign: "center", width: "100%" }}>
          <p style={{ fontSize: fs(17), fontWeight: 800, marginBottom: 10 }}>{t("Recordatorio: tu pedido está esperando.", "Reminder: your order is waiting.")}</p>
          <p style={{ fontSize: fs(16), lineHeight: 1.6 }}>{t("Tu pedido ", "Your order ")}<strong>{orderId}</strong>{t(" continúa listo.", " is still ready.")}</p>
        </div>
        <div role="status" aria-live="polite" style={{ width: "100%" }}>
          {extended && (<p style={{ fontSize: fs(16), fontWeight: 800, color: C.successSoftFg, background: C.successSoft, border: `2px solid ${C.success}`, borderRadius: 12, padding: "14px 16px", textAlign: "center" }}>✓ {t(`Tienes ${EXTRA_MIN} minutos más.`, `${EXTRA_MIN} more minutes.`)}</p>)}
        </div>
        {!extended && <Btn variant="outline" onClick={() => setExtended(true)}>⏱ {t(`Necesito más tiempo (+${EXTRA_MIN} min)`, `Need more time (+${EXTRA_MIN} min)`)}</Btn>}
        <Btn onClick={onBack}>{t("Volver al seguimiento", "Back to tracking")}</Btn>
      </div>
    </div>
  );
}

function QRShowScreen({ order, onBack }: { order: AdminOrder; onBack: () => void; }) {
  const { s, t } = useA11y();
  const qrPattern = useState(() => Array.from({ length: 49 }, () => Math.random() > 0.5))[0];
  const first = order.items[0];
  const summary = first ? `${dn(first.dish, s.lang)}${order.items.length > 1 ? ` +${order.items.length - 1}` : ""}` : "";
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Mostrar al administrador", "Show to staff")} onBack={onBack} speakText={t(`Muestra este código. Pedido ${order.id}.`, `Show this code. Order ${order.id}.`)} />
      <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, gap: 18 }} className="phone-scroll">
        <div style={{ border: `3px solid ${C.accent}`, borderRadius: 16, padding: 26, background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%", maxWidth: 300 }}>
          <div role="img" aria-label={t(`QR del pedido ${order.id}`, `QR code`)}
            style={{ width: 170, height: 170, border: `2px solid ${C.ink}`, borderRadius: 8, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, padding: 8, background: "#fff" }}>
            {qrPattern.map((filled, i) => (<div key={i} style={{ background: filled ? "#111827" : "#fff", borderRadius: 1 }} />))}
          </div>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "JetBrains Mono", fontSize: fs(22), fontWeight: 800, color: C.accent, letterSpacing: 2 }}>{order.id}</p>
            {summary && <p style={{ fontSize: fs(15), color: C.text2, marginTop: 6 }}>{summary}</p>}
            <p style={{ fontSize: fs(15), color: C.muted, marginTop: 4 }}>{t("Pago", "Payment")}: {payLabel(order.pay, s.lang)}</p>
          </div>
        </div>
        <p style={{ fontSize: fs(15), color: C.text2, textAlign: "center", border: `2px solid ${C.line}`, borderRadius: 12, padding: "12px 14px" }}>{t("¿No puedes mostrar el QR? Dile tu número al personal.", "Can't show QR? Tell staff your number.")}</p>
      </div>
    </div>
  );
}

function SettingsSection({ onViewTerms }: { onViewTerms: () => void }) {
  const { s, t, update } = useA11y();
  const sectionTitle: React.CSSProperties = { fontSize: fs(17), fontWeight: 800, color: C.ink, margin: "0 0 12px" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section aria-labelledby="set-title">
        <h2 id="set-title" style={sectionTitle}>{t("Accesibilidad", "Accessibility")}</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Toggle label={t("Modo oscuro", "Dark mode")} desc={t("Reduce el brillo", "Reduces brightness")} checked={s.dark} onChange={(v) => update({ dark: v })} />
          <Toggle label={t("Alto contraste", "High contrast")} desc={t("Bordes más definidos", "Sharper borders")} checked={s.highContrast} onChange={(v) => update({ highContrast: v })} />
          <Toggle label={t("Modo daltonismo", "Colorblind mode")} desc={t("Paleta azul/índigo/rosa. Sin verde ni rojo.", "Blue/indigo/pink palette.")} checked={s.colorblind} onChange={(v) => update({ colorblind: v })} />
          <Toggle label={t("Vibración en avisos", "Vibration alerts")} desc={t("Vibra cuando cambia el estado", "Vibrates on status change")} checked={s.vibration} onChange={(v) => update({ vibration: v })} />
          <div>
            <p style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, marginBottom: 10 }}>{t("Tamaño de texto", "Text size")}</p>
            <Segmented<TextScale> label={t("Tamaño de texto", "Text size")} value={s.textScale} options={[{ value: 1, label: t("Normal", "Normal") }, { value: 1.25, label: t("Grande", "Large") }, { value: 1.5, label: t("Muy grande", "Extra large") }]} onChange={(v) => update({ textScale: v })} />
          </div>
          <div>
            <p style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, marginBottom: 10 }}>{t("Idioma", "Language")}</p>
            <Segmented<Lang> label={t("Idioma", "Language")} value={s.lang} options={[{ value: "es", label: "Español" }, { value: "en", label: "English" }]} onChange={(v) => update({ lang: v })} />
          </div>
          <div>
            <p style={{ fontSize: fs(16), fontWeight: 800, color: C.text2, marginBottom: 10 }}>{t("Velocidad de lectura", "Reading speed")}</p>
            <Segmented<number> label={t("Velocidad de voz", "Voice speed")} value={s.speechRate} options={[{ value: 0.75, label: "0.75×" }, { value: 1, label: "1×" }, { value: 1.25, label: "1.25×" }, { value: 1.5, label: "1.5×" }]} onChange={(v) => update({ speechRate: v })} />
          </div>
          <Toggle label={t("Leer en voz alta", "Read aloud")} desc={t("Toca cualquier texto para escucharlo.", "Tap any text to hear it.")} checked={s.readAloud} onChange={(v) => update({ readAloud: v })} />
          <Toggle label={t("Asistente de voz", "Voice assistant")}  desc={t("Muestra el botón de voz junto al buscador.", "Shows the voice button next to search.")}  checked={s.voiceAssistant}  onChange={(v) => update({ voiceAssistant: v })} />
        </div>
      </section>
      <section>
        <h2 style={sectionTitle}>{t("Términos y condiciones", "Terms and conditions")}</h2>
        <Btn variant="outline" onClick={onViewTerms}>{t("Ver términos y condiciones", "View terms and conditions")}</Btn>
      </section>
    </div>
  );
}

function ProfileScreen({ currentUser, onNavigate, onLogout }: { currentUser: User | null; onNavigate: (s: Screen) => void; onLogout: () => void; }) {
  const { t } = useA11y();
  const [showTerms, setShowTerms] = useState(false);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Ajustes", "Settings")} />
      <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 28 }} className="phone-scroll">
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div aria-hidden="true" style={{ width: 60, height: 60, borderRadius: "50%", border: `2px solid ${C.accent}`, background: C.accentSoft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }}>👤</div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink }}>{currentUser?.name || "Usuario"}</p>
            <p style={{ fontSize: fs(15), color: C.muted, wordBreak: "break-word" }}>{currentUser?.email}</p>
          </div>
        </div>
        <SettingsSection onViewTerms={() => setShowTerms(true)} />
        <Btn variant="outline" onClick={onLogout}>{t("Cerrar sesión", "Log out")}</Btn>
      </div>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      <BottomNav active="profile" onNavigate={onNavigate} />
    </div>
  );
}

function AdminLoginScreen({ onLogin, onUserSwitch }: { onLogin: () => void; onUserSwitch: () => void; }) {
  const { t } = useA11y();
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "auto" }} className="phone-scroll">
      <div style={{ background: "var(--header-grad)", padding: "40px 24px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, borderBottom: `4px solid ${C.accent}` }}>
        <div style={{ width: 68, height: 68, border: `2px solid ${C.accent}`, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: fs(30), background: "rgba(0,0,0,0.15)" }}>⚙️</div>
        <span style={{ color: "#ffffff", fontSize: fs(20), fontWeight: 800 }}>Vitute Admin</span>
        <span style={{ color: "#e2e8f0", fontSize: fs(15) }}>{t("Panel de administración", "Admin panel")}</span>
      </div>
      <div style={{ flex: 1, padding: "28px 20px", display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Input label={t("Usuario", "Username")} placeholder="admin@vitute" />
          <Input label={t("Contraseña", "Password")} type="password" placeholder="••••••••" />
        </div>
        <Btn onClick={onLogin}>{t("Iniciar sesión", "Log in")}</Btn>
        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 16, textAlign: "center" }}>
          <button onClick={onUserSwitch} style={{ minHeight: 48, fontSize: fs(15), color: C.accent, background: "none", border: "none", cursor: "pointer", textDecoration: "underline", fontWeight: 700 }}>← {t("Volver a login de usuario", "Back to user login")}</button>
        </div>
      </div>
    </div>
  );
}

function AdminNav({ active, onNavigate }: { active: string; onNavigate: (s: Screen) => void; }) {
  const { t } = useA11y();
  const items = [
    { key: "dashboard", label: t("Inicio", "Home"), icon: "🏠", screen: "admin-dashboard" as Screen },
    { key: "orders", label: t("Pedidos", "Orders"), icon: "📋", screen: "admin-orders" as Screen },
    { key: "menus", label: t("Menús", "Menus"), icon: "🍽️", screen: "admin-menus" as Screen },
    { key: "sales", label: t("Ventas", "Sales"), icon: "💰", screen: "admin-sales" as Screen },
    { key: "settings", label: t("Ajustes", "Settings"), icon: "⚙️", screen: "admin-settings" as Screen },
  ];
  return (
    <div role="navigation" aria-label={t("Navegación admin", "Admin navigation")} style={{ borderTop: `1.5px solid ${C.line}`, display: "flex", background: C.bg, flexShrink: 0 }}>
      {items.map((item) => (
        <button key={item.key} onClick={() => onNavigate(item.screen)} aria-current={active === item.key ? "page" : undefined} aria-label={item.label}
          style={{ flex: 1, minHeight: 68, padding: "10px 4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, background: "none", border: "none", boxShadow: active === item.key ? `inset 0 4px 0 0 ${C.accent}` : "none", cursor: "pointer", color: active === item.key ? C.accent : C.muted, fontSize: fs(13), fontWeight: active === item.key ? 800 : 600 }}>
          <span aria-hidden="true" style={{ fontSize: fs(18) }}>{item.icon}</span><span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

function AdminDashboard({ adminOrders, onNavigate }: { adminOrders: AdminOrder[]; onNavigate: (s: Screen) => void; }) {
  const { s, t } = useA11y();
  const stats = [
    { label: t("Pendientes", "Pending"), value: adminOrders.filter((o) => o.status === "Pendiente").length, status: "pendiente" as OrderStatus },
    { label: t("En preparación", "Preparing"), value: adminOrders.filter((o) => o.status === "Preparación").length, status: "preparacion" as OrderStatus },
    { label: t("Listos", "Ready"), value: adminOrders.filter((o) => o.status === "Listo").length, status: "listo" as OrderStatus },
    { label: t("Entregados", "Delivered"), value: adminOrders.filter((o) => o.status === "Entregado").length, status: "entregado" as OrderStatus },
  ];
  const efectivoTotal = adminOrders.filter((o) => normalizePay(o.pay) === "efectivo").reduce((sum, o) => sum + o.total, 0);
  const yapeTotal = adminOrders.filter((o) => normalizePay(o.pay) === "yape").reduce((sum, o) => sum + o.total, 0);
  const plinTotal = adminOrders.filter((o) => normalizePay(o.pay) === "plin").reduce((sum, o) => sum + o.total, 0);
  const sales = [
    { method: t("Efectivo", "Cash"), amount: efectivoTotal },
    { method: "Yape", amount: yapeTotal },
    { method: "Plin", amount: plinTotal },
  ];
  const total = efectivoTotal + yapeTotal + plinTotal;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ padding: "14px 16px 12px", borderBottom: `1.5px solid ${C.line}`, flexShrink: 0, background: "var(--header-grad)", color: "#ffffff" }}>
        <p style={{ fontSize: fs(15), color: "#cbd5e1" }}>{t("Panel", "Dashboard")} · {todayFull(s.lang)}</p>
        <h1 style={{ fontSize: fs(18), fontWeight: 800, color: "#ffffff" }}>Vitute Admin</h1>
      </div>
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <p style={{ fontSize: fs(15), fontWeight: 700, color: C.text2, marginBottom: 12 }}>{t("Pedidos del día", "Today's orders")}</p>
        <div className="vt-stats" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 22 }}>
          {stats.map((st) => { const meta = STATUS[st.status]; return (
            <div key={st.label} style={{ border: `2px solid ${meta.bd}`, borderRadius: 12, padding: "16px 16px", background: meta.bg }}>
              <p style={{ fontSize: fs(30), fontWeight: 800, fontFamily: "JetBrains Mono", color: meta.fg, lineHeight: 1 }}>{st.value}</p>
              <p style={{ fontSize: fs(15), fontWeight: 700, color: meta.fg, marginTop: 6, lineHeight: 1.3 }}><span aria-hidden="true">{meta.icon}</span> {st.label}</p>
            </div>
          );})}
        </div>
        <p style={{ fontSize: fs(15), fontWeight: 700, color: C.text2, marginBottom: 12 }}>{t("Ventas del día", "Today's sales")}</p>
        <div style={{ border: `1.5px solid ${C.line}`, borderRadius: 12, overflow: "hidden", marginBottom: 18 }}>
          {sales.map((x, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", borderBottom: i < sales.length - 1 ? `1px solid ${C.line}` : "none", background: C.bg, gap: 10 }}>
              <span style={{ fontSize: fs(15), color: C.text2 }}>{x.method}</span>
              <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 500 }}>S/ {x.amount.toFixed(2)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: C.accent, color: "#ffffff", gap: 10 }}>
            <span style={{ fontSize: fs(15), fontWeight: 700 }}>{t("Total", "Total")}</span>
            <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 700 }}>S/ {total.toFixed(2)}</span>
          </div>
        </div>
        {adminOrders.length === 0 && (<p style={{ fontSize: fs(15), color: C.muted, textAlign: "center", marginBottom: 16, fontStyle: "italic" }}>{t("Aún no hay pedidos hoy. Cuando los usuarios pidan, aparecerán aquí.", "No orders yet today. Users' orders will appear here.")}</p>)}
        <p style={{ fontSize: fs(15), fontWeight: 700, color: C.text2, marginBottom: 12 }}>{t("Acciones rápidas", "Quick actions")}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Btn onClick={() => onNavigate("admin-qr-scan")}>📷 {t("Escanear código QR", "Scan QR code")}</Btn>
          <Btn variant="outline" onClick={() => onNavigate("admin-orders")}>{t("Ver lista de pedidos", "View orders list")}</Btn>
        </div>
      </div>
      <AdminNav active="dashboard" onNavigate={onNavigate} />
    </div>
  );
}

function EditDishModal({ item, onSave, onClose }: { item: MenuItem; onSave: (updated: MenuItem) => void; onClose: () => void; }) {
  const { t } = useA11y();
  const [name, setName] = useState(item.dish); const [price, setPrice] = useState(item.price.toFixed(2)); const [error, setError] = useState("");
  const handleSave = () => { const parsed = parseFloat(price); if (!name.trim()) { setError(t("Nombre requerido.", "Name required.")); return; } if (isNaN(parsed) || parsed <= 0) { setError(t("Precio debe ser > 0.", "Price must be > 0.")); return; } onSave({ ...item, dish: name.trim(), price: parsed }); };
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "flex-end", zIndex: 100 }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t("Editar plato", "Edit dish")} style={{ background: C.bg, borderRadius: "16px 16px 0 0", padding: 22, width: "100%", display: "flex", flexDirection: "column", gap: 16 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink }}>{t("Editar plato", "Edit dish")}</p>
          <button onClick={onClose} aria-label={t("Cerrar", "Close")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: fs(20), color: C.muted, minWidth: 48, minHeight: 48 }}>✕</button>
        </div>
        <Input label={t("Nombre", "Name")} value={name} onChange={setName} placeholder={t("Nombre", "Name")} />
        <Input label={t("Precio (S/)", "Price (S/)")} type="number" min="0.01" value={price} onChange={(v) => { setPrice(v); setError(""); }} placeholder="0.00" error={error} />
        <div style={{ display: "flex", gap: 12 }}>
          <Btn variant="outline" onClick={onClose} fullWidth>{t("Cancelar", "Cancel")}</Btn>
          <Btn onClick={handleSave} fullWidth>{t("Guardar", "Save")}</Btn>
        </div>
      </div>
    </div>
  );
}

function AddDishModal({ onAdd, onClose }: { onAdd: (dish: string, price: number) => void; onClose: () => void; }) {
  const { t } = useA11y();
  const [name, setName] = useState(""); const [price, setPrice] = useState(""); const [error, setError] = useState("");
  const handleAdd = () => { const parsed = parseFloat(price); if (!name.trim()) { setError(t("Nombre requerido.", "Name required.")); return; } if (isNaN(parsed) || parsed <= 0) { setError(t("Precio debe ser > 0.", "Price must be > 0.")); return; } onAdd(name.trim(), parsed); };
  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "flex-end", zIndex: 100 }} onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t("Añadir plato", "Add dish")} style={{ background: C.bg, borderRadius: "16px 16px 0 0", padding: 22, width: "100%", display: "flex", flexDirection: "column", gap: 16 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ fontSize: fs(17), fontWeight: 800, color: C.ink }}>{t("Añadir plato", "Add dish")}</p>
          <button onClick={onClose} aria-label={t("Cerrar", "Close")} style={{ background: "none", border: "none", cursor: "pointer", fontSize: fs(20), color: C.muted, minWidth: 48, minHeight: 48 }}>✕</button>
        </div>
        <Input label={t("Nombre", "Name")} value={name} onChange={(v) => { setName(v); setError(""); }} placeholder={t("Nombre", "Name")} />
        <Input label={t("Precio (S/)", "Price (S/)")} type="number" min="0.01" value={price} onChange={(v) => { setPrice(v); setError(""); }} placeholder="0.00" error={error} />
        <div style={{ display: "flex", gap: 12 }}>
          <Btn variant="outline" onClick={onClose} fullWidth>{t("Cancelar", "Cancel")}</Btn>
          <Btn onClick={handleAdd} fullWidth>{t("Añadir", "Add")}</Btn>
        </div>
      </div>
    </div>
  );
}

function AdminMenus({ menus, onUpdateMenus, entradas, onUpdateEntradas, categoryOrder, onUpdateCategoryOrder, onNavigate }: {
  menus: MenusState; onUpdateMenus: (m: MenusState) => void; entradas: EntradasState; onUpdateEntradas: (e: EntradasState) => void;
  categoryOrder: Category[]; onUpdateCategoryOrder: (o: Category[]) => void; onNavigate: (s: Screen) => void;
}) {
  const { s, t } = useA11y();
  const [activeTab, setActiveTab] = useState<Category>("ejecutivo");
  const [editingItem, setEditingItem] = useState<{ index: number; item: MenuItem } | null>(null);
  const [showAddDish, setShowAddDish] = useState(false);
  const [newEntrada, setNewEntrada] = useState("");
  const cat = CATEGORIES.find((c) => c.id === activeTab)!;
  const items = menus[activeTab];
  const toggleDisabled = (index: number) => { onUpdateMenus({ ...menus, [activeTab]: items.map((item, i) => i === index ? { ...item, disabled: !item.disabled } : item) }); };
  const saveEdit = (updated: MenuItem) => { if (editingItem === null) return; onUpdateMenus({ ...menus, [activeTab]: items.map((item, i) => i === editingItem.index ? updated : item) }); setEditingItem(null); };
  const addNewDish = (dish: string, price: number) => { onUpdateMenus({ ...menus, [activeTab]: [...items, { dish, price }] }); setShowAddDish(false); };
  const addEntrada = () => { const v = newEntrada.trim(); if (v && !entradas.some((e) => e.name === v)) { onUpdateEntradas([...entradas, { name: v, active: true }]); setNewEntrada(""); } };
  const removeEntrada = (name: string) => onUpdateEntradas(entradas.filter((x) => x.name !== name));
  const toggleEntrada = (name: string) => onUpdateEntradas(entradas.map((e) => e.name === name ? { ...e, active: !e.active } : e));
  const moveCategory = (idx: number, dir: -1 | 1) => { const newOrder = [...categoryOrder]; const target = idx + dir; if (target < 0 || target >= newOrder.length) return; [newOrder[idx], newOrder[target]] = [newOrder[target], newOrder[idx]]; onUpdateCategoryOrder(newOrder); };
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
      <TopBar title={t("Gestión de menús", "Menu management")} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <details style={{ marginBottom: 16, padding: 14, border: `2px solid ${C.line2}`, borderRadius: 12, background: C.bg2 }}>
          <summary style={{ cursor: "pointer", fontWeight: 800, fontSize: fs(16), color: C.ink, padding: "4px 0" }}>↕ {t("Reordenar categorías", "Reorder categories")}</summary>
          <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0", display: "flex", flexDirection: "column", gap: 8 }}>
            {categoryOrder.map((catId, i) => (
              <li key={catId} style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, background: C.bg, border: `1.5px solid ${C.line}`, borderRadius: 10 }}>
                <span style={{ flex: 1, fontSize: fs(15), fontWeight: 700, color: C.ink }}>{i + 1}. {catName(catId, s.lang)}</span>
                <button onClick={() => moveCategory(i, -1)} disabled={i === 0} aria-label={t(`Subir`, `Move up`)} style={{ minWidth: 48, minHeight: 48, border: `2px solid ${C.line2}`, borderRadius: 10, background: C.bg, color: C.text2, fontSize: fs(18), fontWeight: 800, cursor: i === 0 ? "not-allowed" : "pointer", opacity: i === 0 ? 0.4 : 1 }}>↑</button>
                <button onClick={() => moveCategory(i, 1)} disabled={i === categoryOrder.length - 1} aria-label={t(`Bajar`, `Move down`)} style={{ minWidth: 48, minHeight: 48, border: `2px solid ${C.line2}`, borderRadius: 10, background: C.bg, color: C.text2, fontSize: fs(18), fontWeight: 800, cursor: i === categoryOrder.length - 1 ? "not-allowed" : "pointer", opacity: i === categoryOrder.length - 1 ? 0.4 : 1 }}>↓</button>
              </li>
            ))}
          </ul>
        </details>
        <section style={{ marginBottom: 20, padding: 16, border: `2px solid ${C.accent}`, borderRadius: 12, background: C.accentSoft }}>
          <h2 style={{ fontSize: fs(16), fontWeight: 800, color: C.accentSoftFg, margin: "0 0 6px" }}>{t("Entradas generales", "General starters")}</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 12px", display: "flex", flexDirection: "column", gap: 8 }}>
            {entradas.map((e) => (
              <li key={e.name} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ flex: "1 1 120px", minWidth: 0, fontSize: fs(15), color: C.ink, padding: "10px 12px", background: C.bg, border: `1.5px solid ${e.active ? C.success : C.line2}`, borderRadius: 8, textDecoration: e.active ? "none" : "line-through", opacity: e.active ? 1 : 0.7 }}>{e.name}</span>
                <button onClick={() => toggleEntrada(e.name)} aria-pressed={e.active} aria-label={t(`${e.active ? "Desactivar" : "Activar"} ${e.name}`, `${e.active ? "Deactivate" : "Activate"} ${e.name}`)}
                  style={{ minHeight: 48, minWidth: 48, padding: "0 12px", border: `2px solid ${e.active ? C.success : C.danger}`, borderRadius: 8, background: e.active ? C.success : C.danger, color: "#ffffff", fontSize: fs(14), fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                  {e.active ? `✓ ${t("Activa", "Active")}` : `✕ ${t("Inactiva", "Inactive")}`}
                </button>
                <button onClick={() => removeEntrada(e.name)} aria-label={t(`Eliminar`, `Delete`)} style={{ minWidth: 48, minHeight: 48, border: `2px solid ${C.line2}`, borderRadius: 8, background: C.bg, color: C.text2, fontSize: fs(16), cursor: "pointer" }}>🗑</button>
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input value={newEntrada} onChange={(ev) => setNewEntrada(ev.target.value)} placeholder={t("Nueva entrada", "New starter")} onKeyDown={(ev) => { if (ev.key === "Enter") addEntrada(); }}
              style={{ flex: "1 1 140px", minHeight: 48, padding: "10px 12px", border: `2px solid ${C.line2}`, borderRadius: 8, fontSize: fs(15), background: C.bg }} />
            <Btn onClick={addEntrada} fullWidth={false}>+ {t("Añadir", "Add")}</Btn>
          </div>
        </section>
        <div style={{ display: "flex", overflowX: "auto", gap: 8, marginBottom: 14, paddingBottom: 6 }}>
          {categoryOrder.map((catId) => (
            <button key={catId} onClick={() => setActiveTab(catId)} aria-pressed={activeTab === catId}
              style={{ minHeight: 48, padding: "8px 14px", borderRadius: 8, border: `1.5px solid ${activeTab === catId ? C.accent : C.line}`, background: activeTab === catId ? C.accent : C.bg, color: activeTab === catId ? "#ffffff" : C.text2, fontSize: fs(15), fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}>
              {catName(catId, s.lang)}
            </button>
          ))}
        </div>
        <Btn onClick={() => setShowAddDish(true)}>➕ {t("Añadir plato a", "Add dish to")} {catName(activeTab, s.lang)}</Btn>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 14 }}>
          {items.length === 0 && <p style={{ fontSize: fs(15), color: C.muted, textAlign: "center", padding: "20px 0" }}>{t("No hay platos en esta categoría.", "No dishes in this category.")}</p>}
          {items.map((item, i) => (
            <div key={i} style={{ border: `2px ${item.disabled ? "dashed" : "solid"} ${item.disabled ? C.line2 : C.line}`, borderRadius: 12, padding: 16, background: item.disabled ? C.bg2 : C.bg }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                  <p style={{ fontSize: fs(15), fontWeight: 700, color: C.ink, lineHeight: 1.3 }}>{item.dish}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 600, color: C.text2 }}>S/ {item.price.toFixed(2)}</span>
                    {item.disabled && <Badge color="danger">{t("DESACTIVADO", "DISABLED")}</Badge>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
                  <button onClick={() => setEditingItem({ index: i, item })} aria-label={t(`Editar`, `Edit`)} style={{ fontSize: fs(15), minHeight: 48, minWidth: 48, padding: "6px 14px", border: `1.5px solid ${C.accent}`, borderRadius: 8, background: C.bg, cursor: "pointer", color: C.accent, fontWeight: 700 }}>{t("Editar", "Edit")}</button>
                  <button onClick={() => toggleDisabled(i)} aria-label={t(`${item.disabled ? "Activar" : "Desactivar"}`, `${item.disabled ? "Activate" : "Deactivate"}`)}
                    style={{ fontSize: fs(15), minHeight: 48, minWidth: 48, padding: "6px 14px", border: `2px solid ${item.disabled ? C.success : C.danger}`, borderRadius: 8, background: item.disabled ? C.success : C.danger, cursor: "pointer", color: "#ffffff", fontWeight: 800, display: "flex", alignItems: "center", gap: 4 }}>
                    {item.disabled ? `✓ ${t("Activar", "Activate")}` : `✕ ${t("Desactivar", "Deactivate")}`}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {editingItem && <EditDishModal item={editingItem.item} onSave={saveEdit} onClose={() => setEditingItem(null)} />}
      {showAddDish && <AddDishModal onAdd={addNewDish} onClose={() => setShowAddDish(false)} />}
      <AdminNav active="menus" onNavigate={onNavigate} />
    </div>
  );
}

function AdminOrders({ orders, onAdvance, onNavigate }: { orders: AdminOrder[]; onAdvance: (id: string) => void; onNavigate: (s: Screen) => void; }) {
  const { s, t } = useA11y();
  const nextLabel: Record<string, string> = { Pendiente: `→ ${t("En preparación", "Preparing")}`, Preparación: `→ ${t("Marcar como listo", "Mark as ready")}`, Listo: `✓ ${t("Marcar entregado", "Mark as delivered")}` };
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Gestión de pedidos", "Order management")} rightAction={<button onClick={() => onNavigate("admin-qr-scan")} aria-label={t("Escanear QR", "Scan QR")} style={{ background: "none", border: `1.5px solid ${C.line2}`, borderRadius: 8, minHeight: 48, minWidth: 48, padding: "6px 12px", fontSize: fs(15), fontWeight: 600, cursor: "pointer", color: C.text2 }}>📷 QR</button>} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        {orders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, color: C.muted }}>
            <span style={{ fontSize: fs(48) }} aria-hidden="true">📋</span>
            <p style={{ fontSize: fs(16), fontWeight: 700 }}>{t("No hay pedidos aún.", "No orders yet.")}</p>
            <p style={{ fontSize: fs(15), textAlign: "center", maxWidth: 260 }}>{t("Los pedidos aparecerán cuando los usuarios confirmen.", "Orders will appear when users confirm.")}</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {orders.map((order) => {
              const sk = mapStatus(order.status); const isListo = order.status === "Listo";
              return (
                <div key={order.id} style={{ border: `1.5px solid ${C.line}`, borderRadius: 12, padding: 16, background: C.bg }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 600, color: C.ink }}>{order.id}</span>
                    <StatusBadge status={sk} />
                  </div>
                  <p style={{ fontSize: fs(15), fontWeight: 700, color: C.ink }}>{order.user}</p>
                  <p style={{ fontSize: fs(13), color: C.muted, marginTop: 2, wordBreak: "break-all" }}>{order.email}</p>
                  <p style={{ fontSize: fs(15), color: C.muted, marginTop: 6 }}>{order.menu} · {order.entrada} · {payLabel(order.pay, s.lang)} · S/ {order.total.toFixed(2)}</p>
                  {order.status !== "Entregado" && (
                    <button onClick={() => onAdvance(order.id)}
                      style={{ marginTop: 12, width: "100%", minHeight: 52, padding: "10px", border: `2px solid ${isListo ? C.success : C.accent}`, borderRadius: 8, background: isListo ? C.success : C.accentSoft, color: isListo ? "#ffffff" : C.accentSoftFg, fontSize: fs(15), fontWeight: 800, cursor: "pointer" }}>
                      {nextLabel[order.status]}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <AdminNav active="orders" onNavigate={onNavigate} />
    </div>
  );
}

function AdminQRScan({ onBack }: { onBack: () => void; }) {
  const { t } = useA11y();
  const [scanned, setScanned] = useState(false); const [delivered, setDelivered] = useState(false);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Escanear código QR", "Scan QR code")} onBack={onBack} />
      <div style={{ flex: 1, overflow: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 18 }} className="phone-scroll">
        {delivered ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
            <div style={{ width: 68, height: 68, borderRadius: "50%", background: C.success, display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", fontSize: fs(30) }}>✓</div>
            <p style={{ fontSize: fs(16), fontWeight: 800, color: C.ink, textAlign: "center" }}>{t("Pedido entregado correctamente.", "Order delivered successfully.")}</p>
            <Btn onClick={() => { setScanned(false); setDelivered(false); }}>{t("Escanear otro", "Scan another")}</Btn>
          </div>
        ) : !scanned ? (
          <>
            <p style={{ fontSize: fs(15), color: C.muted, textAlign: "center" }}>{t("Apunta la cámara al código QR", "Point the camera at the QR code")}</p>
            <div style={{ border: `2px dashed ${C.line2}`, borderRadius: 16, height: 240, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, background: C.bg2 }}>
              <span style={{ fontSize: fs(44) }}>📷</span>
              <p style={{ fontSize: fs(15), color: C.muted }}>{t("Visor de cámara", "Camera view")}</p>
            </div>
            <Btn onClick={() => setScanned(true)}>{t("Simular escaneo", "Simulate scan")}</Btn>
          </>
        ) : (
          <>
            <div style={{ border: `2px solid ${C.accent}`, borderRadius: 14, padding: 18, background: C.accentSoft }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", fontSize: fs(18) }}>✓</div>
                <div>
                  <p style={{ fontSize: fs(15), fontWeight: 700, color: C.accentSoftFg }}>{t("Pedido validado", "Order validated")}</p>
                  <p style={{ fontSize: fs(14), color: C.accentSoftFg, opacity: 0.85 }}>{t("Información verificada", "Information verified")}</p>
                </div>
              </div>
              {[[t("Usuario", "User"), "Valeria Quispe"], [t("Pedido", "Order"), "VT-12345"], [t("Pago", "Payment"), "Yape"]].map(([label, value]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${C.line}`, gap: 10 }}>
                  <span style={{ fontSize: fs(15), color: C.accentSoftFg, opacity: 0.85 }}>{label}</span>
                  <span style={{ fontSize: fs(15), fontWeight: 600, color: C.accentSoftFg }}>{value}</span>
                </div>
              ))}
            </div>
            <Btn onClick={() => setDelivered(true)}>✓ {t("Confirmar entrega", "Confirm delivery")}</Btn>
            <Btn variant="outline" onClick={() => setScanned(false)}>{t("Cancelar", "Cancel")}</Btn>
          </>
        )}
      </div>
    </div>
  );
}

function AdminSales({ adminOrders, onNavigate }: { adminOrders: AdminOrder[]; onNavigate: (s: Screen) => void; }) {
  const { t } = useA11y();
  const [filter, setFilter] = useState<"today" | "week" | "month">("today");
  const real = {
    efectivo: adminOrders.filter((o) => normalizePay(o.pay) === "efectivo").reduce((sum, o) => sum + o.total, 0),
    yape: adminOrders.filter((o) => normalizePay(o.pay) === "yape").reduce((sum, o) => sum + o.total, 0),
    plin: adminOrders.filter((o) => normalizePay(o.pay) === "plin").reduce((sum, o) => sum + o.total, 0),
    orders: adminOrders.length,
  };
  const mult = filter === "today" ? 1 : filter === "week" ? 6 : 25;
  const data = { efectivo: real.efectivo * mult, yape: real.yape * mult, plin: real.plin * mult, orders: real.orders * mult };
  const total = data.efectivo + data.yape + data.plin;
  const filterLabel = (f: "today" | "week" | "month") => f === "today" ? t("Hoy", "Today") : f === "week" ? t("Semana", "Week") : t("Mes", "Month");
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Registro de ventas", "Sales log")} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
          {(["today", "week", "month"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} style={{ flex: "1 1 80px", minHeight: 52, padding: "10px 0", border: `2px solid ${filter === f ? C.accent : C.line}`, borderRadius: 8, background: filter === f ? C.accent : C.bg, color: filter === f ? "#ffffff" : C.text2, fontSize: fs(15), fontWeight: 700, cursor: "pointer" }}>{filterLabel(f)}</button>
          ))}
        </div>
        <div style={{ background: "var(--brand-grad)", color: "#ffffff", borderRadius: 14, padding: "22px 20px", marginBottom: 18, textAlign: "center" }}>
          <p style={{ fontSize: fs(15), color: "#ffffff", opacity: 0.9 }}>{t("Total de ventas", "Total sales")}</p>
          <p style={{ fontFamily: "JetBrains Mono", fontSize: fs(32), fontWeight: 800, marginTop: 6 }}>S/ {total.toFixed(2)}</p>
          <p style={{ fontSize: fs(15), color: "#ffffff", opacity: 0.9, marginTop: 6 }}>{data.orders} {t("pedidos", "orders")}</p>
        </div>
        <div style={{ border: `1.5px solid ${C.line}`, borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
          {[{ method: `💵 ${t("Efectivo", "Cash")}`, amount: data.efectivo }, { method: "📱 Yape", amount: data.yape }, { method: "💳 Plin", amount: data.plin }].map((x, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: i < 2 ? `1px solid ${C.line}` : "none", background: C.bg, gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: fs(15), fontWeight: 600, color: C.ink }}>{x.method}</p>
                <div style={{ height: 6, width: 100, background: C.bg3, borderRadius: 3, marginTop: 6, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${total > 0 ? (x.amount / total) * 100 : 0}%`, background: C.accent, borderRadius: 3 }} />
                </div>
              </div>
              <span style={{ fontFamily: "JetBrains Mono", fontSize: fs(15), fontWeight: 600 }}>S/ {x.amount.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
      <AdminNav active="sales" onNavigate={onNavigate} />
    </div>
  );
}

function AdminSettingsScreen({ onNavigate }: { onNavigate: (s: Screen) => void; }) {
  const { t } = useA11y();
  const [showTerms, setShowTerms] = useState(false);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <TopBar title={t("Ajustes", "Settings")} />
      <div style={{ flex: 1, overflow: "auto", padding: 16 }} className="phone-scroll">
        <SettingsSection onViewTerms={() => setShowTerms(true)} />
      </div>
      {showTerms && <TermsModal onClose={() => setShowTerms(false)} />}
      <AdminNav active="settings" onNavigate={onNavigate} />
    </div>
  );
}

// ── RoleSelector SIN QuickSettings ──
function RoleSelector({ onSelect }: { onSelect: (role: "user" | "admin") => void; }) {
  const { t } = useA11y();
  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: C.page, color: C.ink }}>
      <div style={{ maxWidth: 480, width: "100%", textAlign: "center" }}>
        <div style={{ marginBottom: 36 }}>
          <div style={{ width: 80, height: 80, background: "var(--brand-grad)", borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: fs(40), margin: "0 auto 18px", boxShadow: "0 8px 24px rgba(0,0,0,0.15)" }}>🍽️</div>
          <h1 style={{ fontSize: fs(30), fontWeight: 800, color: C.ink, letterSpacing: -0.5 }}>Vitute</h1>
        </div>
        <p style={{ fontSize: fs(16), color: C.text2, marginBottom: 22, fontWeight: 600 }}>{t("Selecciona un flujo:", "Select a flow:")}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 16 }}>
          <button onClick={() => onSelect("user")} style={{ padding: "32px 16px", border: `2px solid ${C.accent}`, borderRadius: 16, background: C.accentSoft, cursor: "pointer", textAlign: "center" }}>
            <div style={{ fontSize: fs(42), marginBottom: 12 }}>👤</div>
            <p style={{ fontSize: fs(17), fontWeight: 800, color: C.accentSoftFg }}>{t("Usuario", "User")}</p>
            <p style={{ fontSize: fs(15), color: C.accentSoftFg, marginTop: 6, opacity: 0.85 }}>{t("Realizar pedidos", "Place orders")}</p>
          </button>
          <button onClick={() => onSelect("admin")} style={{ padding: "32px 16px", border: `2px solid ${C.line2}`, borderRadius: 16, background: "var(--header-grad)", cursor: "pointer", textAlign: "center" }}>
            <div style={{ fontSize: fs(42), marginBottom: 12 }}>⚙️</div>
            <p style={{ fontSize: fs(17), fontWeight: 800, color: "#ffffff" }}>{t("Administrador", "Admin")}</p>
            <p style={{ fontSize: fs(15), color: "#cbd5e1", marginTop: 6 }}>{t("Gestionar", "Manage")}</p>
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [screen, setScreen] = useState<Screen | "selector">("selector");
  const [menus, setMenus] = useState<MenusState>(INITIAL_MENUS);
  const [entradas, setEntradas] = useState<EntradasState>(DEFAULT_ENTRADAS);
  const [categoryOrder, setCategoryOrder] = useState<Category[]>(["economico", "universitario", "ejecutivo", "especial", "carta"]);
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [order, setOrder] = useState<OrderState>(EMPTY_ORDER);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState<Record<string, boolean>>({});
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<AdminOrder | null>(null);
  const [showOrderSuccess, setShowOrderSuccess] = useState(false);
  const [showTermsAcceptModal, setShowTermsAcceptModal] = useState(false);
  const [pushNotif, setPushNotif] = useState<{ orderId: string; newStatus: AdminOrderStatus } | null>(null);
  const [searchHistoryByUser, setSearchHistoryByUser] = useState<Record<string, string[]>>({});
  const orderCounterRef = useRef(12350);
  const [voiceTrigger, setVoiceTrigger] = useState(0);

  const prevStatusesRef = useRef<Record<string, AdminOrderStatus>>({});
  const pendingNotifsRef = useRef<Record<string, { orderId: string; newStatus: AdminOrderStatus }[]>>({});

  const nav = (s: Screen) => setScreen(s);
  const update = (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch }));
  const speakFn = (text: string) => speak(text, settings.lang, settings.speechRate);
  const nextOrderNumber = () => { orderCounterRef.current += 1; return "VT-" + orderCounterRef.current; };
  const a11y: A11y = { s: settings, t: (es, en) => (settings.lang === "es" ? es : en), say: speakFn, update };

  useEffect(() => {
    adminOrders.forEach((o) => {
      const prev = prevStatusesRef.current[o.id];
      if (prev && prev !== o.status) {
        const email = o.email.toLowerCase();
        if (!pendingNotifsRef.current[email]) pendingNotifsRef.current[email] = [];
        pendingNotifsRef.current[email].push({ orderId: o.id, newStatus: o.status });
      }
      prevStatusesRef.current[o.id] = o.status;
    });
  }, [adminOrders]);

  useEffect(() => {
    if (!settings.readAloud && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, [settings.readAloud]);

  useEffect(() => {
    if (screen === "selector") return;
    const timer = setTimeout(() => {
      const main = document.querySelector(".vt main") as HTMLElement | null;
      const h1 = main?.querySelector("h1");
      if (h1) (h1 as HTMLElement).focus?.();
      if (settings.readAloud && main) { const text = cleanForSpeech(main).slice(0, 1200); if (text) speak(text, settings.lang, settings.speechRate); }
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [screen]);

  useEffect(() => {
    if (!settings.readAloud) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null; if (!target) return;
      if (target.closest("button, input, select, textarea, label, a, [role='button'], [role='switch'], [role='radio'], [role='checkbox'], [role='link'], [contenteditable='true'], [data-no-read]")) return;
      const dataBlock = target.closest("[data-read-block]") as HTMLElement | null;
      const textBlock = dataBlock || (target.closest("p, h1, h2, h3, h4, h5, li") as HTMLElement | null);
      if (!textBlock) return;
      const text = cleanForSpeech(textBlock); if (!text || text.length < 3) return;
      speak(text, settings.lang, settings.speechRate);
      textBlock.classList.remove("vt-read-hl"); void textBlock.offsetWidth; textBlock.classList.add("vt-read-hl");
      setTimeout(() => textBlock.classList.remove("vt-read-hl"), 1000);
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [settings.readAloud, settings.lang, settings.speechRate]);

  const rootClass = useMemo(() => {
    const cls = ["vt"];
    if (settings.dark) cls.push("vt-dark");
    if (settings.colorblind) cls.push("vt-cb");
    if (settings.highContrast) cls.push("vt-contrast");
    return cls.join(" ");
  }, [settings.dark, settings.highContrast, settings.colorblind]);

  const cartTotal = order.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const cartItemCount = order.cart.reduce((sum, i) => sum + i.qty, 0);
  const selectDish = (cat: Category, dish: string, price: number) => {
    setOrder((current) => ({ ...current, category: cat, dish, price }));
    nav("user-dish-detail");
  };
  const repeatItem = (item: CartItem) => { setOrder((o) => ({ ...o, cart: [...o.cart, item] })); nav("user-cart"); };
  const repeatAdminOrder = (o: AdminOrder) => {
    const newItems: CartItem[] = o.items.map((it) => ({ category: it.category, dish: it.dish, price: it.price, qty: it.qty, entrada: it.entrada, variant: it.variant }));
    setOrder((prev) => ({ ...prev, cart: [...prev.cart, ...newItems] }));
    nav("user-cart");
  };
  const updateCartQty = (idx: number, qty: number) => { setOrder((o) => ({ ...o, cart: o.cart.map((it, i) => (i === idx ? { ...it, qty } : it)) })); };

  const handleLogin = (email: string, password: string): boolean => {
    const found = USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (!found) return false;
    setCurrentUser(found); setOrder(EMPTY_ORDER); setShowOrderSuccess(false); setShowTermsAcceptModal(false);
    setLastPlacedOrder(null); setSelectedOrderId(null);
    const emailKey = found.email.toLowerCase();
    const pending = pendingNotifsRef.current[emailKey];
    if (pending && pending.length > 0) { setPushNotif(pending[0]); pendingNotifsRef.current[emailKey] = []; } else { setPushNotif(null); }
    nav("user-home");
    return true;
  };

  const handleLogout = () => {
    setCurrentUser(null); setOrder(EMPTY_ORDER); setShowOrderSuccess(false); setShowTermsAcceptModal(false);
    setLastPlacedOrder(null); setSelectedOrderId(null); setPushNotif(null);
    nav("user-login");
  };

  const userAcceptedTerms = currentUser ? !!acceptedTerms[currentUser.email] : false;
  const acceptTerms = () => { if (currentUser) setAcceptedTerms((prev) => ({ ...prev, [currentUser.email]: true })); };

  // Se llama en el paso FINAL de pago (después de "Ya pagué" o "Acepto y finalizo")
  const confirmOrder = () => {
    if (!order.paymentMethod) return;
    const first = order.cart[0];
    const today = new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit" });
    const newOrder: AdminOrder = {
      id: nextOrderNumber(), date: today, user: currentUser?.name || "Usuario", email: currentUser?.email || "",
      menu: first ? catName(first.category, "es") : "—", pay: order.paymentMethod, status: "Pendiente",
      entrada: first?.entrada && first.entrada !== "Sin entrada" ? first.entrada : "—",
      total: cartTotal, items: order.cart.map((i) => ({ dish: i.dish, qty: i.qty, price: i.price, variant: i.variant, entrada: i.entrada, category: i.category })),
    };
    setAdminOrders((prev) => [newOrder, ...prev]);
    setLastPlacedOrder(newOrder); setOrder(EMPTY_ORDER); setShowOrderSuccess(true); nav("user-home");
  };

  const advanceAdminOrder = (id: string) => {
    const next: Record<string, AdminOrderStatus> = { Pendiente: "Preparación", Preparación: "Listo", Listo: "Entregado" };
    setAdminOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: next[o.status] ?? o.status } : o)));
  };

  const handleCartContinue = () => {
    if (userAcceptedTerms) nav("user-review"); else setShowTermsAcceptModal(true);
  };

  const handleAcceptTerms = () => { acceptTerms(); setShowTermsAcceptModal(false); nav("user-review"); };

  const addSearch = (q: string) => {
    if (!currentUser || !q.trim()) return;
    const email = currentUser.email;
    setSearchHistoryByUser((prev) => {
      const existing = prev[email] || [];
      const filtered = existing.filter((x) => x.toLowerCase() !== q.toLowerCase());
      const updated = [q.trim(), ...filtered].slice(0, 5);
      return { ...prev, [email]: updated };
    });
  };
  const clearSearchHistory = () => { if (!currentUser) return; setSearchHistoryByUser((prev) => ({ ...prev, [currentUser.email]: [] })); };

  const selectedOrder = selectedOrderId ? adminOrders.find((o) => o.id === selectedOrderId) || null : null;
  const userSearchHistory = currentUser ? (searchHistoryByUser[currentUser.email] || []) : [];

  const renderScreen = () => {
    switch (screen) {
      case "user-login": return <UserLoginScreen onLogin={handleLogin} onAdminSwitch={() => nav("admin-login")} />;
      case "user-home":
        return (<UserHomeScreen
  menus={menus}
  cartCount={cartItemCount}
  userName={currentUser?.name || "Usuario"}
  userEmail={currentUser?.email || ""}
  adminOrders={adminOrders}
  categoryOrder={categoryOrder}
  searchHistory={userSearchHistory}
  pushNotif={pushNotif}
  onClearPushNotif={() => setPushNotif(null)}
  onGoToOrder={(id) => { setSelectedOrderId(id); setPushNotif(null); nav("user-order-detail"); }}
  onCategory={(cat) => { setOrder((o) => ({ ...o, category: cat })); nav("user-category"); }}
  onSelectDish={selectDish}
  onNavigate={nav}
  onAddSearch={addSearch}
  onClearHistory={clearSearchHistory}
  showVoiceBtn={settings.voiceAssistant}
  onOpenVoice={() => setVoiceTrigger((n) => n + 1)}
/>);
      case "user-category": return <CategoryScreen category={order.category!} menus={menus} onBack={() => nav("user-home")} onSelectDish={(dish, price) => { setOrder((o) => ({ ...o, dish, price })); nav("user-dish-detail"); }} />;
      case "user-dish-detail": return (<DishDetailScreen category={order.category!} dish={order.dish} price={order.price} menus={menus} entradas={entradas}
        onBack={() => nav("user-category")}
        onAddToCart={(entrada, qty, variant) => { setOrder((o) => ({ ...o, entrada, cart: [...o.cart, { category: o.category!, dish: o.dish, price: o.price, qty, entrada, variant }] })); nav("user-cart"); }} />);
      case "user-cart": return <CartScreen cart={order.cart} onBack={() => nav("user-home")} onContinue={handleCartContinue}
        onRemove={(i) => setOrder((o) => ({ ...o, cart: o.cart.filter((_, idx) => idx !== i) }))}
        onRestore={(item, index) => setOrder((o) => ({ ...o, cart: [...o.cart.slice(0, index), item, ...o.cart.slice(index)] }))}
        onUpdateQty={updateCartQty} />;
      case "user-review": return <ReviewScreen cart={order.cart} selectedMethod={order.paymentMethod} total={cartTotal}
        onSelectMethod={(m) => setOrder((o) => ({ ...o, paymentMethod: m }))}
        onBack={() => nav("user-cart")} onConfirm={() => nav("user-payment")} />;
      case "user-payment": return <PaymentScreen method={order.paymentMethod} total={cartTotal} onBack={() => nav("user-review")} onFinalize={confirmOrder} />;
      case "user-tracking": return <UserOrdersScreen currentUser={currentUser} adminOrders={adminOrders} onNavigate={nav}
        onOpenOrder={(id) => { setSelectedOrderId(id); nav("user-order-detail"); }}
        onRepeatItem={repeatItem} onRepeatOrder={repeatAdminOrder} />;
      case "user-order-detail": return selectedOrder ? (
        <OrderDetailScreen order={selectedOrder} onBack={() => nav("user-tracking")}
          onShowNotif={() => nav("user-second-notif")} onShowQR={() => nav("user-qr-show")} />
      ) : null;
      case "user-second-notif": return selectedOrder ? <SecondNotifScreen orderId={selectedOrder.id} onBack={() => nav("user-order-detail")} /> : null;
      case "user-qr-show": return selectedOrder ? <QRShowScreen order={selectedOrder} onBack={() => nav("user-order-detail")} /> : null;
      case "user-profile": return <ProfileScreen currentUser={currentUser} onNavigate={nav} onLogout={handleLogout} />;
      case "admin-login": return <AdminLoginScreen onLogin={() => nav("admin-dashboard")} onUserSwitch={() => nav("user-login")} />;
      case "admin-dashboard": return <AdminDashboard adminOrders={adminOrders} onNavigate={nav} />;
      case "admin-menus": return <AdminMenus menus={menus} onUpdateMenus={setMenus} entradas={entradas} onUpdateEntradas={setEntradas}
        categoryOrder={categoryOrder} onUpdateCategoryOrder={setCategoryOrder} onNavigate={nav} />;
      case "admin-orders": return <AdminOrders orders={adminOrders} onAdvance={advanceAdminOrder} onNavigate={nav} />;
      case "admin-qr-scan": return <AdminQRScan onBack={() => nav("admin-dashboard")} />;
      case "admin-sales": return <AdminSales adminOrders={adminOrders} onNavigate={nav} />;
      case "admin-settings": return <AdminSettingsScreen onNavigate={nav} />;
      default: return null;
    }
  };

  return (
    <A11yContext.Provider value={a11y}>
      <div className={rootClass} lang={settings.lang} style={{ "--fs": settings.textScale } as React.CSSProperties}>
        <style>{THEME_CSS}</style>
        {screen === "selector" ? (<RoleSelector onSelect={(role) => nav(role === "user" ? "user-login" : "admin-login")} />) : (
          <PhoneFrame scale={settings.textScale}>
            {renderScreen()}
            {currentUser && typeof screen === "string" && screen.startsWith("user-") && screen !== "user-login" && (
              <VoiceAssistant menus={menus} onSelectDish={selectDish} openTrigger={voiceTrigger} />
            )}
            {settings.readAloud && <TtsBar />}
            {showTermsAcceptModal && <TermsAcceptModal onAccept={handleAcceptTerms} onClose={() => setShowTermsAcceptModal(false)} />}
            {showOrderSuccess && lastPlacedOrder && (
              <OrderSuccessModal order={lastPlacedOrder} onClose={() => setShowOrderSuccess(false)}
                onViewOrders={() => { setShowOrderSuccess(false); setSelectedOrderId(lastPlacedOrder.id); nav("user-tracking"); }} />
            )}
            <button data-no-read onClick={() => setScreen("selector")} aria-label={settings.lang === "es" ? "Cambiar de rol" : "Switch role"}
              style={{ position: "absolute", bottom: 20, right: 12, minHeight: 48, background: C.bg, border: `2px solid ${C.line2}`, borderRadius: 24, padding: "6px 16px", fontSize: fs(15), fontWeight: 700, color: C.text2, cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.15)", zIndex: 50 }}>
              ⇄ {settings.lang === "es" ? "rol" : "role"}
            </button>
          </PhoneFrame>
        )}
      </div>
    </A11yContext.Provider>
  );
}

