import { analyticsEvents, contactEvent, measurementIdPattern } from "./analytics";

type GoogleWindow = Window & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean | undefined>;
const browser = window as unknown as GoogleWindow;
let active: string | undefined;
let initialized: string | undefined;
let script: HTMLScriptElement | undefined;
let lastPage = "";
let lastLanguage = "";

function google(..._arguments: unknown[]) {
  (browser.dataLayer ??= []).push(arguments);
}
function removeAnalyticsCookies() {
  const paths = new Set(["/", ...location.pathname.split("/").map((_, i, parts) => parts.slice(0, i + 1).join("/") + "/")]);
  const hostParts = location.hostname.split(".");
  const domains = ["", ...hostParts.map((_, i) => hostParts.slice(i).join(".")).filter(host => host.includes("."))];
  for (const entry of document.cookie.split(";")) {
    const name=entry.trim().split("=")[0];
    if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
    for (const path of paths)
      for (const domain of domains)
        document.cookie = `${name}=; Max-Age=0; Path=${path}${domain ? "; Domain=" + domain : ""}; SameSite=Lax`;
  }
}
function fields() {
  const { analyticsPage, analyticsBase } = document.documentElement.dataset;
  if (!analyticsPage || !/^(?:[a-z-]+|(?:pagina|articulo)\/[a-f0-9]{16})$/.test(analyticsPage)) return;
  const language = document.documentElement.lang;
  if (!/^[a-z]{2}(?:-[a-z]{2})?$/.test(language)) return;
  const origin = location.origin;
  const base = analyticsBase && /^\/[a-z0-9-]+$/i.test(analyticsBase) ? analyticsBase : "";
  let referrer = "";
  try {
    const previous = new URL(document.referrer);
    if (previous.origin !== origin && ["http:", "https:"].includes(previous.protocol)) referrer = previous.origin + "/";
  } catch { /* No referrer. */ }
  return {
    content_language: language,
    content_page: analyticsPage,
    page_location: origin + base + "/" + (language === "es" ? "" : language + "/") + analyticsPage + "/",
    page_referrer: referrer,
    page_title: analyticsPage,
  };
}
function send(event: string, context: NonNullable<ReturnType<typeof fields>>) {
  if (active) google("event", event, { ...context, send_to: active });
}
function pageView() {
  if (!active) return;
  const context = fields();
  if (!context || context.page_location === lastPage) return;
  if (lastLanguage && lastLanguage !== context.content_language) send(analyticsEvents.language, context);
  lastLanguage = context.content_language;
  lastPage = context.page_location;
  google("set", context);
  send("page_view", context);
  if (context.content_page === "carta") send(analyticsEvents.menu, context);
}

export function applyAnalytics(consented: boolean) {
  const id = document.documentElement.dataset.analyticsId;
  if (!id || !measurementIdPattern.test(id)) return;
  if (!consented) {
    browser[`ga-disable-${id}`] = true;
    active = undefined;
    lastPage = "";
    lastLanguage = "";
    if (initialized === id && script && !script.dataset.loaded) {
      script.remove();
      script = undefined;
      // Drop calls queued for a library that never finished loading.
      if (browser.dataLayer) browser.dataLayer.length = 0;
      initialized = undefined;
    }
    removeAnalyticsCookies();
    return;
  }
  browser[`ga-disable-${id}`] = false;
  active = id;
  if (initialized !== id) {
    const context = fields();
    if (!context) { active = undefined; return; }
    initialized = id;
    google("js", new Date());
    google("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    google("config", id, {
      ...context,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: "SameSite=Lax;Secure",
      cookie_path: "/",
    });
    script = document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    script.addEventListener("load", () => { if (script) script.dataset.loaded = "true"; });
    document.head.append(script);
  }
  pageView();
}
document.addEventListener("astro:page-load", pageView);
document.addEventListener("click", event => {
  if (!active || !(event.target instanceof Element) || event.defaultPrevented) return;
  const anchor = event.target.closest("a[href]");
  const href = anchor?.getAttribute("href");
  if (!href) return;
  const action = contactEvent(href, location.origin);
  const context = fields();
  if (action && context) send(action, context);
}, {capture:true});
