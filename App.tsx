import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "./contexts/AuthContext";
import { AppSettingsProvider } from "./hooks/use-app-settings";
import DynamicMeta from "./components/DynamicMeta";
import Index from "./pages/Index";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import Datenschutz from "./pages/Datenschutz";
import Impressum from "./pages/Impressum";
import NotFound from "./pages/NotFound";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminBewerbungen from "./pages/admin/Bewerbungen";
import AdminMitarbeiter from "./pages/admin/Mitarbeiter";
import PlaceholderPage from "./pages/admin/PlaceholderPage";
import AdminBewertungen from "./pages/admin/Bewertungen";
import AdminKYCPruefung from "./pages/admin/KYCPruefung";
import AdminAufgabenPruefung from "./pages/admin/AufgabenPruefung";
import AdminIdentAnfragen from "./pages/admin/IdentAnfragen";
import AdminAuftraege from "./pages/admin/Auftraege";
import AdminNeueVorlage from "./pages/admin/NeueVorlage";
import AdminNeueVertragsvorlage from "./pages/admin/NeueVertragsvorlage";
import AdminVertragsvorlageBearbeiten from "./pages/admin/VertragsvorlageBearbeiten";
import AdminVorlageDetails from "./pages/admin/VorlageDetails";
import AdminVorlageBearbeiten from "./pages/admin/VorlageBearbeiten";
import AdminTelefonnummern from "./pages/admin/Telefonnummern";
import AdminSMSUebersicht from "./pages/admin/SMSUebersicht";
import AdminBankdrops from "./pages/admin/Bankdrops";
import AdminZahlungsmanagement from "./pages/admin/Zahlungsmanagement";
import AdminEinstellungen from "./pages/admin/Einstellungen";
import AdminKontaktformular from "./pages/admin/Kontaktformular";
import AdminRangliste from "./pages/admin/Rangliste";
import AdminLiveChat from "./pages/admin/LiveChat";
import AdminLayout from "./components/admin/AdminLayout";
import AdminLogin from "./pages/admin/Login";
import AdminTokenLogin from "./pages/admin/TokenLogin";
import AdminIdnowApiInfo from "./pages/admin/IdnowApiInfo";


// Mitarbeiter Pages
import MitarbeiterLogin from "./pages/MitarbeiterLogin";
import MitarbeiterRegister from "./pages/MitarbeiterRegister";
import MitarbeiterDashboard from "./pages/MitarbeiterDashboard";
import MitarbeiterVerifizierung from "./pages/MitarbeiterVerifizierung";
import MitarbeiterAuftraege from "./pages/MitarbeiterAuftraege";
import MitarbeiterAuszahlung from "./pages/MitarbeiterAuszahlung";
import MitarbeiterSupport from "./pages/MitarbeiterSupport";
import MitarbeiterProfil from "./pages/MitarbeiterProfil";
import MitarbeiterVertraege from "./pages/MitarbeiterVertraege";
import MitarbeiterGluecksrad from "./pages/MitarbeiterGluecksrad";
import MitarbeiterRangliste from "./pages/MitarbeiterRangliste";
import MitarbeiterHilfe from "./pages/MitarbeiterHilfe";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AppSettingsProvider>
        <AuthProvider>
          <TooltipProvider>
            <DynamicMeta />
            <Toaster />
            <Sonner />
            <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/kontakt" element={<Contact />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/datenschutz" element={<Datenschutz />} />
            <Route path="/impressum" element={<Impressum />} />

            {/* Mitarbeiter Auth Routes */}
            <Route path="/mitarbeiter/login" element={<MitarbeiterLogin />} />
            <Route path="/mitarbeiter/registrieren" element={<MitarbeiterRegister />} />
            <Route path="/mitarbeiter/dashboard" element={<MitarbeiterDashboard />} />
            <Route path="/mitarbeiter/verifizierung" element={<MitarbeiterVerifizierung />} />
            <Route path="/mitarbeiter/auftraege" element={<MitarbeiterAuftraege />} />
            <Route path="/mitarbeiter/auszahlung" element={<MitarbeiterAuszahlung />} />
            <Route path="/mitarbeiter/support" element={<MitarbeiterSupport />} />
            <Route path="/mitarbeiter/profil" element={<MitarbeiterProfil />} />
            <Route path="/mitarbeiter/vertraege" element={<MitarbeiterVertraege />} />
            <Route path="/mitarbeiter/rangliste" element={<MitarbeiterRangliste />} />
            <Route path="/mitarbeiter/gluecksrad" element={<MitarbeiterGluecksrad />} />
            <Route path="/mitarbeiter/hilfe" element={<MitarbeiterHilfe />} />
            <Route path="/mitarbeiter" element={<MitarbeiterDashboard />} />

            {/* Admin Auth Routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/secret" element={<AdminTokenLogin />} />


            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <AdminLayout>
                  <AdminDashboard />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/bewerbungen"
              element={
                <AdminLayout>
                  <AdminBewerbungen />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/mitarbeiter"
              element={
                <AdminLayout>
                  <AdminMitarbeiter />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/kyc"
              element={
                <AdminLayout>
                  <AdminKYCPruefung />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/aufgaben"
              element={
                <AdminLayout>
                  <AdminAufgabenPruefung />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/ident"
              element={
                <AdminLayout>
                  <AdminIdentAnfragen />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/bewertungen"
              element={
                <AdminLayout>
                  <AdminBewertungen />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/auftraege"
              element={
                <AdminLayout>
                  <AdminAuftraege />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/auftraege/neu"
              element={
                <AdminLayout>
                  <AdminNeueVorlage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/auftraege/:id"
              element={
                <AdminLayout>
                  <AdminVorlageDetails />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/auftraege/:id/bearbeiten"
              element={
                <AdminLayout>
                  <AdminVorlageBearbeiten />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/telefon"
              element={
                <AdminLayout>
                  <AdminTelefonnummern />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/sms"
              element={
                <AdminLayout>
                  <AdminSMSUebersicht />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/bankdrops"
              element={<AdminBankdrops />}
            />
            <Route
              path="/admin/zahlungen"
              element={
                <AdminLayout>
                  <AdminZahlungsmanagement />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/vertraege/neu"
              element={
                <AdminLayout>
                  <AdminNeueVertragsvorlage />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/vertraege/:id/bearbeiten"
              element={
                <AdminLayout>
                  <AdminVertragsvorlageBearbeiten />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/einstellungen"
              element={
                <AdminLayout>
                  <AdminEinstellungen />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/rangliste"
              element={
                <AdminLayout>
                  <AdminRangliste />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/kontaktformular"
              element={
                <AdminLayout>
                  <AdminKontaktformular />
                </AdminLayout>
              }
            />
            <Route
              path="/admin/livechat"
              element={<AdminLiveChat />}
            />
            <Route
              path="/admin/idnow-api"
              element={<AdminIdnowApiInfo />}
            />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </AppSettingsProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
