const TRACKED_EVENTS = new Set([
  "whatsapp_click",
  "booking_form_submit",
  "chatbot_booking_started",
]);

let clickTrackingInitialized = false;

/**
 * Fires a lightweight GA4-compatible conversion event and logs it for demo verification.
 * @param {string} eventName
 * @param {Record<string, unknown>} [params]
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined") return;

  const payload = {
    ...params,
    timestamp: new Date().toISOString(),
  };

  /** @type {any} */
  const win = window;

  if (typeof win.gtag === "function") {
    win.gtag("event", eventName, payload);
  }

  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: eventName,
    ...payload,
  });

  if (TRACKED_EVENTS.has(eventName)) {
    console.log("[GA4 Event]", eventName, payload);
  }
}

/**
 * Attaches one delegated listener so all wa.me links site-wide emit whatsapp_click.
 */
export function initWhatsAppClickTracking() {
  if (typeof document === "undefined" || clickTrackingInitialized) return;
  clickTrackingInitialized = true;

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest('a[href*="wa.me/"]');
    if (!anchor) return;
    if (anchor.getAttribute("data-ga-tracked") === "true") return;

    trackEvent("whatsapp_click", {
      source: anchor.getAttribute("data-wa-source") || "site_link",
      label: (anchor.textContent || "").trim() || anchor.getAttribute("aria-label") || "WhatsApp",
    });
  });
}
