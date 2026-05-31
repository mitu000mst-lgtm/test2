import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Phone,
  Globe,
  RefreshCw,
  Plus,
  UserPlus,
  Trash2,
  MessageSquare,
  Link2,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";

interface PhoneNumber {
  id: string;
  phone_number: string;
  country: string;
  service: string;
  provider: string;
  status: string;
  expires_at: string | null;
  assigned_to: string | null;
  created_at: string;
  sms_api_key: string | null;
  sms_provider: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

const providerColors: Record<string, { bg: string; text: string }> = {
  manual: { bg: "bg-gray-100", text: "text-gray-700" },
  "sms-activate": { bg: "bg-red-100", text: "text-red-700" },
  anosim: { bg: "bg-blue-100", text: "text-blue-700" },
  smspva: { bg: "bg-purple-100", text: "text-purple-700" },
};

const smsProviderColors: Record<string, { bg: string; text: string }> = {
  "receive-sms-online": { bg: "bg-green-100", text: "text-green-700" },
  "anosim": { bg: "bg-cyan-100", text: "text-cyan-700" },
};

const Telefonnummern = () => {
  const [addOpen, setAddOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState<PhoneNumber | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [formData, setFormData] = useState({
    phone_number: "",
    country: "germany",
    service: "receive_sms_online",
    provider: "manual",
    expires_days: "30",
    sms_api_key: "",
    sms_provider: "receive-sms-online",
  });
  const [editApiKeyOpen, setEditApiKeyOpen] = useState(false);
  const [editingPhone, setEditingPhone] = useState<PhoneNumber | null>(null);
  const [newApiKey, setNewApiKey] = useState("");
  const [newSmsProvider, setNewSmsProvider] = useState("receive-sms-online");

  const queryClient = useQueryClient();

  const { data: phoneNumbers = [], isLoading, refetch } = useQuery({
    queryKey: ["phone-numbers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("phone_numbers")
        .select(`
          *,
          employee:employees(id, first_name, last_name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as PhoneNumber[];
    },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees-for-phone"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email")
        .eq("status", "active");

      if (error) throw error;
      return data as Employee[];
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(formData.expires_days));

      const { error } = await supabase.from("phone_numbers").insert({
        phone_number: formData.phone_number,
        country: formData.country,
        service: formData.service,
        provider: formData.provider,
        expires_at: expiresAt.toISOString(),
        sms_api_key: formData.sms_api_key || null,
        sms_provider: formData.sms_provider,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Telefonnummer wurde hinzugefügt");
      setAddOpen(false);
      resetForm();
    },
    onError: () => {
      toast.error("Fehler beim Hinzufügen der Telefonnummer");
    },
  });

  const assignMutation = useMutation({
    mutationFn: async ({ phoneId, employeeId }: { phoneId: string; employeeId: string | null }) => {
      const { error } = await supabase
        .from("phone_numbers")
        .update({ assigned_to: employeeId })
        .eq("id", phoneId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Zuweisung wurde aktualisiert");
      setAssignOpen(false);
      setSelectedEmployee("");
    },
    onError: () => {
      toast.error("Fehler beim Zuweisen");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("phone_numbers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("Telefonnummer wurde gelöscht");
    },
    onError: () => {
      toast.error("Fehler beim Löschen");
    },
  });

  const updateApiKeyMutation = useMutation({
    mutationFn: async ({ phoneId, apiKey, smsProvider }: { phoneId: string; apiKey: string | null; smsProvider: string }) => {
      const { error } = await supabase
        .from("phone_numbers")
        .update({ sms_api_key: apiKey, sms_provider: smsProvider })
        .eq("id", phoneId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      toast.success("SMS-Konfiguration wurde aktualisiert");
      setEditApiKeyOpen(false);
      setNewApiKey("");
      setNewSmsProvider("receive-sms-online");
    },
    onError: () => {
      toast.error("Fehler beim Aktualisieren der SMS-Konfiguration");
    },
  });

  const resetForm = () => {
    setFormData({
      phone_number: "",
      country: "germany",
      service: "receive_sms_online",
      provider: "manual",
      expires_days: "30",
      sms_api_key: "",
      sms_provider: "receive-sms-online",
    });
  };

  const openEditApiKey = (phone: PhoneNumber) => {
    setEditingPhone(phone);
    setNewApiKey(phone.sms_api_key || "");
    setNewSmsProvider(phone.sms_provider || "receive-sms-online");
    setEditApiKeyOpen(true);
  };

  const openAssign = (phone: PhoneNumber) => {
    setSelectedPhone(phone);
    setSelectedEmployee(phone.assigned_to || "");
    setAssignOpen(true);
  };

  const handleAdd = () => {
    if (!formData.phone_number.trim()) {
      toast.error("Bitte geben Sie eine Telefonnummer ein");
      return;
    }
    addMutation.mutate();
  };

  const handleAssign = () => {
    if (!selectedPhone) return;
    assignMutation.mutate({
      phoneId: selectedPhone.id,
      employeeId: selectedEmployee || null,
    });
  };

  const getExpiryText = (expiresAt: string | null) => {
    if (!expiresAt) return "Unbegrenzt";
    const date = new Date(expiresAt);
    if (date < new Date()) return "Abgelaufen";
    return formatDistanceToNow(date, { locale: de, addSuffix: false });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="py-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-muted rounded-lg">
                <Phone className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Telefonnummern
                </h1>
                <p className="text-muted-foreground">
                  Verwalten Sie Ihre gemieteten Telefonnummern für SMS-Dienste
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Aktualisieren
              </Button>
              <Button
                variant="outline"
                className="text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => {
                  setFormData({ ...formData, provider: "sms-activate" });
                  setAddOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                SMS-Activate
              </Button>
              <Button
                variant="outline"
                className="text-blue-600 border-blue-200 hover:bg-blue-50"
                onClick={() => {
                  setFormData({ ...formData, provider: "anosim" });
                  setAddOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Anosim
              </Button>
              <Button
                variant="outline"
                className="text-purple-600 border-purple-200 hover:bg-purple-50"
                onClick={() => {
                  setFormData({ ...formData, provider: "smspva" });
                  setAddOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                SMSPVA
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setFormData({ ...formData, provider: "manual" });
                  setAddOpen(true);
                }}
              >
                <Link2 className="h-4 w-4 mr-2" />
                Manual URL
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Phone Numbers Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : phoneNumbers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Phone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Keine Telefonnummern</h3>
            <p className="text-muted-foreground mb-4">
              Fügen Sie Ihre erste Telefonnummer hinzu
            </p>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Telefonnummer hinzufügen
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {phoneNumbers.map((phone) => (
            <Card key={phone.id}>
              <CardContent className="p-4 space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold">{phone.phone_number}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge
                      variant="outline"
                      className={`${providerColors[phone.provider]?.bg || providerColors.manual.bg} ${providerColors[phone.provider]?.text || providerColors.manual.text} border-0`}
                    >
                      {phone.provider === "manual" ? "Manual" : phone.provider}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        phone.status === "active"
                          ? "bg-green-100 text-green-700 border-0"
                          : "bg-red-100 text-red-700 border-0"
                      }
                    >
                      {phone.status === "active" ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </div>
                </div>

                {/* Service */}
                <p className="text-sm text-primary">Service {phone.service}</p>

                {/* Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Land</p>
                    <p className="font-medium">{phone.country}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Läuft ab</p>
                    <p className="font-medium text-green-600">
                      in {getExpiryText(phone.expires_at)}
                    </p>
                  </div>
                </div>

                {/* SMS API Key Status */}
                <div className="text-sm">
                  <p className="text-muted-foreground">SMS-API</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {phone.sms_api_key ? (
                      <>
                        <Badge className="bg-green-100 text-green-700 border-0">
                          Konfiguriert
                        </Badge>
                        <Badge 
                          variant="outline"
                          className={`${smsProviderColors[phone.sms_provider]?.bg || 'bg-gray-100'} ${smsProviderColors[phone.sms_provider]?.text || 'text-gray-700'} border-0`}
                        >
                          {phone.sms_provider === 'anosim' ? 'anosim.net' : 'receive-sms-online'}
                        </Badge>
                      </>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        Nicht konfiguriert
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs"
                      onClick={() => openEditApiKey(phone)}
                    >
                      {phone.sms_api_key ? "Bearbeiten" : "Einrichten"}
                    </Button>
                  </div>
                </div>

                {/* Assigned */}
                <div className="text-sm">
                  <p className="text-muted-foreground">Zugewiesen an</p>
                  <p className="text-muted-foreground italic">
                    {phone.employee
                      ? `${phone.employee.first_name} ${phone.employee.last_name}`
                      : "Nicht zugewiesen"}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <Button variant="ghost" size="sm" className="text-muted-foreground">
                    <MessageSquare className="h-4 w-4 mr-1" />
                    Nachrichten
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openAssign(phone)}
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => refetch()}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteMutation.mutate(phone.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Phone Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Telefonnummer hinzufügen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Telefonnummer</Label>
              <Input
                id="phone"
                value={formData.phone_number}
                onChange={(e) =>
                  setFormData({ ...formData, phone_number: e.target.value })
                }
                placeholder="z.B. 4915124895328"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Land</Label>
                <Select
                  value={formData.country}
                  onValueChange={(v) => setFormData({ ...formData, country: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="germany">Germany</SelectItem>
                    <SelectItem value="austria">Austria</SelectItem>
                    <SelectItem value="switzerland">Switzerland</SelectItem>
                    <SelectItem value="netherlands">Netherlands</SelectItem>
                    <SelectItem value="poland">Poland</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Provider</Label>
                <Select
                  value={formData.provider}
                  onValueChange={(v) => setFormData({ ...formData, provider: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="sms-activate">SMS-Activate</SelectItem>
                    <SelectItem value="anosim">Anosim</SelectItem>
                    <SelectItem value="smspva">SMSPVA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Service</Label>
                <Select
                  value={formData.service}
                  onValueChange={(v) => setFormData({ ...formData, service: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="receive_sms_online">receive_sms_online</SelectItem>
                    <SelectItem value="telegram">telegram</SelectItem>
                    <SelectItem value="whatsapp">whatsapp</SelectItem>
                    <SelectItem value="other">other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Gültig für (Tage)</Label>
                <Input
                  type="number"
                  min="1"
                  value={formData.expires_days}
                  onChange={(e) =>
                    setFormData({ ...formData, expires_days: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>SMS-Provider</Label>
              <Select
                value={formData.sms_provider}
                onValueChange={(v) => setFormData({ ...formData, sms_provider: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receive-sms-online">receive-sms-online.info</SelectItem>
                  <SelectItem value="anosim">anosim.net</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Der Provider von dem SMS abgerufen werden
              </p>
            </div>
            <div className="space-y-2">
              <Label>SMS-API-Key (optional)</Label>
              <Input
                value={formData.sms_api_key}
                onChange={(e) =>
                  setFormData({ ...formData, sms_api_key: e.target.value })
                }
                placeholder={formData.sms_provider === 'anosim' ? 'z.B. abc123xyz' : 'z.B. 15cbb5'}
              />
              <p className="text-xs text-muted-foreground">
                {formData.sms_provider === 'anosim' 
                  ? 'Dein API-Key von anosim.net'
                  : 'Der Key aus der URL: receive-sms-online.info/private.php?phone=...&key=DIESER_KEY'
                }
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleAdd}>Hinzufügen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Telefonnummer zuweisen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedPhone && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">{selectedPhone.phone_number}</p>
                <p className="text-sm text-muted-foreground">{selectedPhone.country}</p>
              </div>
            )}
            <div className="space-y-2">
              <Label>Mitarbeiter auswählen</Label>
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger>
                  <SelectValue placeholder="Mitarbeiter wählen..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Nicht zugewiesen</SelectItem>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleAssign}>Zuweisen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit API Key Dialog */}
      <Dialog open={editApiKeyOpen} onOpenChange={setEditApiKeyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>SMS-Konfiguration bearbeiten</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {editingPhone && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">{editingPhone.phone_number}</p>
                <p className="text-sm text-muted-foreground">
                  Provider: {editingPhone.provider}
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label>SMS-Provider</Label>
              <Select
                value={newSmsProvider}
                onValueChange={setNewSmsProvider}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="receive-sms-online">receive-sms-online.info</SelectItem>
                  <SelectItem value="anosim">anosim.net</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Der Provider von dem SMS abgerufen werden
              </p>
            </div>
            <div className="space-y-2">
              <Label>SMS-API-Key</Label>
              <Input
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                placeholder={newSmsProvider === 'anosim' ? 'z.B. abc123xyz' : 'z.B. 15cbb5'}
              />
              <p className="text-xs text-muted-foreground">
                {newSmsProvider === 'anosim' 
                  ? 'Dein API-Key von anosim.net'
                  : 'Der Key aus der URL: receive-sms-online.info/private.php?phone=...&key=DIESER_KEY'
                }
              </p>
            </div>
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg text-sm">
              <p className="font-medium text-blue-800 dark:text-blue-300">
                Wie funktioniert die SMS-Automatisierung?
              </p>
              <ul className="mt-2 space-y-1 text-blue-700 dark:text-blue-400 text-xs">
                <li>• Der API-Key erlaubt das automatische Abrufen von SMS</li>
                <li>• Verifizierungscodes werden automatisch erkannt</li>
                <li>• Mitarbeiter sehen eingehende SMS in Echtzeit</li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditApiKeyOpen(false)}>
              Abbrechen
            </Button>
            {editingPhone?.sms_api_key && (
              <Button
                variant="destructive"
                onClick={() => {
                  if (editingPhone) {
                    updateApiKeyMutation.mutate({ 
                      phoneId: editingPhone.id, 
                      apiKey: null,
                      smsProvider: newSmsProvider 
                    });
                  }
                }}
              >
                Entfernen
              </Button>
            )}
            <Button
              onClick={() => {
                if (editingPhone) {
                  updateApiKeyMutation.mutate({
                    phoneId: editingPhone.id,
                    apiKey: newApiKey || null,
                    smsProvider: newSmsProvider,
                  });
                }
              }}
            >
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Telefonnummern;
