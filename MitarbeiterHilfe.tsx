import { useState } from "react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Shield, 
  ClipboardCheck, 
  Star, 
  Video, 
  Clock, 
  FileUp, 
  Wallet,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Info,
  HelpCircle,
  BookOpen,
  UserPlus
} from "lucide-react";

interface ProcessStep {
  id: string;
  number: number;
  title: string;
  description: string;
  icon: React.ElementType;
  details: string[];
  tips?: string[];
  warning?: string;
}


const kycSteps: ProcessStep[] = [
  {
    id: "kyc-1",
    number: 1,
    title: "Zur Verifizierung navigieren",
    description: "Nach der Registrierung wirst du aufgefordert, deine Identität zu verifizieren.",
    icon: Shield,
    details: [
      "Im Dashboard siehst du einen Hinweis zur KYC-Verifizierung",
      "Klicke auf 'Jetzt verifizieren' oder navigiere zu 'Verifizierung' in der Sidebar",
      "Die Verifizierung ist erforderlich, um Aufgaben anzunehmen"
    ],
    warning: "Ohne KYC-Verifizierung kannst du keine Aufgaben bearbeiten oder Auszahlungen beantragen."
  },
  {
    id: "kyc-2",
    number: 2,
    title: "Ausweisdokument hochladen",
    description: "Lade ein gültiges Ausweisdokument (Personalausweis oder Reisepass) hoch.",
    icon: FileUp,
    details: [
      "Wähle den Dokumenttyp (Personalausweis oder Reisepass)",
      "Lade die Vorderseite des Dokuments hoch",
      "Lade die Rückseite des Dokuments hoch (bei Personalausweis)",
      "Achte auf gute Bildqualität und Lesbarkeit"
    ],
    tips: [
      "Verwende ein gut beleuchtetes Foto",
      "Stelle sicher, dass alle Ecken des Dokuments sichtbar sind",
      "Vermeide Reflexionen und Unschärfe"
    ]
  },
  {
    id: "kyc-3",
    number: 3,
    title: "Überprüfung abwarten",
    description: "Nach dem Upload wird dein Antrag von unserem Team geprüft.",
    icon: Clock,
    details: [
      "Die Prüfung erfolgt in der Regel innerhalb von 24-48 Stunden",
      "Du erhältst eine Benachrichtigung über den Status",
      "Bei Fragen kontaktiere den Support"
    ],
    tips: ["Du kannst den Status jederzeit im Dashboard einsehen"]
  }
];

const taskSteps: ProcessStep[] = [
  {
    id: "task-1",
    number: 1,
    title: "Aufgabe auswählen",
    description: "Wähle eine verfügbare Aufgabe aus der Liste der Standard-Jobs.",
    icon: ClipboardCheck,
    details: [
      "Navigiere zu 'Meine Aufträge' in der Sidebar",
      "Scrolle zu 'Verfügbare Standard-Jobs'",
      "Klicke auf eine Aufgabe, um Details zu sehen",
      "Klicke auf 'Aufgabe annehmen' um sie zu starten"
    ],
    tips: ["Starter-Jobs sind besonders für Anfänger geeignet"]
  },
  {
    id: "task-2",
    number: 2,
    title: "Arbeitsschritte durchführen",
    description: "Folge den angezeigten Arbeitsschritten der Aufgabe.",
    icon: CheckCircle2,
    details: [
      "Klicke auf 'Aufgabe starten' oder 'Aufgabe fortsetzen'",
      "Lese jeden Arbeitsschritt sorgfältig durch",
      "Führe die beschriebenen Aktionen aus",
      "Klicke auf 'Weiter' um zum nächsten Schritt zu gelangen"
    ],
    tips: ["Du kannst die Aufgabe jederzeit pausieren und später fortsetzen"]
  },
  {
    id: "task-3",
    number: 3,
    title: "Erste Bewertung abgeben",
    description: "Nach den Arbeitsschritten gibst du eine Bewertung ab.",
    icon: Star,
    details: [
      "Bewerte Design, Benutzerfreundlichkeit und Inhalte",
      "Verwende die Sternebewertung (1-5 Sterne)",
      "Gib konstruktives Feedback im Textfeld",
      "Klicke auf 'Bewertung absenden'"
    ]
  },
  {
    id: "task-4",
    number: 4,
    title: "Video-Ident Zustimmung",
    description: "Wenn die Aufgabe einen Video-Ident erfordert, erhältst du eine Zustimmungsabfrage.",
    icon: Video,
    details: [
      "Lies die Informationen zum Video-Ident sorgfältig",
      "Klicke auf 'Zustimmen und fortfahren'",
      "Der Video-Ident-Prozess wird vorbereitet"
    ],
    warning: "Bei Ablehnung wird die Aufgabe abgebrochen."
  },
  {
    id: "task-5",
    number: 5,
    title: "Testdaten erhalten",
    description: "Warte auf die Zuweisung der Testdaten durch das Admin-Team.",
    icon: Clock,
    details: [
      "Du siehst den Status 'Demo-Daten werden vorbereitet'",
      "Sobald Daten zugewiesen sind, erscheinen: Telefonnummer, E-Mail, Passwort, Ident-Code",
      "SMS werden automatisch in Echtzeit angezeigt",
      "Klicke auf 'Ident-Prozess öffnen' um fortzufahren"
    ],
    tips: [
      "Die Seite aktualisiert sich automatisch alle 10 Sekunden",
      "Bei neuen SMS ertönt ein akustisches Signal"
    ]
  },
  {
    id: "task-6",
    number: 6,
    title: "Video-Ident durchführen",
    description: "Führe den Video-Ident-Prozess mit den erhaltenen Testdaten durch.",
    icon: Video,
    details: [
      "Öffne den Ident-Link",
      "Folge den Anweisungen im Video-Ident-Portal",
      "Verwende die zugewiesenen Testdaten",
      "Schließe den Prozess erfolgreich ab"
    ],
    tips: ["Halte einen gültigen Ausweis bereit"]
  },
  {
    id: "task-7",
    number: 7,
    title: "Video-Chat Bewertung",
    description: "Nach dem Video-Ident bewertest du die Erfahrung.",
    icon: Star,
    details: [
      "Bewerte die Video-Chat-Erfahrung mit Sternen",
      "Gib Feedback zur Qualität des Prozesses",
      "Klicke auf 'Bewertung absenden'"
    ]
  },
  {
    id: "task-8",
    number: 8,
    title: "Dokumente hochladen",
    description: "Lade die erforderlichen Dokumente für die Aufgabe hoch.",
    icon: FileUp,
    details: [
      "Sieh dir die Liste der benötigten Dokumente an",
      "Lade jedes Dokument einzeln hoch",
      "Warte auf die Bestätigung für jedes Dokument",
      "Klicke auf 'Aufgabe abschließen'"
    ],
    warning: "Alle erforderlichen Dokumente müssen hochgeladen werden."
  }
];

const payoutSteps: ProcessStep[] = [
  {
    id: "payout-1",
    number: 1,
    title: "14-Tage-Wartezeit",
    description: "Nach der Registrierung musst du 14 Tage warten, bevor du Auszahlungen beantragen kannst.",
    icon: Clock,
    details: [
      "Die Wartezeit beginnt mit der Registrierung",
      "Ein Fortschrittsbalken zeigt die verbleibende Zeit",
      "Nach 14 Tagen wird die Auszahlung freigeschaltet"
    ],
    warning: "Diese Wartezeit dient der Sicherheit und kann nicht übersprungen werden."
  },
  {
    id: "payout-2",
    number: 2,
    title: "Profildaten vervollständigen",
    description: "Stelle sicher, dass alle erforderlichen Daten in deinem Profil hinterlegt sind.",
    icon: UserPlus,
    details: [
      "Navigiere zu 'Profil' in der Sidebar",
      "Fülle folgende Felder aus:",
      "- Steuer-ID / Steuernummer",
      "- Sozialversicherungsnummer",
      "- Krankenkasse",
      "- Bankverbindung (IBAN, BIC)"
    ]
  },
  {
    id: "payout-3",
    number: 3,
    title: "Verifizierungs-Selfie erstellen",
    description: "Für die Auszahlung benötigst du ein spezielles Verifizierungs-Selfie.",
    icon: Shield,
    details: [
      "Schreibe auf ein Blatt Papier:",
      "- Aktuelles Datum",
      "- Auszahlungsbetrag",
      "- Referenz: 'Codexa Auszahlung'",
      "- Deinen vollständigen Namen",
      "- Deine Adresse",
      "Mache ein Selfie, auf dem du und der Zettel gut erkennbar sind"
    ],
    tips: [
      "Achte auf gute Beleuchtung",
      "Halte den Zettel neben dein Gesicht",
      "Alle Informationen müssen lesbar sein"
    ]
  },
  {
    id: "payout-4",
    number: 4,
    title: "Auszahlung beantragen",
    description: "Beantrage deine Auszahlung über das Auszahlungsformular.",
    icon: Wallet,
    details: [
      "Navigiere zu 'Auszahlung' in der Sidebar",
      "Gib den gewünschten Betrag ein",
      "Lade dein Verifizierungs-Selfie hoch",
      "Klicke auf 'Auszahlung beantragen'"
    ],
    warning: "Der Betrag darf dein verfügbares Guthaben nicht überschreiten."
  },
  {
    id: "payout-5",
    number: 5,
    title: "Auf Bearbeitung warten",
    description: "Dein Antrag wird von unserem Team geprüft und bearbeitet.",
    icon: Clock,
    details: [
      "Du erhältst eine Bestätigung deines Antrags",
      "Die Bearbeitung erfolgt in der Regel innerhalb von 3-5 Werktagen",
      "Du kannst den Status im Auszahlungsbereich einsehen"
    ]
  }
];

