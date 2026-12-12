import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  Tag,
  X,
} from "lucide-react";
import WhatsAppIcon from "@/components/site/WhatsAppIcon";
import {
  BOOKING_TIME_SLOTS,
  CORE_SERVICES,
  OFFER_BANNER_TEXT,
  PRICE_BADGE_TEXT,
  PRICE_SUBTEXT,
  WORKSHOP_HOURS_NOTE,
  getLocalDateISO,
  isSundayDate,
} from "@/data/coreServices";
import { formatBookingWhatsAppMessage, site, waBookingUrl } from "@/data/site";
import { buildHomeBookingHref, requestBookingFocus } from "@/lib/bookingBus";
import { trackEvent } from "@/lib/analytics";
import { sendBookingWebhook } from "@/lib/bookingWebhook";

const WELCOME_MSG = {
  id: "welcome",
  sender: "bot",
  type: "welcome",
  text: "Hi! Welcome to Creative Auto Services (Al Quoz). How can I help you today?",
};

const QUICK_MENU = [
  { key: "prices", label: "Starting Prices" },
  { key: "offer", label: "Current Offer (20% Off)" },
  { key: "book", label: "Book a Service" },
  { key: "hours", label: "Hours & Location" },
];

const CHAT_SERVICE_OPTIONS = [
  ...CORE_SERVICES.map((c) => c.label),
  "Diagnostics / Other",
];

function formatReadableDay(offset) {
  const iso = getLocalDateISO(offset);
  const label = offset === 0 ? "Today" : "Tomorrow";
  return { label: `${label} (${iso})`, value: iso };
}

function getNextSaturdayISO() {
  const now = new Date();
  const day = now.getDay();
  const delta = (6 - day + 7) % 7 || 7;
  return getLocalDateISO(delta);
}

