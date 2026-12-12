import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { CalendarClock, Check, CheckCircle2, Clock, Sparkles } from "lucide-react";
import WhatsAppIcon from "@/components/site/WhatsAppIcon";
import { Eyebrow, Disclaimer } from "@/components/site/primitives";
import { services } from "@/data/services";
import {
  BOOKING_TIME_SLOTS,
  CORE_SERVICES,
  OFFER_LABEL,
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

  const [carModel, setCarModel] = useState("");
  const [service, setService] = useState(CORE_SERVICES[0].label);
  const [date, setDate] = useState(todayISO);
  const [timeSlot, setTimeSlot] = useState(BOOKING_TIME_SLOTS[0]);
  const [applyOffer, setApplyOffer] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const otherServices = useMemo(() => {
    const coreSlugs = new Set(CORE_SERVICES.map((c) => c.slug));
    return services.filter((s) => !coreSlugs.has(s.slug));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paramService = params.get("service");
    const paramOffer = params.get("offer");

    if (paramService) {
      setService(normalizeCoreServiceLabel(paramService));
      setSubmitted(false);
    }
    if (paramOffer === "1") {
      setApplyOffer(true);
      setSubmitted(false);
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
      setSubmitted(false);
    };

    window.addEventListener(BOOKING_SELECT_EVENT, handleSelect);
    return () => window.removeEventListener(BOOKING_SELECT_EVENT, handleSelect);
  }, []);

  const previewMessage = useMemo(
    () =>
      formatBookingWhatsAppMessage({
        carModel,
        service,
        date,
        timeSlot,
        applyOffer,
        source: "Website Smart Booking",
      }),
    [carModel, service, date, timeSlot, applyOffer]
  );

  const whatsappHref = useMemo(() => waBookingUrl(previewMessage), [previewMessage]);
  const sundaySelected = isSundayDate(date);

  const handleSubmit = (e) => {
    e.preventDefault();
    const minDate = getLocalDateISO(0);

    if (!carModel.trim()) {
      setError("Please enter your car make & model (e.g. BMW X5 2021).");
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

    try {
      const stored = JSON.parse(localStorage.getItem("demo_leads") || "[]");
      stored.unshift({
        car_model: carModel.trim(),
        service,
        preferred_date: date,
        time_slot: timeSlot,
        apply_offer: applyOffer,
        source: "smart-whatsapp-booking",
        created_at: new Date().toISOString(),
      });
      localStorage.setItem("demo_leads", JSON.stringify(stored));
    } catch {
      // Ignore storage quota errors in restricted/private mode
    }

    trackEvent("booking_form_submit", {
      service,
      car_model: carModel.trim(),
      preferred_date: date,
      time_slot: timeSlot,
      apply_offer: applyOffer,
      source: "smart_whatsapp_booking_form",
    });

    trackEvent("whatsapp_click", {
      source: "smart_whatsapp_booking_form",
      service,
    });

    sendBookingWebhook({
      carModel,
      service,
      preferredDate: date,
      timeSlot,
      offer: applyOffer ? "20% Off Labour + Free Pick-up" : "None",
      source: "Website Booking Form",
    });

    setSubmitted(true);
    window.open(whatsappHref, "_blank", "noopener,noreferrer");
  };

  return (
    <form onSubmit={handleSubmit} className="double-bezel rivets">
      <div className="double-bezel-inner">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Eyebrow>Smart WhatsApp Booking</Eyebrow>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-wa/35 bg-wa/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-wa">
            <span className="h-1.5 w-1.5 rounded-full bg-wa" />
            Instant Preview
          </span>
        </div>

        <h3 className="mt-4 text-2xl text-white">Book Your Workshop Slot on WhatsApp</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/60">
          Fill in your vehicle and preferred time — preview your exact booking message below and send in one tap.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="booking-car-model" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
              Car Make &amp; Model
            </label>
            <input
              id="booking-car-model"
              type="text"
              value={carModel}
              onChange={(e) => {
                setCarModel(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. BMW X5 2021, Mercedes G63, Nissan Patrol"
              className={inputBase}
            />
          </div>

          <div>
            <label htmlFor="booking-service" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
              Service Needed
            </label>
            <select
              id="booking-service"
              value={service}
              onChange={(e) => {
                setService(e.target.value);
                if (error) setError("");
              }}
              className={inputBase}
            >
              <optgroup label="Core Workshop Services" className="bg-ink text-gear">
                {CORE_SERVICES.map((core) => (
                  <option key={core.key} value={core.label} className="bg-ink text-white">
                    {core.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="All Specialist Services" className="bg-ink text-gear">
                {otherServices.map((item) => (
                  <option key={item.slug} value={item.name} className="bg-ink text-white">
                    {item.name}
                  </option>
                ))}
                <option value="Free Inspection / Diagnostics" className="bg-ink text-white">
                  Free Inspection / Diagnostics
                </option>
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
                type="date"
                min={todayISO}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (error) setError("");
                }}
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="booking-time-slot" className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-white/60">
                Preferred Time Slot
              </label>
              <select
                id="booking-time-slot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className={inputBase}
              >
                {BOOKING_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot} className="bg-ink text-white">
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gear/30 bg-gear/[0.08] p-3.5 transition-colors hover:border-gear/60">
            <input
              id="booking-offer-checkbox"
              type="checkbox"
              checked={applyOffer}
              onChange={(e) => setApplyOffer(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#FFD700]"
            />
            <span className="flex-1 text-[13.5px] font-bold leading-snug text-white">
              <span className="inline-flex items-center gap-1.5 text-gear">
                <Sparkles className="h-3.5 w-3.5" />
                {OFFER_LABEL}
              </span>
              <span className="mt-0.5 block text-[11.5px] font-normal text-white/65">
                Includes Free Inspection with Every Repair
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
                Live WhatsApp Preview
              </span>
              <span className="font-mono text-[10px] text-white/55">
                To: +{site.waNumber}
              </span>
            </div>
            <pre className="mt-2.5 whitespace-pre-wrap break-words font-body text-[12.5px] leading-relaxed text-white/85">
              {previewMessage}
            </pre>
            <p className="mt-2 truncate font-mono text-[10px] text-wa/80">
              {whatsappHref}
            </p>
          </div>

          {error ? <p className="text-[13px] font-medium text-red-300">{error}</p> : null}

          <button
            type="submit"
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-wa px-6 text-[14px] font-extrabold uppercase tracking-wide text-ink transition-colors hover:bg-wa-hover"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Send Booking on WhatsApp
          </button>

          {submitted ? (
            <div className="rounded-xl border border-wa/40 bg-wa/10 p-3.5 text-[13px] text-white">
              <p className="flex items-center gap-2 font-bold text-wa">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Booking ready on WhatsApp!
              </p>
              <p className="mt-1 text-white/75">
                If WhatsApp didn&apos;t open automatically,{" "}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-ga-tracked="true"
                  onClick={() =>
                    trackEvent("whatsapp_click", {
                      source: "smart_booking_fallback_link",
                      service,
                    })
                  }
                  className="font-bold text-gear underline"
                >
                  tap here to open WhatsApp
                </a>
                .
              </p>
            </div>
          ) : null}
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
