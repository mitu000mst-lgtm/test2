import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Check, ArrowLeft } from "lucide-react";

const countries = [
  { value: "DE", label: "Deutschland" },
  { value: "AT", label: "Österreich" },
  { value: "CH", label: "Schweiz" },
  { value: "NL", label: "Niederlande" },
  { value: "BE", label: "Belgien" },
  { value: "FR", label: "Frankreich" },
  { value: "PL", label: "Polen" },
  { value: "IT", label: "Italien" },
  { value: "ES", label: "Spanien" },
];

const MitarbeiterRegister = () => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Step 1 data
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");

  // Step 2 data
  const [street, setStreet] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [nationality, setNationality] = useState("DE");

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => currentYear - 18 - i);

  const handleNextStep = () => {
    if (!email || !password || !confirmPassword || !firstName || !lastName || !phone || !birthDay || !birthMonth || !birthYear) {
      toast({ variant: "destructive", title: "Fehler", description: "Bitte füllen Sie alle Felder aus." });
      return;
    }
    if (password !== confirmPassword) {
      toast({ variant: "destructive", title: "Fehler", description: "Die Passwörter stimmen nicht überein." });
      return;
    }
    if (password.length < 6) {
      toast({ variant: "destructive", title: "Fehler", description: "Das Passwort muss mindestens 6 Zeichen lang sein." });
      return;
    }
    setStep(2);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!street || !postalCode || !city) {
      toast({ variant: "destructive", title: "Fehler", description: "Bitte füllen Sie alle Felder aus." });
      return;
    }

    setIsLoading(true);
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { first_name: firstName, last_name: lastName },
        },
      });

      if (authError) throw authError;

      // Format birth date
      const birthDate = `${birthYear}-${String(months.indexOf(birthMonth) + 1).padStart(2, "0")}-${String(birthDay).padStart(2, "0")}`;

      // Create employee record
      const { error: employeeError } = await supabase.from("employees").insert({
        user_id: authData.user?.id,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        birth_date: birthDate,
        street,
        postal_code: postalCode,
        city,
        nationality,
        country: nationality,
        role: "Mitarbeiter",
        status: "active",
        kyc_status: "not_started",
      });

      if (employeeError) throw employeeError;

      toast({ title: "Registrierung erfolgreich", description: "Bitte verifizieren Sie Ihre Identität." });
      navigate("/mitarbeiter/verifizierung");
    } catch (error: unknown) {
      let message = "Registrierung fehlgeschlagen";
      if (error instanceof Error) {
        if (error.message.includes("already registered")) {
          message = "Diese E-Mail-Adresse ist bereits registriert.";
        } else {
          message = error.message;
        }
      }
      toast({ variant: "destructive", title: "Fehler", description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-background rounded-2xl shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Registrierung</h1>
          <p className="text-muted-foreground">Erstellen Sie Ihr Konto</p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>
                {step > 1 ? <Check className="h-5 w-5" /> : "1"}
              </div>
              <span className={`text-sm mt-1 ${step >= 1 ? "text-primary font-medium" : "text-muted-foreground"}`}>
                Persönliche Daten
              </span>
            </div>
            <div className="w-24 h-1 bg-muted rounded-full overflow-hidden">
              <div className={`h-full bg-primary transition-all ${step >= 2 ? "w-full" : "w-0"}`} />
            </div>
            <div className="flex flex-col items-center">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>
                2
              </div>
              <span className={`text-sm mt-1 ${step >= 2 ? "text-primary font-medium" : "text-muted-foreground"}`}>
                Adresse
              </span>
            </div>
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Persönliche Informationen</h2>

            <div className="space-y-2">
              <Label htmlFor="email">E-Mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Passwort</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Passwort bestätigen</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-12"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Vorname</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-12"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nachname</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="h-12"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefonnummer</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+49 123 456789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Geburtsdatum</Label>
              <p className="text-xs text-muted-foreground mb-2">* Sie müssen mindestens 18 Jahre alt sein</p>
              <div className="grid grid-cols-3 gap-3">
                <Select value={birthDay} onValueChange={setBirthDay}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Tag" />
                  </SelectTrigger>
                  <SelectContent>
                    {days.map((day) => (
                      <SelectItem key={day} value={String(day)}>{day}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={birthMonth} onValueChange={setBirthMonth}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Monat" />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map((month) => (
                      <SelectItem key={month} value={month}>{month}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={birthYear} onValueChange={setBirthYear}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Jahr" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((year) => (
                      <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button onClick={handleNextStep} className="h-12 px-8">
                Weiter
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-6">
            <h2 className="text-xl font-semibold">Adresse</h2>

            <div className="space-y-2">
              <Label htmlFor="street">Straße und Hausnummer</Label>
              <Input
                id="street"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="h-12"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postalCode">PLZ</Label>
                <Input
                  id="postalCode"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="h-12"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Stadt</Label>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-12"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="nationality">Nationalität</Label>
              <Select value={nationality} onValueChange={setNationality}>
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.value} value={country.value}>
                      {country.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between pt-4">
              <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Zurück
              </Button>
              <Button type="submit" className="h-12 px-8" disabled={isLoading}>
                {isLoading ? "Registrieren..." : "Registrieren"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default MitarbeiterRegister;
