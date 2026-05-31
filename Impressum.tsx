import { useState, useEffect } from "react";
import HeaderNew from "@/components/layout/HeaderNew";
import FooterNew from "@/components/layout/FooterNew";
import { useAppSettings } from "@/hooks/use-app-settings";
import PageLoadingScreen from "@/components/PageLoadingScreen";

const Impressum = () => {
  const { settings, isLoading } = useAppSettings();
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    // Show loading screen for at least 800ms for smooth transition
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

  // Parse managing directors into array
  const directors = settings.managing_directors
    ? settings.managing_directors.split(",").map((d) => d.trim())
    : [];

  return (
    <div className="min-h-screen bg-background">
      <HeaderNew />
      <main className="container-narrow section-padding pt-32">
        <div className="max-w-4xl mx-auto">
          <p className="text-primary font-medium mb-2">Rechtliche Informationen</p>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-8">
            Impressum
          </h1>

          <div className="prose prose-lg max-w-none text-foreground/90">
            <p className="text-muted-foreground mb-6">Angaben gemäß § 5 TMG</p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Anbieter</h2>
            <p className="mb-1">{settings.company_name} {settings.legal_form}</p>
            <p className="mb-1">{settings.company_street}</p>
            <p className="mb-1">{settings.company_postal_code} {settings.company_city}</p>
            <p className="mb-4">{settings.company_country}</p>

            {directors.length > 0 && (
              <>
                <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Vertreten durch</h2>
                <p className="mb-2">Geschäftsführer:</p>
                <ul className="list-disc pl-6 mb-4">
                  {directors.map((director) => (
                    <li key={director}>{director}</li>
                  ))}
                </ul>
              </>
            )}

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Kontakt</h2>
            <p className="mb-1">
              <strong>Telefon:</strong> {settings.main_phone}
            </p>
            <p className="mb-4">
              <strong>E-Mail:</strong>{" "}
              <a href={`mailto:${settings.main_email}`} className="text-primary hover:underline">
                {settings.main_email}
              </a>
            </p>

            {settings.trade_register_number && (
              <>
                <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Registereintrag</h2>
                <p className="mb-1"><strong>Eintragung:</strong> Handelsregister</p>
                <p className="mb-1"><strong>Registergericht:</strong> {settings.register_court}</p>
                <p className="mb-4"><strong>Registernummer:</strong> {settings.trade_register_number}</p>
              </>
            )}

            {settings.vat_id && (
              <>
                <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Umsatzsteuer-ID</h2>
                <p className="mb-4">
                  Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz:<br />
                  <strong>{settings.vat_id}</strong>
                </p>
              </>
            )}

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Verantwortlich für den Inhalt</h2>
            <p className="mb-4">nach § 55 Abs. 2 RStV:</p>
            <p className="mb-1">{settings.responsible_content || settings.managing_directors}</p>
            <p className="mb-1">{settings.company_street}</p>
            <p className="mb-4">{settings.company_postal_code} {settings.company_city}</p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Haftungsausschluss</h2>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Haftung für Inhalte</h3>
            <p className="mb-4">
              Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.
            </p>
            <p className="mb-4">
              Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden von entsprechenden Rechtsverletzungen werden wir diese Inhalte umgehend entfernen.
            </p>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Haftung für Links</h3>
            <p className="mb-4">
              Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich. Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf mögliche Rechtsverstöße überprüft. Rechtswidrige Inhalte waren zum Zeitpunkt der Verlinkung nicht erkennbar.
            </p>
            <p className="mb-4">
              Eine permanente inhaltliche Kontrolle der verlinkten Seiten ist jedoch ohne konkrete Anhaltspunkte einer Rechtsverletzung nicht zumutbar. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend entfernen.
            </p>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">Urheberrecht</h3>
            <p className="mb-4">
              Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers. Downloads und Kopien dieser Seite sind nur für den privaten, nicht kommerziellen Gebrauch gestattet.
            </p>
            <p className="mb-4">
              Soweit die Inhalte auf dieser Seite nicht vom Betreiber erstellt wurden, werden die Urheberrechte Dritter beachtet. Insbesondere werden Inhalte Dritter als solche gekennzeichnet. Sollten Sie trotzdem auf eine Urheberrechtsverletzung aufmerksam werden, bitten wir um einen entsprechenden Hinweis. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Inhalte umgehend entfernen.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">EU-Streitschlichtung</h2>
            <p className="mb-4">
              Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:{" "}
              <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                https://ec.europa.eu/consumers/odr/
              </a>
              . Unsere E-Mail-Adresse finden Sie oben im Impressum.
            </p>

            <h2 className="text-xl font-semibold text-foreground mt-8 mb-4">Verbraucherstreitbeilegung</h2>
            <p className="mb-4">
              Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.
            </p>

            <p className="text-sm text-muted-foreground mt-8">
              <strong>Stand:</strong> {new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>
      </main>
      <FooterNew />
    </div>
  );
};

export default Impressum;
