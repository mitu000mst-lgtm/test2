import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User,
  Home,
  CreditCard,
  FileText,
  CheckCircle2,
  Calendar,
  Mail,
  Key,
  Save,
  X,
} from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { toast } from "sonner";
import { format } from "date-fns";
import { de } from "date-fns/locale";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  birth_date: string | null;
  nationality: string | null;
  street: string | null;
  postal_code: string | null;
  city: string | null;
  country: string | null;
  iban: string | null;
  bic: string | null;
  account_holder: string | null;
  tax_number: string | null;
  social_security_number: string | null;
  health_insurance: string | null;
  kyc_status: string;
  kyc_verified_at: string | null;
}

const healthInsuranceOptions = [
  "AOK",
  "Barmer",
  "DAK-Gesundheit",
  "Techniker Krankenkasse",
  "IKK classic",
  "Knappschaft",
  "HEK",
  "hkk",
  "Andere",
];

const MitarbeiterProfil = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editMode = searchParams.get("edit") === "true";
  
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");
  
  // Form state
  const [formData, setFormData] = useState<Partial<Employee>>({});

  useEffect(() => {
    const fetchEmployee = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!error && data) {
        setEmployee(data);
        setFormData(data);
      }
      setLoading(false);
    };

    fetchEmployee();
  }, [user]);

  const handleInputChange = (field: keyof Employee, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!employee) return;
    setSaving(true);

    const { error } = await supabase
      .from("employees")
      .update({
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        birth_date: formData.birth_date,
        nationality: formData.nationality,
        street: formData.street,
        postal_code: formData.postal_code,
        city: formData.city,
        country: formData.country,
        iban: formData.iban,
        bic: formData.bic,
        account_holder: formData.account_holder,
        tax_number: formData.tax_number,
        social_security_number: formData.social_security_number,
        health_insurance: formData.health_insurance,
      })
      .eq("id", employee.id);

    setSaving(false);

    if (error) {
      toast.error("Fehler beim Speichern");
    } else {
      toast.success("Profil gespeichert");
      setEmployee({ ...employee, ...formData } as Employee);
      navigate("/mitarbeiter/profil");
    }
  };

  const handleCancel = () => {
    setFormData(employee || {});
    navigate("/mitarbeiter/profil");
  };

  const today = new Date().toLocaleDateString("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <MitarbeiterLayout title="Mein Profil" subtitle="Laden...">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MitarbeiterLayout>
    );
  }

  // Edit Mode
  if (editMode) {
    return (
      <MitarbeiterLayout title="" subtitle="">
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">Mein Profil</CardTitle>
                <p className="text-muted-foreground mt-1">
                  Hier können Sie Ihre persönlichen Daten einsehen und bearbeiten.
                </p>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {today}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-6">
                <TabsTrigger value="personal" className="gap-2">
                  <User className="h-4 w-4" />
                  Persönliche Daten
                </TabsTrigger>
                <TabsTrigger value="address" className="gap-2">
                  <Home className="h-4 w-4" />
                  Adresse
                </TabsTrigger>
                <TabsTrigger value="financial" className="gap-2">
                  <CreditCard className="h-4 w-4" />
                  Finanzdaten
                </TabsTrigger>
                <TabsTrigger value="payroll" className="gap-2">
                  <FileText className="h-4 w-4" />
                  Lohnabrechnung
                </TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">Vorname</Label>
                    <Input
                      id="first_name"
                      value={formData.first_name || ""}
                      onChange={(e) => handleInputChange("first_name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last_name">Nachname</Label>
                    <Input
                      id="last_name"
                      value={formData.last_name || ""}
                      onChange={(e) => handleInputChange("last_name", e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Telefonnummer</Label>
                  <Input
                    id="phone"
                    value={formData.phone || ""}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    placeholder="+49 123 456789"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birth_date">Geburtsdatum</Label>
                  <Input
                    id="birth_date"
                    type="date"
                    value={formData.birth_date || ""}
                    onChange={(e) => handleInputChange("birth_date", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="nationality">Nationalität</Label>
                  <Input
                    id="nationality"
                    value={formData.nationality || ""}
                    onChange={(e) => handleInputChange("nationality", e.target.value)}
                    placeholder="DE"
                  />
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-2 text-primary font-medium mb-1">
                    <User className="h-4 w-4" />
                    Hinweis
                  </div>
                  <p className="text-sm text-primary">
                    Bitte geben Sie Ihre korrekten persönlichen Daten ein. Diese Informationen werden für die Vertragsabwicklung benötigt.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="address" className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="street">Straße und Hausnummer</Label>
                  <Input
                    id="street"
                    value={formData.street || ""}
                    onChange={(e) => handleInputChange("street", e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="postal_code">Postleitzahl</Label>
                    <Input
                      id="postal_code"
                      value={formData.postal_code || ""}
                      onChange={(e) => handleInputChange("postal_code", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">Stadt</Label>
                    <Input
                      id="city"
                      value={formData.city || ""}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                    />
                  </div>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-2 text-primary font-medium mb-1">
                    <Home className="h-4 w-4" />
                    Hinweis
                  </div>
                  <p className="text-sm text-primary">
                    Bitte geben Sie Ihre aktuelle Adresse ein. Diese wird für offizielle Dokumente und Korrespondenz verwendet.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="financial" className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="account_holder">Kontoinhaber</Label>
                  <Input
                    id="account_holder"
                    value={formData.account_holder || ""}
                    onChange={(e) => handleInputChange("account_holder", e.target.value)}
                    placeholder="Name des Kontoinhabers"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="iban">IBAN</Label>
                  <Input
                    id="iban"
                    value={formData.iban || ""}
                    onChange={(e) => handleInputChange("iban", e.target.value)}
                    placeholder="z.B. DE12500105170648489890"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bic">BIC</Label>
                  <Input
                    id="bic"
                    value={formData.bic || ""}
                    onChange={(e) => handleInputChange("bic", e.target.value)}
                    placeholder="z.B. BYLADEM1001"
                  />
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-2 text-primary font-medium mb-1">
                    <CreditCard className="h-4 w-4" />
                    Hinweis
                  </div>
                  <p className="text-sm text-primary">
                    Diese Bankdaten werden für die Auszahlung Ihres Gehalts verwendet. Bitte stellen Sie sicher, dass die Angaben korrekt sind.
                  </p>
                </div>
              </TabsContent>

              <TabsContent value="payroll" className="space-y-6">
                <p className="text-sm text-muted-foreground mb-4">
                  Informationen für die Lohnabrechnung
                </p>

                <div className="space-y-2">
                  <Label htmlFor="tax_number">Steuernummer</Label>
                  <Input
                    id="tax_number"
                    value={formData.tax_number || ""}
                    onChange={(e) => handleInputChange("tax_number", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="social_security_number">Sozialversicherungsnummer</Label>
                  <Input
                    id="social_security_number"
                    value={formData.social_security_number || ""}
                    onChange={(e) => handleInputChange("social_security_number", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="health_insurance">Krankenkasse</Label>
                  <Select
                    value={formData.health_insurance || ""}
                    onValueChange={(value) => handleInputChange("health_insurance", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Bitte auswählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {healthInsuranceOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center gap-2 text-primary font-medium mb-1">
                    <FileText className="h-4 w-4" />
                    Hinweis
                  </div>
                  <p className="text-sm text-primary">
                    Bitte geben Sie Ihre korrekten Daten ein. Diese Informationen werden für die Lohnabrechnung benötigt.
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-3 pt-6 mt-6 border-t">
              <Button variant="outline" onClick={handleCancel}>
                <X className="h-4 w-4 mr-2" />
                Abbrechen
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4 mr-2" />
                {saving ? "Speichern..." : "Speichern"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </MitarbeiterLayout>
    );
  }

  // View Mode
  return (
    <MitarbeiterLayout title="" subtitle="">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">Mein Profil</h1>
            <p className="text-muted-foreground mt-1">
              Hier können Sie Ihre persönlichen Daten einsehen und bearbeiten.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              {today}
            </div>
            <Button variant="outline" className="gap-2">
              <Key className="h-4 w-4" />
              Passwort ändern
            </Button>
            <Button
              onClick={() => navigate("/mitarbeiter/profil?edit=true")}
              className="gap-2"
            >
              <User className="h-4 w-4" />
              Profil bearbeiten
            </Button>
          </div>
        </div>

        <div className="border-b border-primary" />

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-lg font-medium">
                <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-950/30 flex items-center justify-center">
                  <User className="h-5 w-5 text-rose-500" />
                </div>
                Persönliche Informationen
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Name</p>
                <p className="font-semibold text-foreground">
                  {employee?.first_name} {employee?.last_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">E-Mail</p>
                <p className="font-semibold text-foreground flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {employee?.email}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Geburtsdatum</p>
                <p className="font-semibold text-foreground">
                  {employee?.birth_date
                    ? format(new Date(employee.birth_date), "dd.MM.yyyy")
                    : "Nicht angegeben"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Nationalität</p>
                <p className="font-semibold text-foreground">
                  {employee?.nationality || "Nicht angegeben"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Rolle</p>
                <p className="font-semibold text-foreground">Mitarbeiter</p>
              </div>
            </CardContent>
          </Card>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Address */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-lg font-medium">
                  <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-950/30 flex items-center justify-center">
                    <Home className="h-5 w-5 text-rose-500" />
                  </div>
                  Adresse
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Anschrift</p>
                  <p className="font-semibold text-foreground">
                    {employee?.street && employee?.city
                      ? `${employee.street}, ${employee.postal_code} ${employee.city}`
                      : "Nicht angegeben"}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Financial Data */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-3 text-lg font-medium">
                  <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-950/30 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-rose-500" />
                  </div>
                  Finanzielle Daten
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Bankverbindung</p>
                  <p className="font-semibold text-foreground">
                    {employee?.iban || "Nicht angegeben"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Steuernummer</p>
                  <p className="font-semibold text-foreground">
                    {employee?.tax_number || "Nicht angegeben"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Sozialversicherungsnummer</p>
                  <p className="font-semibold text-foreground">
                    {employee?.social_security_number || "Nicht angegeben"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Krankenkasse</p>
                  <p className="font-semibold text-foreground">
                    {employee?.health_insurance || "Nicht angegeben"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Identity Verification */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
              Identitätsverifizierung
            </CardTitle>
          </CardHeader>
          <CardContent>
            {employee?.kyc_status === "approved" ? (
              <div className="p-4 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg">
                <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
                  <CheckCircle2 className="h-5 w-5" />
                  Verifizierung abgeschlossen
                </div>
                <p className="text-sm text-green-600 dark:text-green-500 mt-1">
                  Ihre Identität wurde erfolgreich verifiziert.
                </p>
                {employee.kyc_verified_at && (
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                    Verifiziert am: {format(new Date(employee.kyc_verified_at), "dd.MM.yyyy")}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg">
                <p className="text-amber-700 dark:text-amber-400 font-medium">
                  Verifizierung ausstehend
                </p>
                <p className="text-sm text-amber-600 dark:text-amber-500 mt-1">
                  Bitte vervollständigen Sie Ihre Identitätsverifizierung.
                </p>
                <Button
                  variant="outline"
                  className="mt-3"
                  onClick={() => navigate("/mitarbeiter/verifizierung")}
                >
                  Jetzt verifizieren
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Verification Success Footer */}
        {employee?.kyc_status === "approved" && (
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border-2 border-green-500 mb-4">
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
            <p className="text-green-600 dark:text-green-400">
              Ihre Verifizierung ist abgeschlossen. Sie haben vollen Zugriff auf alle Funktionen.
            </p>
          </div>
        )}
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterProfil;