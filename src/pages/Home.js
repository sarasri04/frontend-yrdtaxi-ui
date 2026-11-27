import React from "react";
import HeroSection from "../components/HeroSection";
import BookingSection from "../components/BookingSection";
import Features from "../components/Features";
import Tariffs from "../components/Tariffs";
import { useTranslation } from "react-i18next";


import RoutesSection from "../components/RoutesSection";


function Home() {

   const { t } = useTranslation();

   
  return (
    <div id="home">

      {/* 1. Hero — big banner with stats */}
      <HeroSection />

      {/* 2. Book Your Taxi — form + trust panel */}
      <BookingSection />

      {/* 3. Why Choose Us — 6 feature cards */}
      <Features />

      {/* 4. Our Fleet & Tariffs */}
      <Tariffs />

      <RoutesSection />

    </div>
  );
}

export default Home;
