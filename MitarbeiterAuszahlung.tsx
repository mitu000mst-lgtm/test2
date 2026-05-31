import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Euro, TrendingUp, CreditCard, RefreshCw, Plus, Wallet, Gift, CheckCircle, ArrowDownRight, ArrowUpRight, Clock, Camera, Upload, AlertCircle, Calendar, User, MapPin, Mail, FileText, Building2, ShieldCheck } from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { format, differenceInDays, addDays } from "date-fns";
import { de } from "date-fns/locale";
import payoutSelfieInstruction from "@/assets/payout-selfie-instruction.png";
interface EmployeeFinance {
  id: string;
  balance: number;
  earned: number;
  paid_out: number;
  kyc_status: string;
  iban: string | null;
  bic: string | null;
  registered_at: string | null;
  first_name: string | null;
  last_name: string | null;
  street: string | null;
  postal_code: string | null;
  city: string | null;
  country: string | null;
  birth_date: string | null;
  email: string;
  tax_number: string | null;
  social_security_number: string | null;
  health_insurance: string | null;
}

interface PayoutRequest {
  id: string;
  amount: number;
  status: string;
  requested_at: string;
}

interface Transaction {
  id: string;
  amount: number;
  type: string;
  source: string;
  description: string;
  created_at: string;
}

const REQUIRED_DAYS = 14;

