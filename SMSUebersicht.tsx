import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  MessageSquare,
  RefreshCw,
  Trash2,
  Search,
  Phone,
  Clock,
  Copy,
  Check,
  Filter,
  Volume2,
  Pencil,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { useNotificationSound } from "@/hooks/useNotificationSound";

interface SmsMessage {
  id: string;
  phone_number: string;
  phone_number_id: string | null;
  sender: string | null;
  message: string;
  received_at: string | null;
  extracted_code: string | null;
  is_read: boolean;
  created_at: string;
  phone_numbers?: {
    phone_number: string;
    service: string;
  } | null;
}

interface PhoneNumber {
  id: string;
  phone_number: string;
  service: string;
}

const SMSUebersicht = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPhoneFilter, setSelectedPhoneFilter] = useState<string>("all");
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllFromNumberDialogOpen, setDeleteAllFromNumberDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingSms, setEditingSms] = useState<SmsMessage | null>(null);
  const [editedMessage, setEditedMessage] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [lastFetchResult, setLastFetchResult] = useState<{success: boolean; results?: Array<{phone: string; newMessages: number; error?: string; debug?: string}>} | null>(null);
  const [lastAutoFetch, setLastAutoFetch] = useState<Date | null>(null);

  const queryClient = useQueryClient();
  const { playNotificationSound } = useNotificationSound();

  // Auto-fetch from provider every 10 seconds
  const fetchFromProvider = useCallback(async (silent = true) => {
    if (isFetching) return;
    
    if (!silent) setIsFetching(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("fetch-sms", {
        body: {},
      });
      
      if (!error) {
        setLastAutoFetch(new Date());
        const totalNew = data?.results?.reduce((sum: number, r: {newMessages: number}) => sum + r.newMessages, 0) || 0;
        if (totalNew > 0) {
          queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
          if (!silent) {
            toast.success(`${totalNew} neue SMS abgerufen!`);
          }
        }
        if (!silent) {
          setLastFetchResult(data);
          if (totalNew === 0) {
            toast.info("Keine neuen SMS gefunden");
          }
        }
      } else if (!silent) {
        toast.error("Fehler beim Abrufen: " + error.message);
        setLastFetchResult({ success: false });
      }
    } catch (err) {
      console.error("Error fetching SMS from provider:", err);
      if (!silent) {
        toast.error("Fehler beim Abrufen der SMS");
      }
    } finally {
      if (!silent) setIsFetching(false);
    }
  }, [isFetching, queryClient]);

  // Auto-fetch on mount and every 10 seconds
  useEffect(() => {
    // Initial fetch
    fetchFromProvider(true);

    // Set up interval for automatic fetching
    const interval = setInterval(() => {
      fetchFromProvider(true);
    }, 10000); // Every 10 seconds

    return () => {
      clearInterval(interval);
    };
  }, [fetchFromProvider]);

  const { data: messages = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-sms-messages", selectedPhoneFilter],
    queryFn: async () => {
      let query = supabase
        .from("sms_messages")
        .select(`
          *,
          phone_numbers(phone_number, service)
        `)
        .order("created_at", { ascending: false })
        .limit(200);

      if (selectedPhoneFilter !== "all") {
        query = query.eq("phone_number_id", selectedPhoneFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as SmsMessage[];
    },
    refetchInterval: 5000, // Auto-refresh from DB every 5 seconds
  });

  // Realtime subscription for instant updates
  const handleRealtimeUpdate = useCallback((payload: unknown) => {
    console.log("Admin SMS Realtime update received:", payload);
    queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
    
    const newSms = payload as { new: SmsMessage };
    if (newSms?.new?.extracted_code) {
      playNotificationSound();
      toast.success("Neue SMS mit Code empfangen!", {
        description: `Code: ${newSms.new.extracted_code}`,
        duration: 8000,
        icon: <Volume2 className="h-4 w-4" />,
      });
    } else if (newSms?.new) {
      toast.success("Neue SMS empfangen!", {
        duration: 3000,
      });
    }
  }, [queryClient, playNotificationSound]);

  useEffect(() => {
    const channel = supabase
      .channel("admin-sms-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "sms_messages",
        },
        handleRealtimeUpdate
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "sms_messages",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
        }
      )
      .subscribe((status) => {
        console.log("Admin SMS Realtime subscription status:", status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [handleRealtimeUpdate, queryClient]);

  const { data: phoneNumbers = [] } = useQuery({
    queryKey: ["phone-numbers-for-filter"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("phone_numbers")
        .select("id, phone_number, service")
        .order("phone_number");

      if (error) throw error;
      return data as PhoneNumber[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from("sms_messages")
        .delete()
        .in("id", ids);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
      toast.success(`${selectedMessages.size} SMS wurde(n) gelöscht`);
      setSelectedMessages(new Set());
      setDeleteDialogOpen(false);
    },
    onError: () => {
      toast.error("Fehler beim Löschen der SMS");
    },
  });

  const deleteAllFromNumberMutation = useMutation({
    mutationFn: async (phoneNumberId: string) => {
      const { error } = await supabase
        .from("sms_messages")
        .delete()
        .eq("phone_number_id", phoneNumberId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
      const phoneName = phoneNumbers.find(p => p.id === selectedPhoneFilter)?.phone_number || "dieser Nummer";
      toast.success(`Alle SMS von ${phoneName} wurden gelöscht`);
      setDeleteAllFromNumberDialogOpen(false);
    },
    onError: () => {
      toast.error("Fehler beim Löschen der SMS");
    },
  });

  // Update SMS message mutation
  const updateSmsMutation = useMutation({
    mutationFn: async ({ id, message }: { id: string; message: string }) => {
      const { error } = await supabase
        .from("sms_messages")
        .update({ message })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sms-messages"] });
      toast.success("SMS-Nachricht wurde aktualisiert");
      setEditDialogOpen(false);
      setEditingSms(null);
      setEditedMessage("");
    },
    onError: () => {
      toast.error("Fehler beim Aktualisieren der SMS");
    },
  });

  const handleEditSms = (sms: SmsMessage) => {
    setEditingSms(sms);
    setEditedMessage(sms.message);
    setEditDialogOpen(true);
  };

  const confirmEditSms = () => {
    if (editingSms && editedMessage.trim()) {
      updateSmsMutation.mutate({ id: editingSms.id, message: editedMessage.trim() });
    }
  };

  const handleDeleteAllFromNumber = () => {
    if (selectedPhoneFilter === "all") {
      toast.error("Bitte wählen Sie zuerst eine Telefonnummer aus");
      return;
    }
    setDeleteAllFromNumberDialogOpen(true);
  };

  const confirmDeleteAllFromNumber = () => {
    deleteAllFromNumberMutation.mutate(selectedPhoneFilter);
  };

  const handleCopyCode = async (code: string, messageId: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedId(messageId);
    toast.success("Code kopiert!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedMessages);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedMessages(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedMessages.size === filteredMessages.length) {
      setSelectedMessages(new Set());
    } else {
      setSelectedMessages(new Set(filteredMessages.map((m) => m.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedMessages.size === 0) {
      toast.error("Keine SMS ausgewählt");
      return;
    }
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    deleteMutation.mutate(Array.from(selectedMessages));
  };

  const fetchSmsManually = async () => {
    await fetchFromProvider(false);
  };

  const filteredMessages = messages.filter((msg) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      msg.message.toLowerCase().includes(query) ||
      msg.sender?.toLowerCase().includes(query) ||
      msg.phone_number.includes(query) ||
      msg.extracted_code?.includes(query)
    );
  });

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="py-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-muted rounded-lg">
                <MessageSquare className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  SMS-Übersicht
                </h1>
                <p className="text-muted-foreground">
                  Alle empfangenen SMS zentral verwalten
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedMessages.size > 0 && (
                <Button
                  variant="destructive"
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {selectedMessages.size} löschen
                </Button>
              )}
              <Button 
                variant="outline" 
                onClick={fetchSmsManually}
                disabled={isFetching}
              >
                {isFetching ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                SMS abrufen
              </Button>
              <Button variant="outline" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Aktualisieren
              </Button>
            </div>
          </div>
          
          {/* Fetch Result Debug */}
          {lastFetchResult && (
            <div className="mt-4 p-4 border rounded-lg bg-muted/50">
              <p className="text-sm font-medium mb-2">Letztes Abruf-Ergebnis:</p>
              {lastFetchResult.results?.map((result, idx) => (
                <div key={idx} className="text-sm mb-2">
                  <span className="font-mono">{result.phone}</span>: 
                  {result.newMessages > 0 ? (
                    <Badge className="ml-2 bg-green-100 text-green-700">{result.newMessages} neue</Badge>
                  ) : (
                    <span className="text-muted-foreground ml-2">Keine neuen SMS</span>
                  )}
                  {result.error && (
                    <span className="text-destructive ml-2">Fehler: {result.error}</span>
                  )}
                  {result.debug && (
                    <details className="mt-1">
                      <summary className="text-xs text-muted-foreground cursor-pointer">Debug-Info anzeigen</summary>
                      <pre className="mt-2 p-2 bg-background rounded text-xs overflow-auto max-h-32 whitespace-pre-wrap">
                        {result.debug}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Gesamt SMS</p>
                <p className="text-2xl font-bold">{messages.length}</p>
              </div>
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Ungelesene</p>
                <p className="text-2xl font-bold text-amber-600">{unreadCount}</p>
              </div>
              <Badge className="bg-amber-100 text-amber-700">{unreadCount} neu</Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Mit Code</p>
                <p className="text-2xl font-bold text-green-600">
                  {messages.filter((m) => m.extracted_code).length}
                </p>
              </div>
              <Badge className="bg-green-100 text-green-700">Codes erkannt</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Suche nach Absender, Nachricht, Code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <div className="w-full md:w-64">
                <Select
                  value={selectedPhoneFilter}
                  onValueChange={setSelectedPhoneFilter}
                >
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Telefonnummer filtern" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle Nummern</SelectItem>
                    {phoneNumbers.map((phone) => (
                      <SelectItem key={phone.id} value={phone.id}>
                        {phone.phone_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedPhoneFilter !== "all" && (
                <Button
                  variant="destructive"
                  onClick={handleDeleteAllFromNumber}
                  disabled={deleteAllFromNumberMutation.isPending}
                >
                  {deleteAllFromNumberMutation.isPending ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  <span className="hidden md:inline ml-2">Alle löschen</span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filteredMessages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Keine SMS gefunden</h3>
            <p className="text-muted-foreground">
              {searchQuery
                ? "Keine SMS entsprechen Ihrer Suche"
                : "Es wurden noch keine SMS empfangen"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            {/* Table Header */}
            <div className="flex items-center gap-4 p-4 border-b bg-muted/50">
              <Checkbox
                checked={
                  selectedMessages.size === filteredMessages.length &&
                  filteredMessages.length > 0
                }
                onCheckedChange={toggleSelectAll}
              />
              <div className="flex-1 grid grid-cols-12 gap-4 text-sm font-medium text-muted-foreground">
                <div className="col-span-2">Telefonnummer</div>
                <div className="col-span-2">Absender</div>
                <div className="col-span-4">Nachricht</div>
                <div className="col-span-1">Code</div>
                <div className="col-span-2">Empfangen</div>
                <div className="col-span-1">Aktionen</div>
              </div>
            </div>

            {/* Messages */}
            <div className="divide-y">
              {filteredMessages.map((sms) => (
                <div
                  key={sms.id}
                  className={`flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors ${
                    !sms.is_read ? "bg-primary/5" : ""
                  }`}
                >
                  <Checkbox
                    checked={selectedMessages.has(sms.id)}
                    onCheckedChange={() => toggleSelect(sms.id)}
                  />
                  <div className="flex-1 grid grid-cols-12 gap-4 items-center">
                    {/* Phone Number */}
                    <div className="col-span-2 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-sm font-medium truncate">
                        {sms.phone_numbers?.phone_number || sms.phone_number}
                      </span>
                    </div>

                    {/* Sender */}
                    <div className="col-span-2">
                      <span className="text-sm">
                        {sms.sender || <span className="text-muted-foreground">Unbekannt</span>}
                      </span>
                    </div>

                    {/* Message */}
                    <div className="col-span-4">
                      <p className="text-sm line-clamp-2">{sms.message}</p>
                    </div>

                    {/* Code */}
                    <div className="col-span-1">
                      {sms.extracted_code ? (
                        <Button
                          variant={copiedId === sms.id ? "default" : "outline"}
                          size="sm"
                          className="font-mono text-xs px-2"
                          onClick={() => handleCopyCode(sms.extracted_code!, sms.id)}
                        >
                          {copiedId === sms.id ? (
                            <Check className="h-3 w-3 mr-1" />
                          ) : (
                            <Copy className="h-3 w-3 mr-1" />
                          )}
                          {sms.extracted_code}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground text-xs">–</span>
                      )}
                    </div>

                    {/* Received */}
                    <div className="col-span-2 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {sms.received_at
                        ? formatDistanceToNow(new Date(sms.received_at), {
                            addSuffix: true,
                            locale: de,
                          })
                        : formatDistanceToNow(new Date(sms.created_at), {
                            addSuffix: true,
                            locale: de,
                          })}
                    </div>

                    {/* Actions */}
                    <div className="col-span-1 flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditSms(sms)}
                        title="SMS bearbeiten"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setSelectedMessages(new Set([sms.id]));
                          setDeleteDialogOpen(true);
                        }}
                        title="SMS löschen"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>SMS löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie {selectedMessages.size} SMS unwiderruflich
              löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete All From Number Confirmation Dialog */}
      <AlertDialog open={deleteAllFromNumberDialogOpen} onOpenChange={setDeleteAllFromNumberDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alle SMS von dieser Nummer löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Sind Sie sicher, dass Sie alle SMS von{" "}
              <span className="font-semibold">
                {phoneNumbers.find(p => p.id === selectedPhoneFilter)?.phone_number}
              </span>{" "}
              unwiderruflich löschen möchten? Diese Aktion kann nicht rückgängig gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteAllFromNumber}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteAllFromNumberMutation.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
            Alle löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit SMS Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>SMS-Nachricht bearbeiten</DialogTitle>
            <DialogDescription>
              Ändern Sie den Text der SMS-Nachricht. Dies wird für den Mitarbeiter sichtbar sein.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {editingSms && (
              <>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-muted-foreground">Telefonnummer</Label>
                    <p className="font-mono">{editingSms.phone_number}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Absender</Label>
                    <p>{editingSms.sender || "Unbekannt"}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-message">Nachricht</Label>
                  <Textarea
                    id="edit-message"
                    value={editedMessage}
                    onChange={(e) => setEditedMessage(e.target.value)}
                    rows={5}
                    placeholder="SMS-Nachricht eingeben..."
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Abbrechen
            </Button>
            <Button 
              onClick={confirmEditSms}
              disabled={updateSmsMutation.isPending || !editedMessage.trim()}
            >
              {updateSmsMutation.isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SMSUebersicht;
