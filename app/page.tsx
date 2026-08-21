import { Nav, Footer, FloatingWhatsApp } from '@/components/landing/Chrome';
import { Hero } from '@/components/landing/Hero';
import {
  Problem,
  LiveDemo,
  Features,
  HowItWorks,
  Testimonials,
  FAQ,
  FinalCTA,
} from '@/components/landing/Sections';
import { Pricing } from '@/components/landing/Pricing';
import { listProjects } from '@/lib/projects';

export default function Home() {
  const projects = listProjects();

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Problem />
        <LiveDemo projects={projects} />
        <Features />
        <HowItWorks />
        <Pricing />
        <Testimonials />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
