import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
} from "lucide-react";
import WhatsAppIcon from "@/components/site/WhatsAppIcon";
import { Eyebrow, Disclaimer } from "@/components/site/primitives";
import { services } from "@/data/services";
import {
  BOOKING_TIME_SLOTS,
  CORE_SERVICES,
  OFFER_LABEL,
  PREVIEW_EXTRA_SERVICES,
  PREVIEW_OFFER_VALUE,
  WORKSHOP_HOURS_NOTE,
  getLocalDateISO,
  isSundayDate,
  normalizeCoreServiceLabel,
} from "@/data/coreServices";
import { disclaimers, formatBookingWhatsAppMessage, site, waBookingUrl } from "@/data/site";
import { BOOKING_SELECT_EVENT } from "@/lib/bookingBus";
import { trackEvent } from "@/lib/analytics";
import { sendBookingWebhook } from "@/lib/bookingWebhook";

const inputBase =
  "w-full rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-[15px] text-white placeholder-white/35 outline-none transition-colors focus:border-gear";

export default function SmartWhatsAppBookingForm() {
  const location = useLocation();
  const todayISO = getLocalDateISO(0);

  const [customerName, setCustomerName] = useState("");
  const [carModel, setCarModel] = useState("");
  const [service, setService] = useState(CORE_SERVICES[0].label);
  const [date, setDate] = useState(todayISO);
  const [timeSlot, setTimeSlot] = useState(BOOKING_TIME_SLOTS[0]);
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [applyOffer, setApplyOffer] = useState(true);

  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [statusMessage, setStatusMessage] = useState("");
  const [savedBooking, setSavedBooking] = useState(null);

  const otherServices = useMemo(() => {
    const coreSlugs = new Set(CORE_SERVICES.map((c) => c.slug));
    return services.filter((s) => !coreSlugs.has(s.slug));
  }, []);

  const resetSubmission = () => {
    if (error) setError("");
    if (saveState !== "idle") setSaveState("idle");
    if (statusMessage) setStatusMessage("");
    if (savedBooking) setSavedBooking(null);
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paramService = params.get("service");
    const paramOffer = params.get("offer");

    if (paramService) {
      setService(normalizeCoreServiceLabel(paramService));
      setSaveState("idle");
      setSavedBooking(null);
      setStatusMessage("");
    }
    if (paramOffer === "1") {
      setApplyOffer(true);
      setSaveState("idle");
      setSavedBooking(null);
      setStatusMessage("");
    }
  }, [location.search]);

  useEffect(() => {
    const handleSelect = (event) => {
      const detail = event?.detail || {};
      if (detail.service) {
        setService(normalizeCoreServiceLabel(detail.service));
      }
      if (detail.applyOffer) {
        setApplyOffer(true);
      }
      setError("");
      setSaveState("idle");
      setStatusMessage("");
      setSavedBooking(null);
    };

    window.addEventListener(BOOKING_SELECT_EVENT, handleSelect);
    return () => window.removeEventListener(BOOKING_SELECT_EVENT, handleSelect);
  }, []);

  const previewMessage = useMemo(
    () =>
      formatBookingWhatsAppMessage({
        customerName,
        carModel,
        service,
        date,
        timeSlot,
        applyOffer,
        customerPhone,
        source: "Preview Test",
      }),
    [customerName, carModel, service, date, timeSlot, applyOffer, customerPhone]
  );

  const sundaySelected = isSundayDate(date);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const minDate = getLocalDateISO(0);

    if (websiteUrl.trim()) {
      setSaveState("error");
      setStatusMessage("Booking could not be saved. Please try again or contact the workshop.");
      setSavedBooking(null);
      return;
    }

    if (!customerName.trim()) {
      setError("Please enter your name (use TEST — DO NOT CONFIRM for preview).");
      return;
    }
    if (!carModel.trim()) {
      setError("Please enter your car make & model (e.g. Toyota Camry 2021).");
      return;
    }
    if (!service) {
      setError("Please select the service you need.");
      return;
    }
    if (!date || date < minDate) {
      setError("Please select today or a future date.");
      return;
    }
    if (!timeSlot) {
      setError("Please choose a preferred time slot.");
      return;
    }

    setError("");
    setSavedBooking(null);
    setSaveState("saving");
    setStatusMessage("Saving booking...");

    const offerValue = applyOffer ? PREVIEW_OFFER_VALUE : "None";
    const bookingId = `preview-${Date.now()}`;

    const result = await sendBookingWebhook({
      bookingId,
      customerName: customerName.trim(),
      carModel: carModel.trim(),
      service,
      preferredDate: date,
      timeSlot,
      offer: offerValue,
      source: "Preview Test",
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      honeypot: websiteUrl,
    });

    if (!result.ok) {
      setSaveState("error");
      setStatusMessage("Booking could not be saved. Please try again or contact the workshop.");
      setSavedBooking(null);
      return;
    }

    try {
      const stored = JSON.parse(localStorage.getItem("demo_leads") || "[]");
      stored.unshift({
        booking_id: result.booking_id,
        customer_name: customerName.trim(),
        car_model: carModel.trim(),
        service,
        preferred_date: date,
        time_slot: timeSlot,
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        apply_offer: applyOffer,
        offer: offerValue,
        source: "Preview Test",
        created_at: new Date().toISOString(),
      });
      localStorage.setItem("demo_leads", JSON.stringify(stored));
    } catch {
      // Ignore storage quota errors in restricted/private mode
    }

    trackEvent("booking_form_submit", {
      booking_id: result.booking_id,
      service,
      car_model: carModel.trim(),
      preferred_date: date,
      time_slot: timeSlot,
      apply_offer: applyOffer,
      source: "smart_whatsapp_booking_form",
    });

    const whatsappHref = waBookingUrl(previewMessage);
    setSavedBooking({
      bookingId: result.booking_id,
      whatsappHref,
    });
    setSaveState("saved");
    setStatusMessage("Booking saved. Tap WhatsApp to send the ready booking message.");
  };

  return (
    <form id="creativeBookingForm" onSubmit={handleSubmit} className="double-bezel rivets">
      <div className="double-bezel-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Eyebrow>Smart Preview Booking</Eyebrow>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-wa/35 bg-wa/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-wa">
            <span className="h-1.5 w-1.5 rounded-full bg-wa" />
            Save First · Preview Mode
          </span>
        </div>

        <h3 className="mt-4 text-2xl text-white">Book Your Service</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">
          Choose your car, service, day and time. Your booking is saved first, then your ready WhatsApp message unlocks.
        </p>

        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="booking-customer-name" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Your Name
              </label>
              <input
                id="booking-customer-name"
                name="customer_name"
                type="text"
                autoComplete="name"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  resetSubmission();
                }}
                placeholder="TEST — DO NOT CONFIRM"
                className={inputBase}
                required
              />
            </div>

            <div>
              <label htmlFor="booking-car-model" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Car Make &amp; Model
              </label>
              <input
                id="booking-car-model"
                name="car_model"
                type="text"
                value={carModel}
                onChange={(e) => {
                  setCarModel(e.target.value);
                  resetSubmission();
                }}
                placeholder="Toyota Camry 2021"
                className={inputBase}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="booking-service" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
              Service Needed
            </label>
            <select
              id="booking-service"
              name="service"
              value={service}
              onChange={(e) => {
                setService(e.target.value);
                resetSubmission();
              }}
              className={inputBase}
              required
            >
              <optgroup label="Core Workshop Services" className="bg-ink text-gear">
                {CORE_SERVICES.map((core) => (
                  <option key={core.key} value={core.label} className="bg-ink text-white">
                    {core.label}
                  </option>
                ))}
                {PREVIEW_EXTRA_SERVICES.map((extraLabel) => (
                  <option key={extraLabel} value={extraLabel} className="bg-ink text-white">
                    {extraLabel}
                  </option>
                ))}
              </optgroup>
              <optgroup label="All Specialist Services" className="bg-ink text-gear">
                {otherServices.map((item) => (
                  <option key={item.slug} value={item.name} className="bg-ink text-white">
                    {item.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="booking-date" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Preferred Date
              </label>
              <input
                id="booking-date"
                name="preferred_date"
                type="date"
                min={todayISO}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  resetSubmission();
                }}
                className={inputBase}
                required
              />
            </div>

            <div>
              <label htmlFor="booking-time-slot" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Preferred Time Slot
              </label>
              <select
                id="booking-time-slot"
                name="time_slot"
                value={timeSlot}
                onChange={(e) => {
                  setTimeSlot(e.target.value);
                  resetSubmission();
                }}
                className={inputBase}
                required
              >
                {BOOKING_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot} className="bg-ink text-white">
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="booking-customer-email" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Email (optional)
              </label>
              <input
                id="booking-customer-email"
                name="customer_email"
                type="email"
                autoComplete="email"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  resetSubmission();
                }}
                placeholder="hello@nafeesaali.com"
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="booking-customer-phone" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Phone / WhatsApp (optional)
              </label>
              <input
                id="booking-customer-phone"
                name="customer_phone"
                type="tel"
                autoComplete="tel"
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  resetSubmission();
                }}
                placeholder="+971 50 000 0000"
                className={inputBase}
              />
            </div>
          </div>

          {/* Honeypot: hidden from humans; automated bots filling this are rejected */}
          <input
            name="website_url"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            style={{ display: "none" }}
          />

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gear/30 bg-gear/[0.08] p-3.5 transition-colors hover:border-gear/60">
            <input
              id="booking-offer-checkbox"
              type="checkbox"
              checked={applyOffer}
              onChange={(e) => {
                setApplyOffer(e.target.checked);
                resetSubmission();
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#FFD700]"
            />
            <span className="flex-1 text-[13.5px] font-bold leading-snug text-white">
              <span className="inline-flex items-center gap-1.5 text-gear">
                <Sparkles className="h-3.5 w-3.5" />
                {OFFER_LABEL}
              </span>
              <span className="mt-0.5 block text-[11.5px] font-normal text-white/65">
                Preview offer: 20% Off Labour + Free Pick-up &amp; Free Inspection — terms to be confirmed by the workshop
              </span>
            </span>
          </label>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-[12px] leading-relaxed text-white/70">
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gear" />
              <span>{WORKSHOP_HOURS_NOTE}</span>
            </p>
            {sundaySelected ? (
              <p className="mt-1.5 pl-5 font-semibold text-gear">
                Sunday selected — full details will be captured and confirmed first thing Monday morning.
              </p>
            ) : null}
          </div>

          <div className="ca-wa-preview p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-wa/20 pb-2.5">
              <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-wa">
                <WhatsAppIcon className="h-3.5 w-3.5" />
                Ready Message Preview
              </span>
              <span className="font-mono text-[10px] text-white/55">
                Preview Destination: {site.waDisplay}
              </span>
            </div>
            <pre className="mt-2.5 whitespace-pre-wrap break-words font-body text-[12.5px] leading-relaxed text-white/85">
              {previewMessage}
            </pre>
          </div>

          {error ? (
            <p role="alert" className="flex items-center gap-2 text-[13px] font-medium text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={saveState === "saving"}
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-gear px-6 text-[14px] font-extrabold uppercase tracking-wide text-ink transition-colors hover:bg-gear-hover disabled:cursor-not-allowed disabled:opacity-70"
          >
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving booking...
              </>
            ) : (
              "Save Booking"
            )}
          </button>

          <p
            id="creativeBookingStatus"
            aria-live="polite"
            className={`text-center text-[13px] font-medium ${
              saveState === "error"
                ? "text-red-300"
                : saveState === "saved"
                  ? "text-wa"
                  : "text-white/70"
            }`}
          >
            {statusMessage}
          </p>

          {saveState === "saved" && savedBooking ? (
            <div className="rounded-xl border border-wa/40 bg-wa/10 p-4 text-[13px] text-white">
              <p className="flex items-center gap-2 font-bold text-wa">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Booking saved — ready to send via WhatsApp preview
              </p>
              <a
                id="creativeWhatsAppButton"
                href={savedBooking.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-ga-tracked="true"
                onClick={() =>
                  trackEvent("whatsapp_click", {
                    source: "smart_whatsapp_booking_form",
                    booking_id: savedBooking.bookingId,
                    service,
                  })
                }
                className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-wa px-6 text-[13.5px] font-extrabold uppercase tracking-wide text-ink transition-colors hover:bg-wa-hover"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Send Booking on WhatsApp
              </a>
            </div>
          ) : null}

          <p className="text-center text-[11.5px] text-white/55">
            Your details are used only to confirm this booking.
          </p>
        </div>

        <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
          <Disclaimer>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3 w-3 text-gear" />
              Final quote confirmed after free inspection.
            </span>
          </Disclaimer>
          <Disclaimer>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-3 w-3 text-gear" />
              {disclaimers.pickup}
            </span>
          </Disclaimer>
        </div>
      </div>
    </form>
  );
}
