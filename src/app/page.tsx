import React from 'react';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { Hero } from '../components/home/Hero';
import { StatsStrip } from '../components/home/StatsStrip';
import { TopicMarquee } from '../components/ui/TopicMarquee';
import { Highlights } from '../components/home/Highlights';
import { Tracks } from '../components/home/Tracks';
import { Process } from '../components/home/Process';
import { FirstMonth } from '../components/home/FirstMonth';
import { Faq } from '../components/home/Faq';
import { CallToAction } from '../components/home/CallToAction';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="main" className="flex-1">
        <Hero />
        <StatsStrip />
        <div className="mt-12 sm:mt-16">
          <TopicMarquee />
        </div>
        <Highlights />
        <Tracks />
        <Process />
        <FirstMonth />
        <Faq />
        <CallToAction />
      </main>
      <Footer />
    </div>
  );
}
