import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAppSettings } from "@/hooks/use-app-settings";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import SignaturePad from "@/components/ui/signature-pad";
import {
  FileText,
  Calendar,
  Euro,
  Download,
  CheckCircle,
  Loader2,
  AlertCircle,
  PenTool,
} from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { toast } from "sonner";

interface Contract {
  id: string;
  title: string;
  status: string;
  signed_at: string | null;
  valid_from: string | null;
  valid_until: string | null;
  monthly_salary: number | null;
  content: string | null;
  created_at: string;
  employee_signature_url?: string | null;
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending: {
    label: "Unterschrift erforderlich",
    color: "bg-amber-100 text-amber-700",
    icon: <AlertCircle className="h-4 w-4" />,
  },
  signed: {
    label: "Unterschrieben",
    color: "bg-green-100 text-green-700",
    icon: <CheckCircle className="h-4 w-4" />,
  },
  active: {
    label: "Aktiv",
    color: "bg-blue-100 text-blue-700",
    icon: <CheckCircle className="h-4 w-4" />,
  },
  expired: {
    label: "Abgelaufen",
    color: "bg-gray-100 text-gray-700",
    icon: null,
  },
  terminated: {
    label: "Gekündigt",
    color: "bg-red-100 text-red-700",
    icon: null,
  },
};

const MitarbeiterVertraege = () => {
  const { user } = useAuth();
  const { settings } = useAppSettings();
  const queryClient = useQueryClient();
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [showSignDialog, setShowSignDialog] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  // Get CEO signature settings
  const signerName = (settings.contract_signer_name as string) || "Geschäftsführer";
  const signerTitle = (settings.contract_signer_title as string) || "Geschäftsführer";
  const signatureUrl = settings.contract_signature_url as string | undefined;

  // Fetch employee data
  const { data: employee } = useQuery({
    queryKey: ["employee-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employees")
        .select("id, first_name, last_name")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch contracts
  const { data: contracts = [], isLoading, refetch } = useQuery({
    queryKey: ["my-contracts", employee?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_contracts")
        .select("*")
        .eq("employee_id", employee!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Contract[];
    },
    enabled: !!employee?.id,
  });

  // Sign contract mutation
  const signContract = useMutation({
    mutationFn: async ({ contractId, signatureUrl }: { contractId: string; signatureUrl: string }) => {
      const { error } = await supabase
        .from("employee_contracts")
        .update({
          status: "signed",
          signed_at: new Date().toISOString(),
          employee_signature_url: signatureUrl,
        })
        .eq("id", contractId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-contracts", employee?.id] });
      toast.success("Vertrag erfolgreich unterschrieben!");
      setShowSignDialog(false);
      setSelectedContract(null);
      setAgreedToTerms(false);
      setSignatureDataUrl(null);
    },
    onError: (error: Error) => {
      toast.error("Fehler beim Unterschreiben: " + error.message);
    },
  });

  const handleDownloadPdf = (contract: Contract) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Pop-up wurde blockiert. Bitte erlauben Sie Pop-ups.");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="de">
      <head>
        <meta charset="UTF-8">
        <title>${contract.title}</title>
        <style>
          body {
            font-family: 'Times New Roman', serif;
            padding: 40px;
            max-width: 800px;
            margin: 0 auto;
            line-height: 1.6;
          }
          h1 {
            text-align: center;
            margin-bottom: 30px;
          }
          .meta {
            margin-bottom: 30px;
            padding: 15px;
            background: #f5f5f5;
            border-radius: 4px;
          }
          .meta p {
            margin: 5px 0;
          }
          .content {
            margin-top: 20px;
          }
          .signature-area {
            margin-top: 60px;
            display: flex;
            justify-content: space-between;
          }
          .signature-box {
            width: 45%;
            border-top: 1px solid #000;
            padding-top: 10px;
            text-align: center;
          }
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <h1>${contract.title}</h1>
        <div class="meta">
          ${contract.monthly_salary ? `<p><strong>Monatliches Gehalt:</strong> ${contract.monthly_salary.toFixed(2)} €</p>` : ""}
          ${contract.valid_from ? `<p><strong>Gültig ab:</strong> ${format(new Date(contract.valid_from), "dd.MM.yyyy", { locale: de })}</p>` : ""}
          ${contract.valid_until ? `<p><strong>Gültig bis:</strong> ${format(new Date(contract.valid_until), "dd.MM.yyyy", { locale: de })}</p>` : "<p><strong>Laufzeit:</strong> Unbefristet</p>"}
          ${contract.signed_at ? `<p><strong>Unterschrieben am:</strong> ${format(new Date(contract.signed_at), "dd.MM.yyyy HH:mm", { locale: de })}</p>` : ""}
        </div>
        <div class="content">
          ${contract.content || "<p>Kein Vertragsinhalt vorhanden.</p>"}
        </div>
        <div class="signature-area">
          <div class="signature-box">
            ${signatureUrl ? `<img src="${signatureUrl}" alt="Geschäftsführer Unterschrift" style="max-height: 50px; margin-bottom: 10px;" />` : ""}
            <p>${signerName}</p>
            <p style="font-size: 12px; color: #666;">${signerTitle}</p>
          </div>
          <div class="signature-box">
            <p>Arbeitnehmer</p>
            ${contract.signed_at ? `<p style='color: green;'>✓ Digital unterschrieben am ${format(new Date(contract.signed_at), "dd.MM.yyyy", { locale: de })}</p>` : ""}
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const pendingContracts = contracts.filter((c) => c.status === "pending");
  const signedContracts = contracts.filter((c) => c.status !== "pending");

  return (
    <MitarbeiterLayout
      title="Meine Verträge"
      subtitle="Verwalten und unterschreiben Sie Ihre Arbeitsverträge"
      onRefresh={() => refetch()}
    >
      {isLoading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            Lädt Verträge...
          </CardContent>
        </Card>
      ) : contracts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Sie haben noch keine Verträge.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Sobald Ihnen ein Vertrag zugewiesen wird, erscheint er hier.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Pending Contracts - Require Action */}
          {pendingContracts.length > 0 && (
            <Card className="border-amber-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-700">
                  <AlertCircle className="h-5 w-5" />
                  Unterschrift erforderlich ({pendingContracts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingContracts.map((contract) => (
                  <div
                    key={contract.id}
                    className="flex items-center justify-between p-4 border border-amber-200 rounded-lg bg-amber-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-amber-600" />
                      <div>
                        <p className="font-medium text-foreground">{contract.title}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          {contract.monthly_salary && (
                            <span className="flex items-center gap-1">
                              <Euro className="h-3 w-3" />
                              {contract.monthly_salary.toFixed(2)} €/Monat
                            </span>
                          )}
                          {contract.valid_from && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Ab {format(new Date(contract.valid_from), "dd.MM.yyyy", { locale: de })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedContract(contract)}
                      >
                        Ansehen
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedContract(contract);
                          setShowSignDialog(true);
                        }}
                      >
                        <PenTool className="h-4 w-4 mr-2" />
                        Unterschreiben
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Signed Contracts */}
          {signedContracts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Unterschriebene Verträge ({signedContracts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {signedContracts.map((contract) => {
                  const status = statusConfig[contract.status] || statusConfig.signed;
                  return (
                    <div
                      key={contract.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-foreground">{contract.title}</p>
                            <Badge className={`${status.color} border-0`}>
                              {status.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            {contract.monthly_salary && (
                              <span className="flex items-center gap-1">
                                <Euro className="h-3 w-3" />
                                {contract.monthly_salary.toFixed(2)} €/Monat
                              </span>
                            )}
                            {contract.signed_at && (
                              <span className="flex items-center gap-1 text-green-600">
                                <CheckCircle className="h-3 w-3" />
                                Unterschrieben am {format(new Date(contract.signed_at), "dd.MM.yyyy", { locale: de })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedContract(contract)}
                        >
                          Ansehen
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadPdf(contract)}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          PDF
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Contract View Dialog */}
      <Dialog
        open={!!selectedContract && !showSignDialog}
        onOpenChange={(open) => !open && setSelectedContract(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <FileText className="h-5 w-5" />
              {selectedContract?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedContract && (
            <div className="space-y-4">
              {/* Contract Metadata */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
                {selectedContract.monthly_salary && (
                  <div className="flex items-center gap-2">
                    <Euro className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Gehalt</p>
                      <p className="font-medium">{selectedContract.monthly_salary.toFixed(2)} €/Monat</p>
                    </div>
                  </div>
                )}
                {selectedContract.valid_from && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Gültig ab</p>
                      <p className="font-medium">
                        {format(new Date(selectedContract.valid_from), "dd.MM.yyyy", { locale: de })}
                      </p>
                    </div>
                  </div>
                )}
                {selectedContract.signed_at && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-xs text-muted-foreground">Unterschrieben</p>
                      <p className="font-medium text-green-600">
                        {format(new Date(selectedContract.signed_at), "dd.MM.yyyy", { locale: de })}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Contract Content */}
              <div className="space-y-2">
                <h4 className="font-medium">Vertragsinhalt</h4>
                {selectedContract.content ? (
                  <div
                    className="prose prose-sm max-w-none dark:prose-invert p-4 border rounded-lg bg-background"
                    dangerouslySetInnerHTML={{ __html: selectedContract.content }}
                  />
                ) : (
                  <p className="text-muted-foreground text-sm p-4 border rounded-lg">
                    Kein Vertragsinhalt vorhanden.
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedContract(null)}>
              Schließen
            </Button>
            {selectedContract && (
              <Button onClick={() => handleDownloadPdf(selectedContract)}>
                <Download className="h-4 w-4 mr-2" />
                Als PDF drucken
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign Contract Dialog */}
      <Dialog open={showSignDialog} onOpenChange={setShowSignDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenTool className="h-5 w-5" />
              Vertrag unterschreiben
            </DialogTitle>
            <DialogDescription>
              Bitte lesen Sie den Vertrag sorgfältig durch und bestätigen Sie Ihre Zustimmung.
            </DialogDescription>
          </DialogHeader>

          {selectedContract && (
            <div className="space-y-4">
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="font-medium">{selectedContract.title}</p>
                {selectedContract.monthly_salary && (
                  <p className="text-sm text-muted-foreground">
                    Gehalt: {selectedContract.monthly_salary.toFixed(2)} €/Monat
                  </p>
                )}
              </div>

              {/* Contract Preview */}
              {selectedContract.content && (
                <div className="max-h-[300px] overflow-y-auto border rounded-lg p-4">
                  <div
                    className="prose prose-sm max-w-none dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: selectedContract.content }}
                  />
              </div>
              )}

              <Separator />

              {/* Signature Pad */}
              <div>
                <h4 className="font-medium mb-2">Ihre Unterschrift</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Bitte unterschreiben Sie mit der Maus oder dem Finger im Feld unten.
                </p>
                <SignaturePad
                  onSave={(dataUrl) => setSignatureDataUrl(dataUrl)}
                  disabled={signContract.isPending}
                />
                {signatureDataUrl && (
                  <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle className="h-4 w-4" />
                    Unterschrift erfasst
                  </p>
                )}
              </div>

              <Separator />

              {/* Agreement Checkbox */}
              <div className="flex items-start gap-3 p-4 border rounded-lg bg-muted/20">
                <Checkbox
                  id="agree"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
                />
                <Label htmlFor="agree" className="text-sm cursor-pointer leading-relaxed">
                  Ich habe den Vertrag vollständig gelesen und stimme allen Bedingungen zu.
                  Ich bestätige, dass meine digitale Unterschrift rechtlich bindend ist.
                </Label>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSignDialog(false);
                setAgreedToTerms(false);
                setSignatureDataUrl(null);
              }}
            >
              Abbrechen
            </Button>
            <Button
              onClick={() => selectedContract && signatureDataUrl && signContract.mutate({ 
                contractId: selectedContract.id, 
                signatureUrl: signatureDataUrl 
              })}
              disabled={!agreedToTerms || !signatureDataUrl || signContract.isPending}
            >
              {signContract.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <PenTool className="h-4 w-4 mr-2" />
              )}
              Jetzt unterschreiben
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterVertraege;
