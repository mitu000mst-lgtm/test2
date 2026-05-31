import { useState, useEffect } from "react";
import HeaderNew from "@/components/layout/HeaderNew";
import FooterNew from "@/components/layout/FooterNew";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useAppSettings } from "@/hooks/use-app-settings";
import PageLoadingScreen from "@/components/PageLoadingScreen";

const faqItems = [
  {
    question: "Wie funktioniert die Anmeldung?",
    answer: "Der Bewerbungsprozess ist in 3 einfache Schritte unterteilt: 1) Persönliche Daten eingeben, 2) Bankverbindung angeben, 3) Verifizierung durchführen. Nach erfolgreicher Prüfung erhalten Sie eine E-Mail mit allen weiteren Informationen."
  },
  {
    question: "Welche Voraussetzungen muss ich erfüllen?",
    answer: "Sie benötigen lediglich ein Smartphone oder einen Computer mit stabiler Internetverbindung. Vorkenntnisse sind nicht erforderlich – wir erklären Ihnen alles Schritt für Schritt."
  },
  {
    question: "Wie viel kann ich verdienen?",
    answer: "Die Vergütung liegt bei 20-35€ pro Stunde, abhängig von der Art der Aufgabe. Die genaue Vergütung wird vor jeder Aufgabe transparent angezeigt."
  },
  {
    question: "Wie erhalte ich meine Vergütung?",
    answer: "Die Auszahlung erfolgt bequem per Banküberweisung. Die Vergütung wird pünktlich zum Monatsende auf Ihr Konto überwiesen."
  },
  {
    question: "Welche Aufgaben werde ich ausführen?",
    answer: "Die Aufgaben variieren je nach Projekt und umfassen z.B. Datenerfassung, Online-Recherchen, Texteingabe, Qualitätskontrolle und administrative Tätigkeiten. Alle Aufgaben sind einfach verständlich und werden detailliert erklärt."
  },
  {
    question: "Kann ich auch am Wochenende arbeiten?",
    answer: "Ja, Sie können Ihre Arbeitszeit flexibel einteilen. Arbeiten Sie wann es Ihnen passt – morgens, abends oder am Wochenende."
  },
  {
    question: "Was passiert, wenn ich eine Aufgabe nicht abschließen kann?",
    answer: "Kein Problem – Sie können eine Aufgabe jederzeit pausieren oder abbrechen. Allerdings erhalten Sie nur eine Vergütung für vollständig abgeschlossene Aufgaben."
  }
];

const FAQ = () => {
  const { isLoading } = useAppSettings();
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isLoading) {
        setShowLoading(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    if (!isLoading && showLoading) {
      const timer = setTimeout(() => setShowLoading(false), 800);
      return () => clearTimeout(timer);
    }
  }, [isLoading, showLoading]);

  if (showLoading || isLoading) {
    return <PageLoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-background">
      <HeaderNew />
      <main className="pt-16">
        {/* Hero Section */}
        <section className="bg-background py-8 md:py-10 animate-fade-in" style={{ animationDelay: "0ms", animationFillMode: "both" }}>
          <div className="container-narrow px-4 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium mb-4">
              <span>❓</span>
              <span>Häufig gestellte Fragen</span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-3">
              Haben Sie <span className="text-primary">Fragen?</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Hier finden Sie Antworten auf die häufigsten Fragen rund um unsere Plattform.
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-6 md:py-8 animate-fade-in" style={{ animationDelay: "150ms", animationFillMode: "both" }}>
          <div className="container-narrow px-4">
            <div className="max-w-3xl mx-auto">
              <Accordion type="single" collapsible className="space-y-4">
                {faqItems.map((item, index) => (
                  <AccordionItem 
                    key={index} 
                    value={`item-${index}`}
                    className="bg-card rounded-xl border border-border px-6 shadow-sm animate-fade-in"
                    style={{ animationDelay: `${200 + index * 80}ms`, animationFillMode: "both" }}
                  >
                    <AccordionTrigger className="text-left font-semibold text-foreground hover:no-underline py-5">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground pb-5">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>
      </main>
      <FooterNew />
    </div>
  );
};

export default FAQ;
