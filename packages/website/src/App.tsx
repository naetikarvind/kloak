import React from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { StatsRibbon } from './components/StatsRibbon';
import { BentoShowcaseSection } from './components/BentoShowcaseSection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { GeneratorDemo } from './components/GeneratorDemo';
import { ComparisonSection } from './components/ComparisonSection';
import { DownloadsSection } from './components/DownloadsSection';
import { PrivacySummarySection } from './components/PrivacySummarySection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { AuroraCanvas, BackgroundDesignReveal, ScrollProgressBar } from './components/reactbits';

export const App: React.FC = () => {
  return (
    <div style={{ minHeight: '100dvh', position: 'relative' }}>
      <ScrollProgressBar />
      <AuroraCanvas />
      <BackgroundDesignReveal />
      <div className="ambient-grid" aria-hidden="true" />
      <div className="ambient-noise" aria-hidden="true" />

      <Navbar />

      <main style={{ position: 'relative', zIndex: 2 }}>
        <Hero />
        <StatsRibbon />
        <BentoShowcaseSection />
        <ArchitectureSection />
        <GeneratorDemo />
        <ComparisonSection />
        <DownloadsSection />
        <PrivacySummarySection />
        <FaqSection />
      </main>

      <Footer />
    </div>
  );
};

export default App;