export default function CreativeAutoChatbot() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [bookingStep, setBookingStep] = useState(0); // 0=idle, 1=service, 2=car, 3=day, 4=slot, 5=done
  const [bookingDraft, setBookingDraft] = useState({
    service: "",
    carModel: "",
    date: "",
    timeSlot: "",
  });
  const [carInput, setCarInput] = useState("");
  const [customDate, setCustomDate] = useState(getLocalDateISO(0));
  const [inputError, setInputError] = useState("");

  const scrollRef = useRef(null);
  const msgCounter = useRef(1);
  const todayISO = getLocalDateISO(0);

  const nextId = (prefix) => {
    msgCounter.current += 1;
    return `${prefix}-${msgCounter.current}`;
  };

  useEffect(() => {
    if (!open || !scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, bookingStep, open]);

  const appendMessages = (...items) => {
    setMessages((prev) => [...prev, ...items]);
  };

  const resetChat = () => {
    setMessages([WELCOME_MSG]);
    setBookingStep(0);
    setBookingDraft({ service: "", carModel: "", date: "", timeSlot: "" });
    setCarInput("");
    setCustomDate(getLocalDateISO(0));
    setInputError("");
  };

  const jumpToFormBooking = ({ service, applyOffer = true } = {}) => {
    setOpen(false);
    const scrolled = requestBookingFocus({ service, applyOffer });
    if (!scrolled) {
      navigate(buildHomeBookingHref({ service, applyOffer }));
    }
  };

  const startGuidedBooking = (userLabel = "Book a Service") => {
    trackEvent("chatbot_booking_started", { source: "creative_auto_chatbot" });
    setBookingDraft({ service: "", carModel: "", date: "", timeSlot: "" });
    setCarInput("");
    setCustomDate(getLocalDateISO(0));
    setInputError("");
    setBookingStep(1);
    appendMessages(
      { id: nextId("u"), sender: "user", text: userLabel },
      {
        id: nextId("b"),
        sender: "bot",
        type: "step1",
        text: "Step 1 of 4: Which service does your car need?",
      }
    );
  };

  const handleQuickAction = (key) => {
    setInputError("");

    if (key === "prices") {
      setBookingStep(0);
      appendMessages(
        { id: nextId("u"), sender: "user", text: "Starting Prices" },
        { id: nextId("b"), sender: "bot", type: "prices" }
      );
      return;
    }

    if (key === "offer") {
      setBookingStep(0);
      appendMessages(
        { id: nextId("u"), sender: "user", text: "Current Offer (20% Off)" },
        { id: nextId("b"), sender: "bot", type: "offer" }
      );
      return;
    }

    if (key === "book") {
      startGuidedBooking("Book a Service");
      return;
    }

    if (key === "hours") {
      setBookingStep(0);
      appendMessages(
        { id: nextId("u"), sender: "user", text: "Hours & Location" },
        { id: nextId("b"), sender: "bot", type: "hours" }
      );
    }
  };

  const handleSelectService = (serviceLabel) => {
    setBookingDraft((d) => ({ ...d, service: serviceLabel }));
    setBookingStep(2);
    appendMessages(
      { id: nextId("u"), sender: "user", text: serviceLabel },
      {
        id: nextId("b"),
        sender: "bot",
        type: "step2",
        text: "Step 2 of 4: What is your car make & model? (e.g. BMW X5 2021, Nissan Patrol)",
      }
    );
  };

  const handleCarSubmit = (e) => {
    e.preventDefault();
    const cleaned = carInput.trim();
    if (!cleaned) {
      setInputError("Please enter your car make & model.");
      return;
    }
    setInputError("");
    setBookingDraft((d) => ({ ...d, carModel: cleaned }));
    setCarInput("");
    setBookingStep(3);
    appendMessages(
      { id: nextId("u"), sender: "user", text: cleaned },
      {
        id: nextId("b"),
        sender: "bot",
        type: "step3",
        text: "Step 3 of 4: Which preferred day works best?",
      }
    );
  };

  const handleSelectDay = (dateValue, displayLabel) => {
    const minDate = getLocalDateISO(0);
    if (!dateValue || dateValue < minDate) {
      setInputError("Please choose today or an upcoming date.");
      return;
    }
    setInputError("");
    setBookingDraft((d) => ({ ...d, date: dateValue }));
    setBookingStep(4);
    appendMessages(
      { id: nextId("u"), sender: "user", text: displayLabel || dateValue },
      {
        id: nextId("b"),
        sender: "bot",
        type: "step4",
        text: isSundayDate(dateValue)
          ? "Step 4 of 4: Sunday selected (we confirm first thing Monday morning). Choose your preferred time slot:"
          : "Step 4 of 4: Choose your preferred time slot (Mon–Sat, 8:00 AM–6:00 PM):",
      }
    );
  };

  const handleSelectSlot = (slot) => {
    const completed = {
      ...bookingDraft,
      timeSlot: slot,
    };
    setBookingDraft(completed);
    setBookingStep(5);
    appendMessages(
      { id: nextId("u"), sender: "user", text: slot },
      {
        id: nextId("b"),
        sender: "bot",
        type: "summary",
        booking: completed,
      }
    );
  };

  const dayOptions = useMemo(() => {
    const today = formatReadableDay(0);
    const tomorrow = formatReadableDay(1);
    const satISO = getNextSaturdayISO();
    const list = [today, tomorrow];
    if (satISO !== today.value && satISO !== tomorrow.value) {
      list.push({ label: `This Saturday (${satISO})`, value: satISO });
    }
    return list;
  }, []);

  return (
    <>
      {open ? (
        <section
          id="creative-auto-chatbot"
          aria-label="Creative Auto 24/7 Assistant"
          className="ca-chatbot-panel"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#12181D] px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="ca-chatbot-dot shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-heading text-[14px] font-extrabold tracking-tight text-white">
                  Creative Auto 24/7 Assistant
                </p>
                <p className="truncate text-[11px] text-white/60">
                  Online 24/7 · Al Quoz, Dubai (Since 1998)
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={resetChat}
                aria-label="Reset chat"
                title="Reset chat"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-gear hover:text-gear"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/70 transition-colors hover:border-gear hover:text-gear"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="ca-chatbot-messages">
            {messages.map((msg) => {
              if (msg.sender === "user") {
                return (
                  <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--user">
                    {msg.text}
                  </div>
                );
              }

              if (msg.type === "prices") {
                return (
                  <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--bot space-y-2.5">
                    <p className="font-bold text-gear">Core Service Starting Prices</p>
                    <ul className="space-y-1.5 text-[12.5px]">
                      {CORE_SERVICES.map((core) => (
                        <li
                          key={core.key}
                          className="flex items-center justify-between gap-2 border-b border-white/10 pb-1 last:border-b-0 last:pb-0"
                        >
                          <span className="font-semibold text-white">{core.label}</span>
                          <span className="font-mono text-[11px] font-bold text-gear">
                            {PRICE_BADGE_TEXT}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11.5px] text-white/70">
                      Free inspection with every repair · {PRICE_SUBTEXT}.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startGuidedBooking("Book a Service")}
                        className="rounded-full bg-gear px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase tracking-wide text-ink hover:bg-gear-hover"
                      >
                        Book a Service
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToFormBooking({ applyOffer: true })}
                        className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white/85 hover:border-gear hover:text-gear"
                      >
                        Booking Form
                      </button>
                    </div>
                  </div>
                );
              }

              if (msg.type === "offer") {
                return (
                  <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--bot space-y-2.5">
                    <p className="flex items-center gap-1.5 font-bold text-gear">
                      <Tag className="h-3.5 w-3.5" /> Current Workshop Offer
                    </p>
                    <p className="text-[12.5px] font-semibold text-white">{OFFER_BANNER_TEXT}</p>
                    <p className="text-[11.5px] text-white/70">
                      {WORKSHOP_HOURS_NOTE}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => jumpToFormBooking({ applyOffer: true })}
                        className="inline-flex items-center gap-1 rounded-full bg-gear px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase tracking-wide text-ink hover:bg-gear-hover"
                      >
                        Claim Offer &amp; Book
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startGuidedBooking("Book with 20% Off")}
                        className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white/85 hover:border-gear hover:text-gear"
                      >
                        Book in Chat
                      </button>
                    </div>
                  </div>
                );
              }

              if (msg.type === "hours") {
                return (
                  <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--bot space-y-2">
                    <p className="flex items-center gap-1.5 font-bold text-gear">
                      <Clock className="h-3.5 w-3.5" /> Hours &amp; Location
                    </p>
                    <p className="text-[12.5px]">
                      <strong>Creative Auto Services</strong> · Al Quoz, Dubai (Since 1998)
                    </p>
                    <p className="text-[12.5px] text-white/85">
                      <strong>Hours:</strong> Mon–Sat, 8:00 AM – 6:00 PM
                    </p>
                    <p className="text-[11.5px] text-white/70">
                      After-6 PM and Sunday bookings are captured with full details and confirmed first thing next morning.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={site.mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-white/85 hover:border-gear hover:text-gear"
                      >
                        <MapPin className="h-3 w-3 text-gear" /> Google Maps
                      </a>
                      <button
                        type="button"
                        onClick={() => startGuidedBooking("Book a Service")}
                        className="rounded-full bg-gear px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase tracking-wide text-ink hover:bg-gear-hover"
                      >
                        Book a Service
                      </button>
                    </div>
                  </div>
                );
              }

              if (msg.type === "summary" && msg.booking) {
                const waText = formatBookingWhatsAppMessage({
                  carModel: msg.booking.carModel,
                  service: msg.booking.service,
                  date: msg.booking.date,
                  timeSlot: msg.booking.timeSlot,
                  applyOffer: true,
                  source: "Creative Auto 24/7 Assistant",
                });
                const waHref = waBookingUrl(waText);

                return (
                  <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--bot space-y-2.5">
                    <p className="flex items-center gap-1.5 font-bold text-wa">
                      <CalendarClock className="h-4 w-4" /> Booking Ready!
                    </p>
                    <div className="rounded-xl border border-white/10 bg-[#0A0E11] p-3 text-[12px] leading-relaxed">
                      <p><span className="text-white/55">Service:</span> {msg.booking.service}</p>
                      <p><span className="text-white/55">Car Model:</span> {msg.booking.carModel}</p>
                      <p><span className="text-white/55">Date:</span> {msg.booking.date}</p>
                      <p><span className="text-white/55">Time Slot:</span> {msg.booking.timeSlot}</p>
                      <p className="mt-1 font-semibold text-gear">
                        Offer: 20% Off Labour + Free Pick-up
                      </p>
                    </div>
                    <p className="text-[11px] text-white/65">
                      After-hours &amp; Sunday bookings are captured with full details and confirmed first thing next morning.
                    </p>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-ga-tracked="true"
                      onClick={() => {
                        trackEvent("whatsapp_click", {
                          source: "chatbot_booking_complete",
                          service: msg.booking.service,
                        });
                        sendBookingWebhook({
                          carModel: msg.booking.carModel,
                          service: msg.booking.service,
                          preferredDate: msg.booking.date,
                          timeSlot: msg.booking.timeSlot,
                          offer: "20% Off Labour + Free Pick-up",
                          source: "24/7 Chatbot",
                        });
                      }}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-wa px-4 py-2 text-[12px] font-extrabold uppercase tracking-wide text-ink transition-colors hover:bg-wa-hover"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      Send Booking on WhatsApp
                    </a>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="ca-chatbot-bubble ca-chatbot-bubble--bot">
                  {msg.text}
                </div>
              );
            })}
          </div>

          {/* Interactive Controls Footer */}
          <div className="border-t border-white/10 bg-[#12181D] p-3">
            {bookingStep === 1 ? (
              <div className="flex flex-wrap gap-1.5">
                {CHAT_SERVICE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectService(opt)}
                    className="rounded-full border border-gear/45 bg-gear/10 px-3 py-1.5 text-[11.5px] font-bold text-gear transition-colors hover:bg-gear hover:text-ink"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : null}

            {bookingStep === 2 ? (
              <form onSubmit={handleCarSubmit} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={carInput}
                    onChange={(e) => {
                      setCarInput(e.target.value);
                      if (inputError) setInputError("");
                    }}
                    placeholder="e.g. BMW X5 2021"
                    className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[13px] text-white placeholder-white/40 outline-none focus:border-gear"
                    autoFocus
                  />
                  <button
                    type="submit"
                    aria-label="Send car model"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gear text-ink hover:bg-gear-hover"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                {inputError ? <p className="text-[11.5px] text-red-300">{inputError}</p> : null}
              </form>
            ) : null}

            {bookingStep === 3 ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {dayOptions.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => handleSelectDay(d.value, d.label)}
                      className="rounded-full border border-gear/45 bg-gear/10 px-3 py-1.5 text-[11.5px] font-bold text-gear transition-colors hover:bg-gear hover:text-ink"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    aria-label="Pick another preferred date"
                    min={todayISO}
                    value={customDate}
                    onChange={(e) => {
                      setCustomDate(e.target.value);
                      if (inputError) setInputError("");
                    }}
                    className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12.5px] text-white outline-none focus:border-gear"
                  />
                  <button
                    type="button"
                    onClick={() => handleSelectDay(customDate, customDate)}
                    className="shrink-0 rounded-full bg-gear px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase text-ink hover:bg-gear-hover"
                  >
                    Use Date
                  </button>
                </div>
                {inputError ? <p className="text-[11.5px] text-red-300">{inputError}</p> : null}
              </div>
            ) : null}

            {bookingStep === 4 ? (
              <div className="flex flex-wrap gap-1.5">
                {BOOKING_TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleSelectSlot(slot)}
                    className="rounded-full border border-gear/45 bg-gear/10 px-3 py-1.5 text-[11.5px] font-bold text-gear transition-colors hover:bg-gear hover:text-ink"
                  >
                    {slot}
                  </button>
                ))}
              </div>
            ) : null}

            {(bookingStep === 0 || bookingStep === 5) ? (
              <div className="flex flex-wrap gap-1.5">
                {QUICK_MENU.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleQuickAction(item.key)}
                    className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-bold text-white/90 transition-colors hover:border-gear hover:text-gear"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setBookingStep(0);
                    setInputError("");
                  }}
                  className="text-[11px] font-semibold text-white/55 underline-offset-2 hover:text-gear hover:underline"
                >
                  Back to quick menu
                </button>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* Launcher Button — compact pill so it stays clear of cards and footer links */}
      <div className="ca-chatbot-launcher">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="creative-auto-chatbot"
          aria-label="Creative Auto 24/7 Assistant"
          title="Creative Auto 24/7 Assistant"
          className="flex min-h-[42px] items-center gap-1.5 rounded-full border border-gear/55 bg-[#0A0E11]/95 px-3 py-2 text-white shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85)] backdrop-blur transition-transform duration-200 hover:scale-[1.03] hover:border-gear"
        >
          <span className="ca-chatbot-dot shrink-0" aria-hidden="true" />
          <MessageSquare className="h-4 w-4 text-gear" strokeWidth={2.5} />
          <span className="text-[11.5px] font-extrabold tracking-tight">
            24/7
          </span>
        </button>
      </div>
    </>
  );
}
