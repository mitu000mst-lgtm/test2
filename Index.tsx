import HeaderNew from "@/components/layout/HeaderNew";
import FooterNew from "@/components/layout/FooterNew";
import HeroNew from "@/components/sections/HeroNew";
import Benefits from "@/components/sections/Benefits";
import HowItWorks from "@/components/sections/HowItWorks";
import StatsCounter from "@/components/sections/StatsCounter";
import Testimonials from "@/components/sections/Testimonials";
import CTANew from "@/components/sections/CTANew";

const SectionDivider = () => (
  <div className="container-narrow px-4">
    <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
  </div>
);

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderNew />
      <main className="pt-16">
        <div className="animate-fade-in" style={{ animationDelay: "0ms", animationFillMode: "both" }}>
          <HeroNew />
        </div>
        <SectionDivider />
        <div className="animate-fade-in" style={{ animationDelay: "100ms", animationFillMode: "both" }}>
          <StatsCounter />
        </div>
        <SectionDivider />
        <div className="animate-fade-in" style={{ animationDelay: "200ms", animationFillMode: "both" }}>
          <Benefits />
        </div>
        <SectionDivider />
        <div className="animate-fade-in" style={{ animationDelay: "300ms", animationFillMode: "both" }}>
          <HowItWorks />
        </div>
        <SectionDivider />
        <section id="testimonials" className="animate-fade-in" style={{ animationDelay: "400ms", animationFillMode: "both" }}>
          <Testimonials />
        </section>
        <SectionDivider />
        <div className="animate-fade-in" style={{ animationDelay: "500ms", animationFillMode: "both" }}>
          <CTANew />
        </div>
      </main>
      <FooterNew />
    </div>
  );
};

export default Index;
