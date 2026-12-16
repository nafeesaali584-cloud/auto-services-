export const PRICE_BADGE_TEXT = "Starting from AED ___";
export const PRICE_SUBTEXT = "Final quote confirmed after free inspection";
export const OFFER_LABEL = "Apply Preview Offer (Terms to be confirmed)";
export const OFFER_BANNER_TEXT =
  "Preview Offer: 20% Off Labour + Free Pick-up | Free Inspection (Terms to be confirmed)";
export const PREVIEW_OFFER_VALUE = "Preview offer - terms to be confirmed";
export const PREVIEW_EXTRA_SERVICES = ["Free Inspection", "Other"];
export const WORKSHOP_HOURS_NOTE =
  "Workshop Hours: Mon–Sat, 8 AM–6 PM. After-hours & Sunday bookings are captured with full details and confirmed first thing next morning.";

export const BOOKING_TIME_SLOTS = [
  "8:00 – 10:00 AM",
  "10:00 – 12:00 PM",
  "12:00 – 2:00 PM",
  "2:00 – 4:00 PM",
  "4:00 – 6:00 PM",
];

export const CORE_SERVICES = [
  {
    key: "general-service",
    label: "General Service",
    slug: "maintenance-repair",
    aliases: ["General Service", "Maintenance & Repair", "Major & Minor Service"],
    short:
      "Periodic minor & major maintenance, multi-point diagnostics, fluid checks, and transparent video inspection.",
    priceBadge: PRICE_BADGE_TEXT,
    subText: PRICE_SUBTEXT,
  },
  {
    key: "oil-change",
    label: "Oil Change",
    slug: "synthetic-oil-change",
    aliases: ["Oil Change", "Synthetic Oil Change", "Premium Oil Services"],
    short:
      "Manufacturer-approved full-synthetic oil & genuine filter replacement with onboard service reset.",
    priceBadge: PRICE_BADGE_TEXT,
    subText: PRICE_SUBTEXT,
  },
  {
    key: "ac-service",
    label: "AC Service",
    slug: "car-ac-services",
    aliases: ["AC Service", "Car AC Services", "AC Gas Refill"],
    short:
      "50°C UAE heat-spec AC leak testing, refrigerant recharge by weight, and compressor & cooling diagnostics.",
    priceBadge: PRICE_BADGE_TEXT,
    subText: PRICE_SUBTEXT,
  },
  {
    key: "brake-service",
    label: "Brake Service",
    slug: "brakes-ac-inspection",
    aliases: ["Brake Service", "Brakes & AC Inspection", "Brakes"],
    short:
      "Pad & disc thickness measurement, brake fluid moisture testing, caliper inspection, and bedding-in.",
    priceBadge: PRICE_BADGE_TEXT,
    subText: PRICE_SUBTEXT,
  },
];

export function getCoreServiceBySlug(slug) {
  return CORE_SERVICES.find((item) => item.slug === slug) || null;
}

export function normalizeCoreServiceLabel(value) {
  if (!value) return "";
  const lower = String(value).trim().toLowerCase();
  const extra = PREVIEW_EXTRA_SERVICES.find((label) => label.toLowerCase() === lower);
  if (extra) return extra;
  const match = CORE_SERVICES.find(
    (item) =>
      item.slug === lower ||
      item.label.toLowerCase() === lower ||
      item.aliases.some((alias) => alias.toLowerCase() === lower)
  );
  return match ? match.label : value;
}

/**
 * Returns local calendar date in YYYY-MM-DD format so min date never lags across timezones.
 * @param {number} [offsetDays]
 * @returns {string}
 */
export function getLocalDateISO(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isSundayDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return new Date(`${dateStr}T12:00:00`).getDay() === 0;
}
