import React from 'react';
import { ScrollProgressBar, AuroraCanvas, GridMotion } from './components/reactbits';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { StatsRibbon } from './components/StatsRibbon';
import { MacOSShowcaseSection } from './components/MacOSShowcaseSection';
import { ExtensionShowcaseSection } from './components/ExtensionShowcaseSection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { GeneratorDemo } from './components/GeneratorDemo';
import { ComparisonSection } from './components/ComparisonSection';
import { DownloadsSection } from './components/DownloadsSection';
import { PrivacySummarySection } from './components/PrivacySummarySection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';

export const App: React.FC = () => {
  return (
    <div style={{ minHeight: '100dvh', position: 'relative' }}>
      <ScrollProgressBar />
      <AuroraCanvas />
      <GridMotion />
      <div className="ambient-grid" aria-hidden="true" />
      <div className="ambient-noise" aria-hidden="true" />

      <Navbar />

      <main style={{ position: 'relative', zIndex: 2 }}>
        <Hero />
        <StatsRibbon />
        <MacOSShowcaseSection />
        <ExtensionShowcaseSection />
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
