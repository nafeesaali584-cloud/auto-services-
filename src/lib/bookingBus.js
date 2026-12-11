export const BOOKING_SECTION_ID = "booking-section";
export const BOOKING_SELECT_EVENT = "ca:select-booking";

/**
 * Smooth-scrolls to #booking-section when present on the current page.
 * @param {{ service?: string, applyOffer?: boolean, focusInput?: boolean }} [options]
 * @returns {boolean} True if #booking-section exists on the current page.
 */
export function requestBookingFocus(options = {}) {
  if (typeof window === "undefined") return false;

  const { service, applyOffer, focusInput = true } = options;

  window.dispatchEvent(
    new CustomEvent(BOOKING_SELECT_EVENT, {
      detail: { service, applyOffer },
    })
  );

  const section = document.getElementById(BOOKING_SECTION_ID);
  if (!section) return false;

  section.scrollIntoView({ behavior: "smooth", block: "start" });

  if (focusInput) {
    window.setTimeout(() => {
      const input = document.getElementById("booking-car-model");
      if (input instanceof HTMLInputElement) {
        input.focus({ preventScroll: true });
      }
    }, 450);
  }

  return true;
}

/**
 * Builds a clean route URL back to the Home booking section with pre-selected params.
 * @param {{ service?: string, applyOffer?: boolean }} [options]
 * @returns {string}
 */
export function buildHomeBookingHref(options = {}) {
  const params = new URLSearchParams();
  if (options.service) params.set("service", options.service);
  if (options.applyOffer) params.set("offer", "1");
  const qs = params.toString();
  return qs ? `/?${qs}#${BOOKING_SECTION_ID}` : `/#${BOOKING_SECTION_ID}`;
}
