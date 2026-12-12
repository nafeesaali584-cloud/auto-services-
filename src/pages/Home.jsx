import React from "react";
import { localBusinessSchema } from "@/data/schema";
import { faqSchema } from "@/data/schema";
import { homeFaqs } from "@/data/faqs";
import JsonLd from "@/components/site/JsonLd";
import { usePageMeta } from "@/components/site/Reveal";

import HeroCarousel from "@/components/home/HeroCarousel";
import LawAuthority from "@/components/home/LawAuthority";
import MarqueeTicker from "@/components/home/MarqueeTicker";
import ServiceMatrix from "@/components/home/ServiceMatrix";
import ClimateAdvisory from "@/components/home/ClimateAdvisory";
import ComparisonMatrix from "@/components/home/ComparisonMatrix";
import BrandShowcase from "@/components/home/BrandShowcase";
import JourneySteps from "@/components/home/JourneySteps";
import PricingPackages from "@/components/home/PricingPackages";
import CounterStrip from "@/components/home/CounterStrip";
import EquipmentShowcase from "@/components/home/EquipmentShowcase";
import ReviewsCarousel from "@/components/home/ReviewsCarousel";
import GalleryStrip from "@/components/home/GalleryStrip";
import FaqSection from "@/components/home/FaqSection";
import WorkshopFeed from "@/components/home/WorkshopFeed";
import RecoveryStrip from "@/components/home/RecoveryStrip";
import FinalConversion from "@/components/home/FinalConversion";

export default function Home() {
  usePageMeta(
    "Creative Auto Services | Luxury Car Repair & Service in Al Quoz, Dubai",
    "Creative Auto Services (Al Quoz, Dubai — since 1998): dealership-grade luxury car repair, transmission rebuilds, engine overhaul and AC service. Open Mon–Sat, 8:00 AM – 6:00 PM. Call +971 4 324 5000."
  );

  return (
    <>
      <JsonLd data={[localBusinessSchema(), faqSchema(homeFaqs)]} />
      <HeroCarousel />
      <LawAuthority />
      <MarqueeTicker />
      <ServiceMatrix />
      <ClimateAdvisory />
      <ComparisonMatrix />
      <BrandShowcase />
      <JourneySteps />
      <PricingPackages />
      <CounterStrip />
      <EquipmentShowcase />
      <ReviewsCarousel />
      <GalleryStrip />
      <FaqSection />
      <WorkshopFeed />
      <RecoveryStrip />
      <FinalConversion />
    </>
  );
}