const ProcessSection = ({ 
  title, 
  description, 
  steps, 
  icon: Icon 
}: { 
  title: string; 
  description: string; 
  steps: ProcessStep[];
  icon: React.ElementType;
}) => {
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Icon className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <Card 
            key={step.id}
            className={`cursor-pointer transition-all ${
              expandedStep === step.id ? 'ring-2 ring-primary' : 'hover:shadow-md'
            }`}
            onClick={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm">
                  {step.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-foreground">{step.title}</h4>
                    <ChevronRight 
                      className={`h-5 w-5 text-muted-foreground transition-transform ${
                        expandedStep === step.id ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
                  
                  {expandedStep === step.id && (
                    <div className="mt-4 space-y-4">
                      {/* Details */}
                      <div className="bg-muted/50 rounded-lg p-4">
                        <h5 className="font-medium text-foreground mb-2 flex items-center gap-2">
                          <BookOpen className="h-4 w-4" />
                          Detaillierte Anleitung
                        </h5>
                        <ul className="space-y-2">
                          {step.details.map((detail, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                              {detail}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Tips */}
                      {step.tips && step.tips.length > 0 && (
                        <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-4">
                          <h5 className="font-medium text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-2">
                            <Info className="h-4 w-4" />
                            Tipps
                          </h5>
                          <ul className="space-y-1">
                            {step.tips.map((tip, idx) => (
                              <li key={idx} className="text-sm text-blue-600 dark:text-blue-400">
                                💡 {tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Warning */}
                      {step.warning && (
                        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4">
                          <h5 className="font-medium text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />
                            Wichtig
                          </h5>
                          <p className="text-sm text-amber-600 dark:text-amber-400">
                            {step.warning}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

const MitarbeiterHilfe = () => {
  return (
    <MitarbeiterLayout title="Hilfe & Anleitungen" subtitle="Schritt-für-Schritt-Anleitungen für alle wichtigen Prozesse">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Schnellzugriff
            </CardTitle>
            <CardDescription>
              Klicke auf einen Bereich, um direkt zur Anleitung zu springen
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
                <a href="#kyc">
                  <Shield className="h-6 w-6 text-primary" />
                  <span className="text-sm">KYC-Verifizierung</span>
                </a>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
                <a href="#aufgaben">
                  <ClipboardCheck className="h-6 w-6 text-primary" />
                  <span className="text-sm">Aufgaben</span>
                </a>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" asChild>
                <a href="#auszahlung">
                  <Wallet className="h-6 w-6 text-primary" />
                  <span className="text-sm">Auszahlung</span>
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tabs with sections */}
        <Tabs defaultValue="kyc" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="kyc" id="kyc">
              <Shield className="h-4 w-4 mr-2 hidden sm:inline" />
              KYC
            </TabsTrigger>
            <TabsTrigger value="aufgaben" id="aufgaben">
              <ClipboardCheck className="h-4 w-4 mr-2 hidden sm:inline" />
              Aufgaben
            </TabsTrigger>
            <TabsTrigger value="auszahlung" id="auszahlung">
              <Wallet className="h-4 w-4 mr-2 hidden sm:inline" />
              Auszahlung
            </TabsTrigger>
          </TabsList>


          <TabsContent value="kyc">
            <Card>
              <CardContent className="pt-6">
                <ProcessSection
                  title="KYC-Verifizierung"
                  description="So verifizierst du deine Identität"
                  steps={kycSteps}
                  icon={Shield}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="aufgaben">
            <Card>
              <CardContent className="pt-6">
                <ProcessSection
                  title="Aufgaben bearbeiten"
                  description="So führst du Aufgaben Schritt für Schritt durch"
                  steps={taskSteps}
                  icon={ClipboardCheck}
                />

                {/* Task Flow Diagram */}
                <div className="mt-8 pt-6 border-t">
                  <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Info className="h-5 w-5 text-primary" />
                    Aufgaben-Ablauf im Überblick
                  </h4>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                    <Badge variant="secondary" className="py-2">Arbeitsschritte</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="secondary" className="py-2">Erste Bewertung</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="secondary" className="py-2">Video-Zustimmung</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="secondary" className="py-2">Testdaten</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="secondary" className="py-2">Video-Bewertung</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge variant="secondary" className="py-2">Dokumente</Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    <Badge className="py-2 bg-green-500">Abgeschlossen</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="auszahlung">
            <Card>
              <CardContent className="pt-6">
                <ProcessSection
                  title="Auszahlung beantragen"
                  description="So beantragst du deine Auszahlung"
                  steps={payoutSteps}
                  icon={Wallet}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* FAQ Link */}
        <Card className="bg-muted/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <HelpCircle className="h-8 w-8 text-primary" />
                <div>
                  <h3 className="font-semibold text-foreground">Noch Fragen?</h3>
                  <p className="text-sm text-muted-foreground">
                    Besuche unsere FAQ oder kontaktiere den Support
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" asChild>
                  <a href="/faq">FAQ</a>
                </Button>
                <Button asChild>
                  <a href="/mitarbeiter/support">Support</a>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterHilfe;
