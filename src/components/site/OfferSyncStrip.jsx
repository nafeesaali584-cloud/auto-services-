import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Tag } from "lucide-react";
import { OFFER_BANNER_TEXT } from "@/data/coreServices";
import { buildHomeBookingHref, requestBookingFocus } from "@/lib/bookingBus";
import { cn } from "@/lib/utils";

export default function OfferSyncStrip({ tone = "dark", className }) {
  const navigate = useNavigate();

  const handleClaim = () => {
    const scrolled = requestBookingFocus({ applyOffer: true });
    if (!scrolled) {
      navigate(buildHomeBookingHref({ applyOffer: true }));
    }
  };

  return (
    <div
      className={cn(
        "ca-offer-strip flex flex-col items-start justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6",
        tone === "light" && "ca-offer-strip--light",
        className
      )}
    >
      <div className="flex items-start gap-3 sm:items-center">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gear text-ink sm:mt-0">
          <Tag className="h-4 w-4" strokeWidth={2.5} />
        </span>
        <p className="text-[13.5px] font-bold leading-snug text-white sm:text-[14.5px]">
          {OFFER_BANNER_TEXT}
        </p>
      </div>

      <button
        type="button"
        onClick={handleClaim}
        className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gear px-5 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.12em] text-ink transition-colors hover:bg-gear-hover sm:w-auto"
      >
        Claim Offer &amp; Book
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}
