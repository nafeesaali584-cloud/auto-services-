// DEMO CONFIGURATION
export const DEMO_WA_NUMBER = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_WA_NUMBER) || "971567100198";
export const DEMO_PHONE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEMO_PHONE) || "+971 4 324 5000";
export const STUDIO_WA_LINK = `https://wa.me/${DEMO_WA_NUMBER}?text=Hi%20Creative%20Auto%20Services%2C%20I%20would%20like%20to%20inquire%20about%20a%20service.`;

export const site = {
  name: "Creative Auto Services",
  shortName: "Creative Auto",
  legalName: "Creative Auto Services (Al Quoz, Dubai)",
  tagline: "Dubai's Premier Dealership Alternative for Luxury & German Car Repair — Since 1998",
  street: "Al Quoz Industrial 4, 16 D Street",
  city: "Dubai",
  country: "United Arab Emirates",
  countryCode: "AE",
  addressFull: "Al Quoz Industrial 4, 16 D Street, Dubai, United Arab Emirates",
  email: "info@creativeautoservices.ae",
  website: "https://auto-services.nafeesaali.com",
  hours: "Mon–Sat, 8:00 AM – 6:00 PM",
  hoursShort: "Mon–Sat 8AM–6PM",
  phone: DEMO_PHONE,
  telHref: `tel:${DEMO_PHONE.replace(/\s+/g, '')}`,
  waNumber: DEMO_WA_NUMBER.replace(/\D/g, ''),
  waDisplay:
    DEMO_WA_NUMBER.replace(/\D/g, '') === "971567100198"
      ? "+971 56 710 0198"
      : `+${DEMO_WA_NUMBER.replace(/\D/g, '')}`,
  mapEmbed:
    "https://www.google.com/maps?q=Al%20Quoz%20Industrial%204%2C%20Dubai&output=embed",
  mapLink:
    "https://www.google.com/maps/search/?api=1&query=Auto+Repair+Al+Quoz+Industrial+4+Dubai",
  reviewLink:
    "https://www.google.com/maps/search/?api=1&query=Auto+Repair+Al+Quoz+Industrial+4+Dubai",
  geo: { lat: 25.129, lng: 55.226 },
  priceRange: "$$",
};

export const contacts = [
  { role: "Toll Free Booking Line", name: "Workshop Reception Desk", display: DEMO_PHONE, tel: `tel:${DEMO_PHONE.replace(/\s+/g, '')}` },
  { role: "German Car Specialist", name: "Technical Advisor Desk", display: DEMO_PHONE, tel: `tel:${DEMO_PHONE.replace(/\s+/g, '')}` },
  { role: "Diagnostics & Mechanical", name: "Master Diagnostic Desk", display: DEMO_PHONE, tel: `tel:${DEMO_PHONE.replace(/\s+/g, '')}` },
  { role: "Customer Care & Booking", name: "Service Support Desk", display: DEMO_PHONE, tel: `tel:${DEMO_PHONE.replace(/\s+/g, '')}` },
];

export const areasServed = [
  "Al Quoz",
  "Business Bay",
  "Downtown Dubai",
  "Jumeirah",
  "Dubai Hills",
  "Dubai Marina",
  "Deira",
  "Al Nahda",
  "Mirdif",
  "Sheikh Zayed Road",
];

export const stats = [
  { value: "20+", label: "Years Combined Experience" },
  { value: "5,000+", label: "Luxury Cars Restored in 3 Years" },
  { value: "4.9★", label: "Verified Google Rating" },
  { value: "100%", label: "Warranty on All Parts" },
];

export const trustBadges = [
  "Genuine OEM Parts",
  "Dealer Diagnostic Software",
  "UAE Warranty Protected",
  "Factory-Trained Technicians",
];

export const disclaimers = {
  pickup: "Free pickup and delivery upon approved estimate.",
  inspection: "Free inspection with every repair — final quote confirmed after free inspection.",
  diagnostic:
    "Free inspection with every repair; final quote confirmed transparently after inspection.",
  warrantyLaw:
    "Under UAE Federal Consumer Protection Law No. 15 of 2020, servicing your vehicle at an authorised independent workshop does not void your manufacturer warranty where OEM guidelines and certified parts are used.",
};

export const waBookingUrl = (message) =>
  `https://wa.me/${site.waNumber}?text=${encodeURIComponent(message || "")}`;

export const formatBookingWhatsAppMessage = ({
  customerName = "",
  carModel = "",
  service = "",
  date = "",
  timeSlot = "",
  applyOffer = true,
  customerPhone = "",
  source = "Preview Test",
}) => {
  const offerText = applyOffer ? "Preview offer - terms to be confirmed" : "None";
  const lines = [
    "Hello Creative Auto Services, I would like to book:",
    ...(customerName.trim() ? [`Name: ${customerName.trim()}`] : []),
    `Car: ${carModel.trim() || "[Enter Car Make & Model]"}`,
    `Service: ${service || "[Select Service]"}`,
    `Preferred date & time: ${date || "[Select Date]"} ${timeSlot || "[Select Time Slot]"}`,
    `Offer: ${offerText}`,
    ...(customerPhone.trim() ? [`Phone: ${customerPhone.trim()}`] : []),
    `- Sent from your website (${source})`,
  ];
  return lines.join("\n");
};

export const waLink = (message) => {
  if (!message || message === waMessages.general) {
    return STUDIO_WA_LINK;
  }
  return waBookingUrl(message);
};

export const waMessages = {
  general:
    "Hi Nafeesa, I tested your garage website demo",
  inspection:
    "I'd like to test booking a vehicle inspection at your workshop demo.",
  pickup:
    "I'd like to test booking pickup and delivery on your garage demo.",
  brand: (brand) =>
    `I'm inquiring about specialist ${brand} repair from your website demo.`,
  service: (service) =>
    `I'd like to inquire about ${service} from your website demo.`,
  booking:
    "I'd like to test booking an appointment on your garage demo.",
};

export const social = [
  { label: "Instagram", href: "https://www.instagram.com/" },
  { label: "Facebook", href: "https://www.facebook.com/" },
  { label: "X", href: "https://x.com/" },
  { label: "Google Maps", href: site.mapLink },
];
