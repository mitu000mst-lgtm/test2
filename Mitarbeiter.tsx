import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, Search, Filter, RefreshCw, UserPlus, ExternalLink, 
  Edit, Trash2, ArrowLeft, Phone, Mail, Calendar, MapPin,
  CreditCard, Euro, Plus, Copy, KeyRound, FileText, RotateCcw
} from "lucide-react";
import EmployeeTasksTab from "@/components/admin/employee-tabs/EmployeeTasksTab";
import EmployeeContractsTab from "@/components/admin/employee-tabs/EmployeeContractsTab";
import EmployeeKYCTab from "@/components/admin/employee-tabs/EmployeeKYCTab";
import EmployeePhonesTab from "@/components/admin/employee-tabs/EmployeePhonesTab";
import EmployeeTagsDialog, { getTagColorClass, getTagName } from "@/components/admin/employee-tabs/EmployeeTagsDialog";
import EmployeeEditDialog from "@/components/admin/employee-tabs/EmployeeEditDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface Employee {
  id: string;
  user_id: string | null;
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
  role: string;
  position: string | null;
  status: string;
  kyc_status: string;
  is_verified: boolean;
  registered_at: string;
  balance: number;
  earned: number;
  paid_out: number;
  iban: string | null;
  bic: string | null;
  account_holder: string | null;
  tax_number: string | null;
  social_security_number: string | null;
  health_insurance: string | null;
  tags: string[];
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  active: { label: "Aktiv", color: "bg-green-100 text-green-800" },
  pending: { label: "Ausstehend", color: "bg-amber-100 text-amber-800" },
  inactive: { label: "Inaktiv", color: "bg-gray-100 text-gray-800" },
  suspended: { label: "Gesperrt", color: "bg-red-100 text-red-800" },
};

// Helper function to get display status based on KYC status
const getDisplayStatus = (employee: Employee): string => {
  if (employee.status === "suspended") return "suspended";
  if (employee.status === "inactive") return "inactive";
  return employee.kyc_status === "approved" ? "active" : "pending";
};

const AdminMitarbeiter = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showBonusDialog, setShowBonusDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [bonusAmount, setBonusAmount] = useState("");
  const [bonusNote, setBonusNote] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newEmployee, setNewEmployee] = useState({
    first_name: "",
    last_name: "",
    email: "",
    position: "",
    password: "",
  });
  const [showNotesDialog, setShowNotesDialog] = useState(false);
  const [editingNotes, setEditingNotes] = useState("");
  const [showTagsDialog, setShowTagsDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch employees
  const { data: employees, isLoading, refetch } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Employee[];
    },
  });

  // Create employee mutation using edge function
  const createEmployee = useMutation({
    mutationFn: async (employee: typeof newEmployee) => {
      const { data, error } = await supabase.functions.invoke("create-employee", {
        body: {
          email: employee.email,
          password: employee.password,
          first_name: employee.first_name,
          last_name: employee.last_name,
          position: employee.position,
        },
      });

      // Handle both function errors and response errors
      if (error) {
        // Try to extract actual error message from response
        const errorMessage = error.message || "Ein Fehler ist aufgetreten";
        throw new Error(errorMessage);
      }
      if (data?.error) {
        throw new Error(data.error);
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setShowAddDialog(false);
      setNewEmployee({ first_name: "", last_name: "", email: "", position: "", password: "" });
      toast({ title: "Mitarbeiter erstellt", description: "Der Mitarbeiter wurde erfolgreich angelegt." });
    },
    onError: (error: Error) => {
      // Translate common error messages to German
      let message = error.message;
      if (message.includes("already been registered")) {
        message = "Ein Benutzer mit dieser E-Mail-Adresse existiert bereits.";
      } else if (message.includes("non-2xx")) {
        message = "Die E-Mail-Adresse wird bereits verwendet oder die Daten sind ungültig.";
      }
      toast({ variant: "destructive", title: "Fehler", description: message });
    },
  });

  // Update employee mutation
  const updateEmployee = useMutation({
    mutationFn: async (updates: Partial<Employee> & { id: string }) => {
      const { id, ...data } = updates;
      const { error } = await supabase.from("employees").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast({ title: "Gespeichert", description: "Änderungen wurden gespeichert." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Request KYC re-verification mutation
  const requestKycReverification = useMutation({
    mutationFn: async (employeeId: string) => {
      // Delete existing KYC documents
      await supabase.from("kyc_documents").delete().eq("employee_id", employeeId);
      
      // Reset KYC status to not_started
      const { error } = await supabase
        .from("employees")
        .update({
          kyc_status: "not_started",
          kyc_submitted_at: null,
          kyc_verified_at: null,
          is_verified: false,
        })
        .eq("id", employeeId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast({ title: "KYC angefordert", description: "Der Mitarbeiter muss die KYC-Verifizierung erneut durchführen." });
      // Update selected employee state
      if (selectedEmployee) {
        setSelectedEmployee({
          ...selectedEmployee,
          kyc_status: "not_started",
          is_verified: false,
        });
      }
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Delete employee mutation
  const deleteEmployee = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setSelectedEmployee(null);
      toast({ title: "Gelöscht", description: "Mitarbeiter wurde gelöscht." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Toggle employee status mutation (activate/deactivate with auth ban)
  const toggleEmployeeStatus = useMutation({
    mutationFn: async ({ employeeId, action }: { employeeId: string; action: "activate" | "deactivate" }) => {
      const { data, error } = await supabase.functions.invoke("toggle-employee-status", {
        body: { employee_id: employeeId, action },
      });

      if (error) {
        throw new Error(error.message || "Ein Fehler ist aufgetreten");
      }
      if (data?.error) {
        throw new Error(data.error);
      }
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      // Update selected employee if we're viewing one
      if (selectedEmployee) {
        setSelectedEmployee({ ...selectedEmployee, status: data.status });
      }
      toast({ 
        title: data.status === "inactive" ? "Deaktiviert" : "Aktiviert", 
        description: data.message 
      });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Add bonus mutation
  const addBonus = useMutation({
    mutationFn: async ({ employeeId, amount, note }: { employeeId: string; amount: number; note?: string }) => {
      // First get current values
      const { data: currentData, error: fetchError } = await supabase
        .from("employees")
        .select("balance, earned")
        .eq("id", employeeId)
        .single();
      
      if (fetchError) throw fetchError;
      
      const currentBalance = currentData?.balance ?? 0;
      const currentEarned = currentData?.earned ?? 0;
      
      // Update with new values
      const { error } = await supabase
        .from("employees")
        .update({
          balance: currentBalance + amount,
          earned: currentEarned + amount,
        })
        .eq("id", employeeId);
      
      if (error) throw error;

      // Add transaction record
      await supabase.from("transactions").insert({
        employee_id: employeeId,
        amount: amount,
        type: "credit",
        source: "bonus",
        description: note ? `Bonus: ${note} (+${amount.toFixed(2)} €)` : `Bonus vom Admin (+${amount.toFixed(2)} €)`,
      });

      return { newBalance: currentBalance + amount, newEarned: currentEarned + amount };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      setShowBonusDialog(false);
      const amount = parseFloat(bonusAmount);
      // Update selected employee data
      if (selectedEmployee) {
        setSelectedEmployee({
          ...selectedEmployee,
          balance: data.newBalance,
          earned: data.newEarned,
        });
      }
      toast({ title: "Bonus hinzugefügt", description: `${bonusAmount} € wurden dem Guthaben hinzugefügt.` });
      setBonusAmount("");
      setBonusNote("");
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Reset password mutation
  const resetPassword = useMutation({
    mutationFn: async ({ employeeId, password }: { employeeId: string; password?: string }) => {
      const { data, error } = await supabase.functions.invoke("reset-employee-password", {
        body: {
          employee_id: employeeId,
          new_password: password || undefined,
        },
      });

      if (error) throw new Error(error.message || "Fehler beim Zurücksetzen");
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      setGeneratedPassword(data.password);
      toast({ title: "Passwort geändert", description: "Das neue Passwort wurde erstellt." });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Fehler", description: error.message });
    },
  });

  // Filter employees
  const filteredEmployees = employees?.filter((emp) => {
    const matchesSearch =
      emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase());
    const displayStatus = getDisplayStatus(emp);
    const matchesStatus = statusFilter === "all" || displayStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredEmployees?.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredEmployees?.map((e) => e.id) || []);
    }
  };

  // Detail View
  if (selectedEmployee) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedEmployee(null)} className="mb-2">
              <ArrowLeft className="h-4 w-4 mr-2" /> Zurück
            </Button>
            <h1 className="text-2xl font-bold">{selectedEmployee.first_name} {selectedEmployee.last_name}</h1>
            <p className="text-muted-foreground">{selectedEmployee.email}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-green-600">
              <Phone className="h-4 w-4 mr-2" /> Anrufen
            </Button>
            <Button size="sm" onClick={() => setShowEditDialog(true)}>
              <Edit className="h-4 w-4 mr-2" /> Bearbeiten
            </Button>
            {selectedEmployee.status === "inactive" ? (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => toggleEmployeeStatus.mutate({ employeeId: selectedEmployee.id, action: "activate" })}
                disabled={toggleEmployeeStatus.isPending}
              >
                {toggleEmployeeStatus.isPending ? "..." : "Aktivieren"}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => toggleEmployeeStatus.mutate({ employeeId: selectedEmployee.id, action: "deactivate" })}
                disabled={toggleEmployeeStatus.isPending}
              >
                {toggleEmployeeStatus.isPending ? "..." : "Deaktivieren"}
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={() => deleteEmployee.mutate(selectedEmployee.id)}>
              <Trash2 className="h-4 w-4 mr-2" /> Löschen
            </Button>
          </div>
        </div>

        {/* Status Badges and Actions */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-2">
            <Badge className={statusConfig[getDisplayStatus(selectedEmployee)]?.color || "bg-gray-100"}>
              {statusConfig[getDisplayStatus(selectedEmployee)]?.label || selectedEmployee.status}
            </Badge>
            {selectedEmployee.kyc_status === "approved" && <Badge variant="outline" className="text-green-600">✓ Verifiziert</Badge>}
          </div>
          
          {/* KYC Re-request Button */}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-amber-600 border-amber-300 hover:bg-amber-50 hover:text-amber-700"
            onClick={() => requestKycReverification.mutate(selectedEmployee.id)}
            disabled={requestKycReverification.isPending}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {requestKycReverification.isPending ? "Wird angefordert..." : "KYC erneut anfordern"}
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Übersicht</TabsTrigger>
            <TabsTrigger value="tasks">Aufgaben</TabsTrigger>
            <TabsTrigger value="contracts">Verträge</TabsTrigger>
            <TabsTrigger value="kyc">KYC Dokumente</TabsTrigger>
            <TabsTrigger value="phones">Telefonnummern</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Euro className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">VERFÜGBAR</p>
                      <p className="text-2xl font-bold">{selectedEmployee.balance.toFixed(2)} €</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                      <Plus className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">VERDIENT</p>
                      <p className="text-2xl font-bold">{selectedEmployee.earned.toFixed(2)} €</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                      <CreditCard className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">AUSGEZAHLT</p>
                      <p className="text-2xl font-bold">{selectedEmployee.paid_out.toFixed(2)} €</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Personal & Address */}
              <div className="lg:col-span-2 space-y-6">
                {/* Personal Data */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" /> PERSÖNLICHE DATEN
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">VORNAME</p>
                      <p className="font-medium">{selectedEmployee.first_name}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">NACHNAME</p>
                      <p className="font-medium">{selectedEmployee.last_name}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">E-MAIL</p>
                      <p className="font-medium">{selectedEmployee.email}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">TELEFON</p>
                      <p className="font-medium">{selectedEmployee.phone || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">GEBURTSDATUM</p>
                      <p className="font-medium">
                        {selectedEmployee.birth_date
                          ? new Date(selectedEmployee.birth_date).toLocaleDateString("de-DE")
                          : "Nicht angegeben"}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">NATIONALITÄT</p>
                      <p className="font-medium">{selectedEmployee.nationality || "Nicht angegeben"}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Address */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <MapPin className="h-4 w-4" /> ADRESSE
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">STRASSE & HAUSNUMMER</p>
                      <p className="font-medium">{selectedEmployee.street || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">POSTLEITZAHL</p>
                      <p className="font-medium">{selectedEmployee.postal_code || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">STADT</p>
                      <p className="font-medium">{selectedEmployee.city || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">LAND</p>
                      <p className="font-medium">{selectedEmployee.country || "DE"}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Bank Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CreditCard className="h-4 w-4" /> BANKVERBINDUNG
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">IBAN</p>
                      <p className="font-medium">{selectedEmployee.iban || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">BIC</p>
                      <p className="font-medium">{selectedEmployee.bic || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">KONTOINHABER</p>
                      <p className="font-medium">{selectedEmployee.account_holder || "Nicht angegeben"}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Tax & Insurance */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4" /> STEUER & VERSICHERUNG
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">STEUERNUMMER</p>
                      <p className="font-medium">{selectedEmployee.tax_number || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">SOZIALVERSICHERUNGSNR.</p>
                      <p className="font-medium">{selectedEmployee.social_security_number || "Nicht angegeben"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">KRANKENVERSICHERUNG</p>
                      <p className="font-medium">{selectedEmployee.health_insurance || "Nicht angegeben"}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Balance, Login, Notes */}
              <div className="space-y-6">
                {/* Tags */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base">TAGS</CardTitle>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setShowTagsDialog(true)}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Tag
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {selectedEmployee.tags?.length > 0 ? (
                        selectedEmployee.tags.map((tag, i) => (
                          <Badge key={i} className={`${getTagColorClass(tag)} border-0`}>
                            {getTagName(tag)}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">Keine Tags</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Balance */}
                <Card className="border-green-200">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-green-600">GUTHABEN</p>
                        <p className="text-2xl font-bold text-green-600">{selectedEmployee.balance.toFixed(2)} €</p>
                      </div>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => setShowBonusDialog(true)}>
                        <Plus className="h-4 w-4 mr-1" /> Bonus hinzufügen
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Login Data */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <KeyRound className="h-4 w-4" /> Zugangsdaten
                    </CardTitle>
                    <CardDescription>Login-Informationen des Mitarbeiters</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">E-Mail Adresse</Label>
                      <div className="flex items-center gap-2">
                        <Input value={selectedEmployee.email} readOnly className="bg-muted" />
                        <Button variant="ghost" size="icon" onClick={() => {
                          navigator.clipboard.writeText(selectedEmployee.email);
                          toast({ title: "Kopiert!" });
                        }}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Passwort</Label>
                      <Input value="••••••••••••" readOnly className="bg-muted" />
                    </div>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => {
                        setNewPassword("");
                        setGeneratedPassword("");
                        setShowPasswordDialog(true);
                      }}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" /> Neues Passwort generieren
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">
                      Hier können Sie ein neues Passwort setzen oder generieren lassen.
                    </p>
                  </CardContent>
                </Card>

                {/* Admin Notes */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4" /> Admin-Notizen
                      </CardTitle>
                      <CardDescription>Nur für Administratoren sichtbar</CardDescription>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setEditingNotes(selectedEmployee.admin_notes || "");
                        setShowNotesDialog(true);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-1" /> Bearbeiten
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm whitespace-pre-wrap">{selectedEmployee.admin_notes || "Keine Notizen"}</p>
                  </CardContent>
                </Card>

                {/* Admin Notes Dialog */}
                <Dialog open={showNotesDialog} onOpenChange={setShowNotesDialog}>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Admin-Notizen bearbeiten</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                      <Label htmlFor="admin-notes" className="mb-2 block">Notizen für {selectedEmployee.first_name} {selectedEmployee.last_name}</Label>
                      <Textarea
                        id="admin-notes"
                        value={editingNotes}
                        onChange={(e) => setEditingNotes(e.target.value)}
                        placeholder="Hier können Sie interne Notizen zu diesem Mitarbeiter hinzufügen..."
                        className="min-h-[200px]"
                      />
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowNotesDialog(false)}>
                        Abbrechen
                      </Button>
                      <Button 
                        onClick={() => {
                          updateEmployee.mutate({ 
                            id: selectedEmployee.id, 
                            admin_notes: editingNotes || null 
                          });
                          setSelectedEmployee({
                            ...selectedEmployee,
                            admin_notes: editingNotes || null,
                          });
                          setShowNotesDialog(false);
                        }}
                        disabled={updateEmployee.isPending}
                      >
                        {updateEmployee.isPending ? "Speichern..." : "Speichern"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tasks">
            <EmployeeTasksTab employeeId={selectedEmployee.id} />
          </TabsContent>

          <TabsContent value="contracts">
            <EmployeeContractsTab 
              employeeId={selectedEmployee.id} 
              employeeName={`${selectedEmployee.first_name} ${selectedEmployee.last_name}`}
            />
          </TabsContent>

          <TabsContent value="kyc">
            <EmployeeKYCTab employeeId={selectedEmployee.id} />
          </TabsContent>

          <TabsContent value="phones">
            <EmployeePhonesTab employeeId={selectedEmployee.id} />
          </TabsContent>
        </Tabs>

        {/* Tags Dialog */}
        <EmployeeTagsDialog
          open={showTagsDialog}
          onOpenChange={setShowTagsDialog}
          tags={selectedEmployee.tags || []}
          onSave={(newTags) => {
            updateEmployee.mutate({ id: selectedEmployee.id, tags: newTags });
            setSelectedEmployee({ ...selectedEmployee, tags: newTags });
            setShowTagsDialog(false);
          }}
          isPending={updateEmployee.isPending}
        />

        {/* Edit Employee Dialog */}
        <EmployeeEditDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          employee={selectedEmployee}
          onSave={(updates) => {
            updateEmployee.mutate({ id: selectedEmployee.id, ...updates });
            setSelectedEmployee({ ...selectedEmployee, ...updates } as Employee);
            setShowEditDialog(false);
          }}
          isPending={updateEmployee.isPending}
        />

        {/* Bonus Dialog */}
        <Dialog open={showBonusDialog} onOpenChange={setShowBonusDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Bonus hinzufügen</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Betrag (€)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="z.B. 50.00"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Notiz (optional)</Label>
                <Textarea
                  placeholder="z.B. Bonus für erfolgreich abgeschlossene Aufgabe..."
                  value={bonusNote}
                  onChange={(e) => setBonusNote(e.target.value)}
                />
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Aktuelles Guthaben</p>
                <p className="text-lg font-bold">{selectedEmployee.balance.toFixed(2)} €</p>
                {bonusAmount && parseFloat(bonusAmount) > 0 && (
                  <p className="text-sm text-green-600 mt-1">
                    Neues Guthaben: {(selectedEmployee.balance + parseFloat(bonusAmount)).toFixed(2)} €
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowBonusDialog(false);
                setBonusAmount("");
                setBonusNote("");
              }}>
                Abbrechen
              </Button>
              <Button
                onClick={() => {
                  addBonus.mutate({
                    employeeId: selectedEmployee.id,
                    amount: parseFloat(bonusAmount),
                    note: bonusNote,
                  });
                }}
                disabled={!bonusAmount || parseFloat(bonusAmount) <= 0 || addBonus.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {addBonus.isPending ? "Wird hinzugefügt..." : "Bonus hinzufügen"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Password Dialog */}
        <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Passwort ändern</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {generatedPassword ? (
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 rounded-lg">
                    <p className="text-sm text-green-700 dark:text-green-400 mb-2">Neues Passwort erfolgreich erstellt:</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-white dark:bg-background p-2 rounded font-mono text-sm break-all">
                        {generatedPassword}
                      </code>
                      <Button 
                        variant="outline" 
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedPassword);
                          toast({ title: "Passwort kopiert!" });
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Bitte teilen Sie dieses Passwort dem Mitarbeiter sicher mit. Es wird nicht erneut angezeigt.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Neues Passwort (optional)</Label>
                    <Input
                      type="text"
                      placeholder="Leer lassen für automatische Generierung"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Lassen Sie das Feld leer, um ein sicheres Passwort automatisch zu generieren.
                    </p>
                  </div>
                </>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowPasswordDialog(false);
                setNewPassword("");
                setGeneratedPassword("");
              }}>
                {generatedPassword ? "Schließen" : "Abbrechen"}
              </Button>
              {!generatedPassword && (
                <Button
                  onClick={() => {
                    resetPassword.mutate({
                      employeeId: selectedEmployee.id,
                      password: newPassword || undefined,
                    });
                  }}
                  disabled={resetPassword.isPending}
                >
                  {resetPassword.isPending ? "Wird geändert..." : "Passwort ändern"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Mitarbeiter</h1>
            <p className="text-muted-foreground">Verwalten Sie Ihre Mitarbeiter und deren Konten.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" /> Aktualisieren
          </Button>
          <Button onClick={() => setShowAddDialog(true)}>
            <UserPlus className="h-4 w-4 mr-2" /> Mitarbeiter hinzufügen
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" /> Mitarbeiter ({filteredEmployees?.length || 0})
            </CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Suchen..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle</SelectItem>
                  <SelectItem value="active">Aktiv</SelectItem>
                  <SelectItem value="pending">Ausstehend</SelectItem>
                  <SelectItem value="inactive">Inaktiv</SelectItem>
                  <SelectItem value="suspended">Gesperrt</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Laden...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedIds.length === filteredEmployees?.length && filteredEmployees.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>NAME</TableHead>
                  <TableHead>ROLLE</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead>TAGS</TableHead>
                  <TableHead>GUTHABEN</TableHead>
                  <TableHead className="text-right">AKTIONEN</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees?.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.includes(employee.id)}
                        onCheckedChange={() => toggleSelect(employee.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-medium">
                          {employee.first_name[0]}
                        </div>
                        <div>
                          <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                          <p className="text-sm text-muted-foreground">{employee.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{employee.role}</TableCell>
                    <TableCell>
                      {(() => {
                        const displayStatus = getDisplayStatus(employee);
                        return (
                          <Badge className={statusConfig[displayStatus]?.color || "bg-gray-100"}>
                            {statusConfig[displayStatus]?.label || displayStatus}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {employee.tags?.slice(0, 2).map((tag, i) => (
                          <Badge key={i} className={`${getTagColorClass(tag)} border-0 text-xs`}>
                            {getTagName(tag)}
                          </Badge>
                        ))}
                        {(employee.tags?.length || 0) > 2 && (
                          <Badge variant="outline" className="text-xs">+{employee.tags.length - 2}</Badge>
                        )}
                        {!employee.tags?.length && <span className="text-sm text-muted-foreground">-</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">€ {employee.balance.toFixed(2)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedEmployee(employee)}>
                          <ExternalLink className="h-4 w-4 mr-1" /> Details
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedEmployee(employee)}>
                          <Edit className="h-4 w-4 mr-1" /> Bearbeiten
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteEmployee.mutate(employee.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" /> Löschen
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!filteredEmployees?.length && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Keine Mitarbeiter gefunden.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add Employee Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neuen Mitarbeiter hinzufügen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vorname</Label>
                <Input
                  placeholder="Max"
                  value={newEmployee.first_name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, first_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Nachname</Label>
                <Input
                  placeholder="Mustermann"
                  value={newEmployee.last_name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, last_name: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>E-Mail</Label>
              <Input
                type="email"
                placeholder="max@beispiel.de"
                value={newEmployee.email}
                onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Position</Label>
              <Input
                placeholder="z.B. Entwickler, Designer, etc."
                value={newEmployee.position}
                onChange={(e) => setNewEmployee({ ...newEmployee, position: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Passwort</Label>
              <Input
                type="password"
                placeholder="••••••••••••"
                value={newEmployee.password}
                onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Abbrechen</Button>
            <Button
              onClick={() => createEmployee.mutate(newEmployee)}
              disabled={!newEmployee.first_name || !newEmployee.last_name || !newEmployee.email || !newEmployee.password}
            >
              Mitarbeiter erstellen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bonus Dialog */}
      <Dialog open={showBonusDialog} onOpenChange={setShowBonusDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bonus hinzufügen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Betrag (€)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="z.B. 50.00"
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Notiz (optional)</Label>
              <Textarea
                placeholder="z.B. Bonus für erfolgreich abgeschlossene Aufgabe..."
                value={bonusNote}
                onChange={(e) => setBonusNote(e.target.value)}
              />
            </div>
            {selectedEmployee && (
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm text-muted-foreground">Aktuelles Guthaben</p>
                <p className="text-lg font-bold">{selectedEmployee.balance.toFixed(2)} €</p>
                {bonusAmount && parseFloat(bonusAmount) > 0 && (
                  <p className="text-sm text-green-600 mt-1">
                    Neues Guthaben: {(selectedEmployee.balance + parseFloat(bonusAmount)).toFixed(2)} €
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowBonusDialog(false);
              setBonusAmount("");
              setBonusNote("");
            }}>
              Abbrechen
            </Button>
            <Button
              onClick={() => {
                if (selectedEmployee && bonusAmount) {
                  addBonus.mutate({
                    employeeId: selectedEmployee.id,
                    amount: parseFloat(bonusAmount),
                  });
                }
              }}
              disabled={!bonusAmount || parseFloat(bonusAmount) <= 0 || addBonus.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {addBonus.isPending ? "Wird hinzugefügt..." : "Bonus hinzufügen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Passwort ändern</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {generatedPassword ? (
              <div className="space-y-4">
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 rounded-lg">
                  <p className="text-sm text-green-700 dark:text-green-400 mb-2">Neues Passwort erfolgreich erstellt:</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-white dark:bg-background p-2 rounded font-mono text-sm break-all">
                      {generatedPassword}
                    </code>
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedPassword);
                        toast({ title: "Passwort kopiert!" });
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Bitte teilen Sie dieses Passwort dem Mitarbeiter sicher mit. Es wird nicht erneut angezeigt.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Neues Passwort (optional)</Label>
                  <Input
                    type="text"
                    placeholder="Leer lassen für automatische Generierung"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lassen Sie das Feld leer, um ein sicheres Passwort automatisch zu generieren.
                  </p>
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowPasswordDialog(false);
              setNewPassword("");
              setGeneratedPassword("");
            }}>
              {generatedPassword ? "Schließen" : "Abbrechen"}
            </Button>
            {!generatedPassword && (
              <Button
                onClick={() => {
                  if (selectedEmployee) {
                    resetPassword.mutate({
                      employeeId: selectedEmployee.id,
                      password: newPassword || undefined,
                    });
                  }
                }}
                disabled={resetPassword.isPending}
              >
                {resetPassword.isPending ? "Wird geändert..." : "Passwort ändern"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMitarbeiter;