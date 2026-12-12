export const GARAGE_BOOKING_WEBHOOK_URL =
  "https://nafeesasales.app.n8n.cloud/webhook/garage-booking";

/**
 * Sends a non-blocking POST request to the n8n booking webhook without delaying WhatsApp navigation.
 * @param {{
 *   carModel?: string,
 *   service?: string,
 *   preferredDate?: string,
 *   timeSlot?: string,
 *   offer?: string,
 *   source: "Website Booking Form" | "24/7 Chatbot"
 * }} params
 */
export function sendBookingWebhook({
  carModel = "",
  service = "",
  preferredDate = "",
  timeSlot = "",
  offer = "None",
  source,
}) {
  if (typeof fetch !== "function") return;

  const payload = {
    garage_name: "Creative Auto Services (Al Quoz, Dubai)",
    car_model: String(carModel).trim(),
    service: String(service).trim(),
    preferred_date: String(preferredDate).trim(),
    time_slot: String(timeSlot).trim(),
    offer: offer || "None",
    source,
  };

  try {
    fetch(GARAGE_BOOKING_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Non-blocking: ignore network/CORS failures so WhatsApp opens smoothly
    });
  } catch {
    // Non-blocking fallback
  }
}