const MitarbeiterAuszahlung = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [finance, setFinance] = useState<EmployeeFinance>({ 
    id: "", 
    balance: 0, 
    earned: 0, 
    paid_out: 0, 
    kyc_status: "not_started", 
    iban: null, 
    bic: null,
    registered_at: null,
    first_name: null,
    last_name: null,
    street: null,
    postal_code: null,
    city: null,
    country: null,
    birth_date: null,
    email: "",
    tax_number: null,
    social_security_number: null,
    health_insurance: null,
  });
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dialogStep, setDialogStep] = useState<1 | 2 | 3>(1);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [payoutForm, setPayoutForm] = useState({
    iban: "",
    bic: "",
    amount: "",
    tax_number: "",
    social_security_number: "",
    health_insurance: "",
  });

  const isVerified = finance.kyc_status === "approved";

  // Calculate days since registration
  const daysSinceRegistration = finance.registered_at 
    ? differenceInDays(new Date(), new Date(finance.registered_at))
    : 0;
  const canRequestPayout = daysSinceRegistration >= REQUIRED_DAYS;
  const daysRemaining = Math.max(0, REQUIRED_DAYS - daysSinceRegistration);
  const payoutAvailableDate = finance.registered_at 
    ? addDays(new Date(finance.registered_at), REQUIRED_DAYS)
    : null;

  const fetchData = async () => {
    if (!user) return;
    setIsLoading(true);

    // Fetch employee financial data
    const { data: empData } = await supabase
      .from("employees")
      .select("id, balance, earned, paid_out, kyc_status, iban, bic, registered_at, first_name, last_name, street, postal_code, city, country, birth_date, email, tax_number, social_security_number, health_insurance")
      .eq("user_id", user.id)
      .maybeSingle();

    if (empData) {
      setFinance({
        id: empData.id,
        balance: empData.balance || 0,
        earned: empData.earned || 0,
        paid_out: empData.paid_out || 0,
        kyc_status: empData.kyc_status || "not_started",
        iban: empData.iban,
        bic: empData.bic,
        registered_at: empData.registered_at,
        first_name: empData.first_name,
        last_name: empData.last_name,
        street: empData.street,
        postal_code: empData.postal_code,
        city: empData.city,
        country: empData.country,
        birth_date: empData.birth_date,
        email: empData.email,
        tax_number: empData.tax_number,
        social_security_number: empData.social_security_number,
        health_insurance: empData.health_insurance,
      });

      // Pre-fill form with existing data
      setPayoutForm(prev => ({
        ...prev,
        iban: empData.iban || "",
        bic: empData.bic || "",
        tax_number: empData.tax_number || "",
        social_security_number: empData.social_security_number || "",
        health_insurance: empData.health_insurance || "",
      }));

      // Fetch payout requests
      const { data: payouts } = await supabase
        .from("payout_requests")
        .select("id, amount, status, requested_at")
        .eq("employee_id", empData.id)
        .order("requested_at", { ascending: false });

      if (payouts) {
        setPayoutRequests(payouts);
      }

      // Fetch transactions
      const { data: transData } = await supabase
        .from("transactions")
        .select("id, amount, type, source, description, created_at")
        .eq("employee_id", empData.id)
        .order("created_at", { ascending: false });

      if (transData) {
        setTransactions(transData);
      }
    }

    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount);
  };

  const handleOpenDialog = () => {
    setPayoutForm(prev => ({
      ...prev,
      amount: "",
    }));
    setDialogStep(1);
    setSelfieFile(null);
    setSelfiePreview(null);
    setIsDialogOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast({
          variant: "destructive",
          title: "Ungültiges Format",
          description: "Bitte laden Sie ein Bild hoch (JPG, PNG, etc.).",
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "Datei zu groß",
          description: "Das Bild darf maximal 10 MB groß sein.",
        });
        return;
      }
      setSelfieFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelfiePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateStep1 = () => {
    if (!payoutForm.iban.trim()) {
      toast({ variant: "destructive", title: "IBAN fehlt", description: "Bitte geben Sie Ihre IBAN ein." });
      return false;
    }
    if (!payoutForm.bic.trim()) {
      toast({ variant: "destructive", title: "BIC fehlt", description: "Bitte geben Sie Ihren BIC ein." });
      return false;
    }
    if (!payoutForm.tax_number.trim()) {
      toast({ variant: "destructive", title: "Steuer-ID fehlt", description: "Bitte geben Sie Ihre Steuer-ID ein." });
      return false;
    }
    if (!payoutForm.social_security_number.trim()) {
      toast({ variant: "destructive", title: "Sozialversicherungsnummer fehlt", description: "Bitte geben Sie Ihre Sozialversicherungsnummer ein." });
      return false;
    }
    if (!payoutForm.health_insurance.trim()) {
      toast({ variant: "destructive", title: "Krankenkasse fehlt", description: "Bitte geben Sie Ihre aktuelle Krankenkasse ein." });
      return false;
    }
    const amount = parseFloat(payoutForm.amount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) {
      toast({ variant: "destructive", title: "Ungültiger Betrag", description: "Bitte geben Sie einen gültigen Betrag ein." });
      return false;
    }
    const availableBalance = Math.max(0, finance.balance);
    if (amount > availableBalance) {
      toast({ variant: "destructive", title: "Guthaben nicht ausreichend", description: `Sie können maximal ${formatCurrency(availableBalance)} auszahlen.` });
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (dialogStep === 1 && validateStep1()) {
      setDialogStep(2);
    } else if (dialogStep === 2) {
      if (!selfieFile) {
        toast({ variant: "destructive", title: "Selfie erforderlich", description: "Bitte laden Sie das Verifizierungs-Selfie hoch." });
        return;
      }
      setDialogStep(3);
    }
  };

  const handleSubmitPayout = async () => {
    if (!selfieFile) {
      toast({ variant: "destructive", title: "Selfie fehlt", description: "Bitte laden Sie das Verifizierungs-Selfie hoch." });
      return;
    }

    const amount = parseFloat(payoutForm.amount.replace(",", "."));
    setIsSubmitting(true);

    try {
      // Upload selfie to storage
      const fileExt = selfieFile.name.split('.').pop();
      const fileName = `${finance.id}/payout-selfie-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("kyc-documents")
        .upload(fileName, selfieFile);

      if (uploadError) throw uploadError;

      // Update employee data
      await supabase
        .from("employees")
        .update({ 
          iban: payoutForm.iban, 
          bic: payoutForm.bic,
          tax_number: payoutForm.tax_number,
          social_security_number: payoutForm.social_security_number,
          health_insurance: payoutForm.health_insurance,
        })
        .eq("id", finance.id);

      // Create payout request with selfie path
      const { error } = await supabase.from("payout_requests").insert({
        employee_id: finance.id,
        amount: amount,
        status: "pending",
        selfie_path: fileName,
      });

      if (error) throw error;

      toast({
        title: "Auszahlung beantragt",
        description: `Ihre Auszahlung über ${formatCurrency(amount)} wurde erfolgreich beantragt.`,
      });

      setIsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Fehler",
        description: "Die Auszahlung konnte nicht beantragt werden.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate selfie requirements text
  const selfieRequirements = [
    { icon: Calendar, label: "Datum", value: format(new Date(), "dd.MM.yyyy", { locale: de }) },
    { icon: Euro, label: "Auszahlungsbetrag", value: formatCurrency(parseFloat(payoutForm.amount.replace(",", ".")) || 0) },
    { icon: FileText, label: "Referenz", value: "Codexa Auszahlung" },
    { icon: User, label: "Name", value: `${finance.first_name || ""} ${finance.last_name || ""}`.trim() || "—" },
    { icon: MapPin, label: "Adresse", value: finance.street && finance.city ? `${finance.street}, ${finance.postal_code} ${finance.city}` : "—" },
    { icon: Calendar, label: "Geburtsdatum", value: finance.birth_date ? format(new Date(finance.birth_date), "dd.MM.yyyy", { locale: de }) : "—" },
    { icon: Mail, label: "E-Mail", value: finance.email || "—" },
  ];

  return (
    <MitarbeiterLayout
      title="Auszahlungen"
      subtitle="Verwalten Sie Ihr Guthaben und beantragen Sie Auszahlungen"
    >
      <div className="space-y-6">
        {/* 14-Day Waiting Period Alert */}
        {!canRequestPayout && isVerified && (
          <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950/30">
            <Clock className="h-5 w-5 text-amber-600" />
            <AlertTitle className="text-amber-800 dark:text-amber-400 font-semibold">
              Auszahlung noch nicht verfügbar
            </AlertTitle>
            <AlertDescription className="text-amber-700 dark:text-amber-300 space-y-3">
              <p>
                Auszahlungen sind erst <strong>14 Tage nach der Registrierung</strong> möglich. 
                Sie können am <strong>{payoutAvailableDate ? format(payoutAvailableDate, "dd. MMMM yyyy", { locale: de }) : "—"}</strong> Ihre erste Auszahlung beantragen.
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Fortschritt</span>
                  <span className="font-medium">{daysSinceRegistration} / {REQUIRED_DAYS} Tage</span>
                </div>
                <Progress value={(daysSinceRegistration / REQUIRED_DAYS) * 100} className="h-2" />
              </div>
              <p className="text-sm">
                Noch <strong>{daysRemaining} {daysRemaining === 1 ? "Tag" : "Tage"}</strong> verbleibend.
              </p>
            </AlertDescription>
          </Alert>
        )}

        {/* Header Actions */}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Aktualisieren
          </Button>
          <Button 
            onClick={handleOpenDialog}
            disabled={!isVerified || Math.max(0, finance.balance) <= 0 || !canRequestPayout}
            className={isVerified && Math.max(0, finance.balance) > 0 && canRequestPayout ? "bg-black hover:bg-black/90 text-white hover:shadow-[0_6px_20px_rgba(0,0,0,0.5)] transition-all duration-200" : "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"}
          >
            <Plus className="h-4 w-4 mr-2" />
            Auszahlung beantragen
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="bg-transparent border-b border-border rounded-none w-full justify-start h-auto p-0 gap-6">
            <TabsTrigger
              value="overview"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 px-1"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Übersicht
            </TabsTrigger>
            <TabsTrigger
              value="transactions"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 px-1"
            >
              <Euro className="h-4 w-4 mr-2" />
              Transaktionen
            </TabsTrigger>
            <TabsTrigger
              value="requests"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none pb-3 px-1"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Auszahlungsanfragen
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-6 space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-green-200 bg-green-50/30">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                      <Wallet className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Aktuelles Guthaben</p>
                      <p className="text-xl font-bold text-green-600">{formatCurrency(Math.max(0, finance.balance))}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                      <TrendingUp className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Gesamt verdient</p>
                      <p className="text-xl font-semibold">{formatCurrency(finance.earned)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                      <CreditCard className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Ausgezahlt</p>
                      <p className="text-xl font-semibold">{formatCurrency(finance.paid_out)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Payout Availability Info */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${canRequestPayout ? "bg-green-100" : "bg-amber-100"}`}>
                    {canRequestPayout ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <Clock className="h-5 w-5 text-amber-600" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Auszahlung verfügbar ab</p>
                    <p className={`text-lg font-semibold ${canRequestPayout ? "text-green-600" : "text-amber-600"}`}>
                      {canRequestPayout ? "Jetzt verfügbar" : payoutAvailableDate ? format(payoutAvailableDate, "dd. MMMM yyyy", { locale: de }) : "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Overview Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-medium">Neueste Transaktionen</CardTitle>
                </CardHeader>
                <CardContent>
                  {transactions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>Noch keine Transaktionen vorhanden</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {transactions.slice(0, 5).map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div className="flex items-center gap-3">
                            {tx.source === "wheel_spin" ? (
                              <Gift className="h-4 w-4 text-amber-600" />
                            ) : tx.source === "task_completed" ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : tx.source === "payout" ? (
                              <ArrowUpRight className="h-4 w-4 text-red-600" />
                            ) : (
                              <ArrowDownRight className="h-4 w-4 text-blue-600" />
                            )}
                            <div>
                              <p className="text-sm font-medium truncate max-w-[180px]">{tx.description}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(tx.created_at).toLocaleDateString("de-DE")}
                              </p>
                            </div>
                          </div>
                          <span className={`font-medium ${tx.type === "credit" ? "text-green-600" : "text-red-600"}`}>
                            {tx.type === "credit" ? "+" : "-"}{tx.amount.toFixed(2)} €
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="mt-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium">Alle Transaktionen</CardTitle>
              </CardHeader>
              <CardContent>
                {transactions.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Euro className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>Noch keine Transaktionen vorhanden</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className={`flex items-center justify-between p-4 border rounded-lg ${
                          tx.type === "credit" ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            tx.source === "wheel_spin" ? "bg-amber-100" :
                            tx.source === "task_completed" ? "bg-green-100" :
                            tx.source === "bonus" ? "bg-blue-100" :
                            "bg-gray-100"
                          }`}>
                            {tx.source === "wheel_spin" ? (
                              <Gift className="h-5 w-5 text-amber-600" />
                            ) : tx.source === "task_completed" ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : tx.source === "payout" ? (
                              <ArrowUpRight className="h-5 w-5 text-red-600" />
                            ) : (
                              <ArrowDownRight className="h-5 w-5 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{tx.description}</p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(tx.created_at).toLocaleDateString("de-DE", { 
                                day: "2-digit", 
                                month: "2-digit", 
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${tx.type === "credit" ? "text-green-600" : "text-red-600"}`}>
                            {tx.type === "credit" ? "+" : "-"}{formatCurrency(tx.amount)}
                          </p>
                          <span className={`text-xs ${
                            tx.source === "wheel_spin" ? "text-amber-700" :
                            tx.source === "task_completed" ? "text-green-700" :
                            tx.source === "bonus" ? "text-blue-700" :
                            "text-gray-700"
                          }`}>
                            {tx.source === "wheel_spin" ? "Glücksrad" :
                             tx.source === "task_completed" ? "Auftrag" :
                             tx.source === "bonus" ? "Bonus" :
                             tx.source === "payout" ? "Auszahlung" : tx.source}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payout Requests Tab */}
          <TabsContent value="requests" className="mt-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium">Meine Auszahlungsanfragen</CardTitle>
              </CardHeader>
              <CardContent>
                {payoutRequests.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="mb-4">Noch keine Auszahlungsanfragen gestellt</p>
                    <Button 
                      onClick={handleOpenDialog}
                      disabled={!isVerified || Math.max(0, finance.balance) <= 0 || !canRequestPayout}
                      className={isVerified && Math.max(0, finance.balance) > 0 && canRequestPayout ? "bg-black hover:bg-black/90 text-white hover:shadow-[0_6px_20px_rgba(0,0,0,0.5)] transition-all duration-200" : "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Erste Auszahlung beantragen
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {payoutRequests.map((request) => (
                      <div
                        key={request.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div>
                          <p className="font-medium">{formatCurrency(request.amount)}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(request.requested_at).toLocaleDateString("de-DE")}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            request.status === "approved"
                              ? "bg-green-100 text-green-700"
                              : request.status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {request.status === "approved"
                            ? "Genehmigt"
                            : request.status === "rejected"
                            ? "Abgelehnt"
                            : "Ausstehend"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Multi-Step Payout Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Auszahlung beantragen 
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  (Schritt {dialogStep}/3)
                </span>
              </DialogTitle>
              <DialogDescription>
                Verfügbares Guthaben: <span className="font-semibold text-foreground">{formatCurrency(Math.max(0, finance.balance))}</span>
              </DialogDescription>
            </DialogHeader>

            {/* Step Progress */}
            <div className="flex items-center gap-2 py-2">
              <div className={`flex-1 h-1 rounded-full ${dialogStep >= 1 ? "bg-primary" : "bg-muted"}`} />
              <div className={`flex-1 h-1 rounded-full ${dialogStep >= 2 ? "bg-primary" : "bg-muted"}`} />
              <div className={`flex-1 h-1 rounded-full ${dialogStep >= 3 ? "bg-primary" : "bg-muted"}`} />
            </div>

            {/* Step 1: Bank & Tax Info */}
            {dialogStep === 1 && (
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="iban">IBAN *</Label>
                    <Input
                      id="iban"
                      placeholder="DE89 3704 0044..."
                      value={payoutForm.iban}
                      onChange={(e) => setPayoutForm(prev => ({ ...prev, iban: e.target.value.toUpperCase() }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bic">BIC *</Label>
                    <Input
                      id="bic"
                      placeholder="COBADEFFXXX"
                      value={payoutForm.bic}
                      onChange={(e) => setPayoutForm(prev => ({ ...prev, bic: e.target.value.toUpperCase() }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tax_number" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Steuer-ID *
                  </Label>
                  <Input
                    id="tax_number"
                    placeholder="z.B. 12 345 678 901"
                    value={payoutForm.tax_number}
                    onChange={(e) => setPayoutForm(prev => ({ ...prev, tax_number: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="social_security_number" className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    Sozialversicherungsnummer *
                  </Label>
                  <Input
                    id="social_security_number"
                    placeholder="z.B. 12 080577 M 003"
                    value={payoutForm.social_security_number}
                    onChange={(e) => setPayoutForm(prev => ({ ...prev, social_security_number: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="health_insurance" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Aktuelle Krankenkasse *
                  </Label>
                  <Input
                    id="health_insurance"
                    placeholder="z.B. AOK, Techniker Krankenkasse..."
                    value={payoutForm.health_insurance}
                    onChange={(e) => setPayoutForm(prev => ({ ...prev, health_insurance: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">Auszahlungsbetrag (€) *</Label>
                  <Input
                    id="amount"
                    type="text"
                    placeholder="0,00"
                    value={payoutForm.amount}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9,\.]/g, "");
                      setPayoutForm(prev => ({ ...prev, amount: value }));
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximal auszahlbar: {formatCurrency(Math.max(0, finance.balance))}
                  </p>
                </div>
              </div>
            )}

            {/* Step 2: Selfie Upload */}
            {dialogStep === 2 && (
              <div className="space-y-4 py-4">
                {/* Instruction Image */}
                <div className="flex justify-center">
                  <img 
                    src={payoutSelfieInstruction} 
                    alt="Anleitung für Verifizierungs-Selfie" 
                    className="max-h-72 w-auto object-contain rounded-lg"
                  />
                </div>

                <Alert className="border-blue-500 bg-blue-50 dark:bg-blue-950/30">
                  <Camera className="h-5 w-5 text-blue-600" />
                  <AlertTitle className="text-blue-800 dark:text-blue-400 font-semibold">
                    Verifizierungs-Selfie erforderlich
                  </AlertTitle>
                  <AlertDescription className="text-blue-700 dark:text-blue-300">
                    <p className="mb-3">
                      Bitte fotografieren Sie sich mit einem Zettel, auf dem folgende Daten <strong>handschriftlich</strong> notiert sind:
                    </p>
                    <div className="space-y-2">
                      {selfieRequirements.map((req, index) => (
                        <div key={index} className="flex items-center gap-2 text-sm">
                          <req.icon className="h-4 w-4 text-blue-600" />
                          <span className="font-medium">{req.label}:</span>
                          <span>{req.value}</span>
                        </div>
                      ))}
                    </div>
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  
                  {selfiePreview ? (
                    <div className="relative">
                      <img 
                        src={selfiePreview} 
                        alt="Selfie Preview" 
                        className="w-full h-48 object-cover rounded-lg border"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Ändern
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-48 border-2 border-dashed border-muted-foreground/30 rounded-lg flex flex-col items-center justify-center gap-3 hover:border-primary/50 hover:bg-muted/30 transition-colors"
                    >
                      <Upload className="h-10 w-10 text-muted-foreground" />
                      <div className="text-center">
                        <p className="font-medium text-foreground">Selfie hochladen</p>
                        <p className="text-sm text-muted-foreground">JPG, PNG (max. 10 MB)</p>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Step 3: Confirmation */}
            {dialogStep === 3 && (
              <div className="space-y-4 py-4">
                <Alert className="border-green-500 bg-green-50 dark:bg-green-950/30">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <AlertTitle className="text-green-800 dark:text-green-400 font-semibold">
                    Zusammenfassung Ihrer Auszahlung
                  </AlertTitle>
                </Alert>

                <div className="space-y-3 bg-muted/30 rounded-lg p-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Auszahlungsbetrag</span>
                    <span className="font-bold text-lg">{formatCurrency(parseFloat(payoutForm.amount.replace(",", ".")) || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">IBAN</span>
                    <span className="font-medium">{payoutForm.iban}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BIC</span>
                    <span className="font-medium">{payoutForm.bic}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Steuer-ID</span>
                    <span className="font-medium">{payoutForm.tax_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sozialversicherungsnummer</span>
                    <span className="font-medium">{payoutForm.social_security_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Krankenkasse</span>
                    <span className="font-medium">{payoutForm.health_insurance}</span>
                  </div>
                </div>

                {selfiePreview && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Verifizierungs-Selfie</p>
                    <img 
                      src={selfiePreview} 
                      alt="Selfie Preview" 
                      className="w-full h-32 object-cover rounded-lg border"
                    />
                  </div>
                )}
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              {dialogStep > 1 && (
                <Button variant="outline" onClick={() => setDialogStep(prev => (prev - 1) as 1 | 2 | 3)}>
                  Zurück
                </Button>
              )}
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Abbrechen
              </Button>
              {dialogStep < 3 ? (
                <Button 
                  onClick={handleNextStep}
                  className="bg-black hover:bg-black/90 text-white"
                >
                  Weiter
                </Button>
              ) : (
                <Button 
                  onClick={handleSubmitPayout} 
                  disabled={isSubmitting}
                  className="bg-black hover:bg-black/90 text-white"
                >
                  {isSubmitting ? "Wird beantragt..." : "Auszahlung beantragen"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterAuszahlung;
