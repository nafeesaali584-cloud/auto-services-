export const BOOKING_WEBHOOK_URL =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_BOOKING_WEBHOOK_URL) ||
  "https://nafeesasales.app.n8n.cloud/webhook-test/creative-auto-booking-preview-8f4a2d91";

export const GARAGE_BOOKING_WEBHOOK_URL = BOOKING_WEBHOOK_URL;

const REQUEST_TIMEOUT_MS = 12000;

/**
 * Posts a normalized booking payload to the n8n preview webhook and waits
 * for HTTP 2xx + valid JSON confirmation before allowing WhatsApp handoff.
 * Returns { ok: true, booking_id, data } on success or { ok: false, error }.
 */
export async function sendBookingWebhook({
  bookingId,
  customerName = "",
  carModel = "",
  service = "",
  preferredDate = "",
  timeSlot = "",
  offer = "Preview offer - terms to be confirmed",
  source = "Preview Test",
  customerEmail = "",
  customerPhone = "",
  honeypot = "",
} = {}) {
  if (String(honeypot || "").trim()) {
    return { ok: false, error: "Invalid submission." };
  }

  const cleanCar = String(carModel || "").trim();
  const cleanService = String(service || "").trim();
  const cleanDate = String(preferredDate || "").trim();
  const cleanSlot = String(timeSlot || "").trim();

  if (!cleanCar || !cleanService || !cleanDate || !cleanSlot) {
    return { ok: false, error: "Missing required booking fields." };
  }

  const isChatSource = /chat|assistant/i.test(String(source || ""));
  const resolvedBookingId =
    String(bookingId || "").trim() ||
    `${isChatSource ? "preview-chat" : "preview"}-${Date.now()}`;

  const payload = {
    booking_id: resolvedBookingId,
    garage_name: "Creative Auto Services",
    customer_name: String(customerName || "").trim(),
    car_model: cleanCar,
    service: cleanService,
    preferred_date: cleanDate,
    time_slot: cleanSlot,
    offer: String(offer || "Preview offer - terms to be confirmed").trim(),
    source: String(source || "Preview Test").trim(),
    customer_email: String(customerEmail || "").trim(),
    customer_phone: String(customerPhone || "").trim(),
    website_url: "",
  };

  if (typeof fetch !== "function") {
    return { ok: false, error: "Fetch API unavailable." };
  }

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;

  try {
    const response = await fetch(BOOKING_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      ...(controller ? { signal: controller.signal } : {}),
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok || data?.ok === false) {
      return {
        ok: false,
        error: data?.error || `Booking save failed (${response.status})`,
      };
    }

    return {
      ok: true,
      booking_id: data?.booking_id || resolvedBookingId,
      data,
    };
  } catch (error) {
    return {
      ok: false,
      error: error?.name === "AbortError" ? "Booking save timed out." : "Booking save failed.",
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
