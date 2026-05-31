import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Shield, ArrowLeft, AlertCircle, Upload, Check, User, FileText, Info
} from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";

type DocumentType = "personalausweis" | "reisepass" | "fuehrerschein";
type DocumentSide = "front" | "back" | "passport" | "address_proof";

interface UploadedDoc {
  side: DocumentSide;
  fileName: string;
  filePath: string;
}

const documentRequirements: Record<DocumentType, { side: DocumentSide; label: string; description?: string }[]> = {
  personalausweis: [
    { side: "front", label: "Personalausweis (Vorderseite)" },
    { side: "back", label: "Personalausweis (Rückseite)" },
    { side: "address_proof", label: "Adressnachweis", description: "Stromrechnung, Mietvertrag (nicht älter als 3 Monate)" },
  ],
  reisepass: [
    { side: "passport", label: "Reisepass" },
    { side: "address_proof", label: "Adressnachweis", description: "Stromrechnung, Mietvertrag (nicht älter als 3 Monate)" },
  ],
  fuehrerschein: [
    { side: "front", label: "Führerschein (Vorderseite)" },
    { side: "back", label: "Führerschein (Rückseite)" },
    { side: "address_proof", label: "Adressnachweis", description: "Stromrechnung, Mietvertrag (nicht älter als 3 Monate)" },
  ],
};

const MitarbeiterVerifizierung = () => {
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<string>("not_started");
  const [selectedDocType, setSelectedDocType] = useState<DocumentType | null>(null);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([]);
  const [isUploading, setIsUploading] = useState<DocumentSide | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentUploadSide, setCurrentUploadSide] = useState<DocumentSide | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/mitarbeiter/login");
      return;
    }
    setUserId(user.id);

    const { data: emp } = await supabase
      .from("employees")
      .select("id, kyc_status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!emp) {
      navigate("/mitarbeiter/login");
      return;
    }

    setEmployeeId(emp.id);
    setKycStatus(emp.kyc_status || "not_started");

    // Load existing documents
    const { data: docs } = await supabase
      .from("kyc_documents")
      .select("*")
      .eq("employee_id", emp.id);

    if (docs && docs.length > 0) {
      const firstDoc = docs[0];
      setSelectedDocType(firstDoc.document_type as DocumentType);
      setUploadedDocs(docs.map(d => ({
        side: d.document_side as DocumentSide,
        fileName: d.file_name,
        filePath: d.file_path,
      })));
    }
  };

  const handleDocTypeSelect = (type: DocumentType) => {
    if (uploadedDocs.length > 0 && selectedDocType !== type) {
      setUploadedDocs([]);
    }
    setSelectedDocType(type);
  };

  const triggerUpload = (side: DocumentSide) => {
    setCurrentUploadSide(side);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !employeeId || !selectedDocType || !currentUploadSide) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      toast({ variant: "destructive", title: "Fehler", description: "Nur JPG, PNG, WebP oder PDF erlaubt." });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Fehler", description: "Datei darf max. 10 MB groß sein." });
      return;
    }

    setIsUploading(currentUploadSide);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${employeeId}/${selectedDocType}_${currentUploadSide}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("kyc-documents")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const existingDoc = uploadedDocs.find(d => d.side === currentUploadSide);
      if (existingDoc) {
        await supabase.from("kyc_documents").delete().eq("employee_id", employeeId).eq("document_side", currentUploadSide);
        await supabase.storage.from("kyc-documents").remove([existingDoc.filePath]);
      }

      await supabase.from("kyc_documents").insert({
        employee_id: employeeId,
        document_type: selectedDocType,
        document_side: currentUploadSide,
        file_name: file.name,
        file_path: fileName,
        status: "pending",
      });

      setUploadedDocs(prev => [
        ...prev.filter(d => d.side !== currentUploadSide),
        { side: currentUploadSide, fileName: file.name, filePath: fileName }
      ]);

      toast({ title: "Hochgeladen", description: `${file.name} erfolgreich hochgeladen.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Fehler", description: "Upload fehlgeschlagen." });
    } finally {
      setIsUploading(null);
      setCurrentUploadSide(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!employeeId || !selectedDocType) return;
    const required = documentRequirements[selectedDocType];
    const allUploaded = required.every(r => uploadedDocs.some(d => d.side === r.side));
    if (!allUploaded) {
      toast({ variant: "destructive", title: "Fehler", description: "Bitte laden Sie alle erforderlichen Dokumente hoch." });
      return;
    }

    setIsSubmitting(true);
    try {
      await supabase.from("employees").update({
        kyc_status: "pending",
        kyc_submitted_at: new Date().toISOString(),
      }).eq("id", employeeId);

      setKycStatus("pending");
      toast({ title: "Eingereicht", description: "Ihre Dokumente werden geprüft." });
    } catch {
      toast({ variant: "destructive", title: "Fehler", description: "Einreichung fehlgeschlagen." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const required = selectedDocType ? documentRequirements[selectedDocType] : [];
  const uploadedCount = uploadedDocs.length;
  const requiredCount = required.length;
  const allUploaded = requiredCount > 0 && uploadedCount >= requiredCount;
  const canUpload = kycStatus === "not_started" || kycStatus === "rejected";
  const canSubmit = allUploaded && canUpload;

  return (
    <MitarbeiterLayout
      title="Identitätsverifizierung"
      subtitle="Verifizieren Sie Ihre Identität für vollen Plattformzugriff"
    >
      <div className="max-w-3xl mx-auto">
        {/* Header with back button */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-100 to-orange-100 flex items-center justify-center">
              <Shield className="h-6 w-6 text-pink-500" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Identitätsverifizierung</h2>
              <p className="text-sm text-muted-foreground">Verifizieren Sie Ihre Identität für vollen Plattformzugriff</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate("/mitarbeiter")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Zurück zum Profil
          </Button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Status Banner */}
        {kycStatus === "pending" && (
          <Card className="border-amber-200 bg-amber-50 mb-6">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-medium text-amber-800">Verifizierung in Bearbeitung</p>
                <p className="text-sm text-amber-700">Ihre Dokumente werden geprüft. Dies dauert in der Regel 1-2 Werktage.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {kycStatus === "approved" && (
          <Card className="border-primary/20 bg-primary/5 mb-6">
            <CardContent className="p-4 flex items-center gap-3">
              <Check className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-primary">Verifizierung abgeschlossen</p>
                <p className="text-sm text-muted-foreground">Ihre Identität wurde erfolgreich verifiziert.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {kycStatus === "rejected" && (
          <Card className="border-destructive/30 bg-destructive/5 mb-6">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <div>
                <p className="font-medium text-destructive">Verifizierung abgelehnt</p>
                <p className="text-sm text-muted-foreground">Ihre Dokumente wurden abgelehnt. Bitte laden Sie neue Dokumente hoch und reichen Sie diese erneut ein.</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Card */}
        <Card className="border-t-4 border-t-destructive">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5" />
              <div>
                <CardTitle>KYC-Dokumente hochladen</CardTitle>
                <CardDescription>Laden Sie Ihre Identitätsdokumente zur Verifizierung hoch</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Alert */}
            {kycStatus === "not_started" && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertCircle className="h-5 w-5" />
                  <span className="font-medium">Verifizierung ausstehend</span>
                </div>
                <p className="text-sm text-amber-700 mt-1">Bitte laden Sie die erforderlichen Dokumente hoch.</p>
              </div>
            )}

            {/* Instructions */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 flex items-start gap-3">
              <FileText className="h-5 w-5 text-primary mt-0.5" />
              <p className="text-sm text-foreground">
                Wählen Sie zunächst einen Ausweistyp und laden Sie dann alle erforderlichen Dokumente hoch.
              </p>
            </div>

            {/* Step 1: Document Type Selection */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="h-6 w-6 rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">1</div>
                <span className="font-medium">Ausweisdokument auswählen</span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {(["personalausweis", "reisepass", "fuehrerschein"] as DocumentType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => handleDocTypeSelect(type)}
                    disabled={!canUpload}
                    className={`px-3 py-2.5 rounded-lg border-2 transition-all ${
                      selectedDocType === type
                        ? "border-destructive bg-destructive/5"
                        : "border-muted hover:border-muted-foreground/30"
                    } ${!canUpload ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="text-left">
                          <span className="font-medium text-sm block">
                            {type === "personalausweis" && "Personalausweis"}
                            {type === "reisepass" && "Reisepass"}
                            {type === "fuehrerschein" && "Führerschein"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {type === "personalausweis" && "Vorder- und Rückseite"}
                            {type === "reisepass" && "Hauptseite mit Foto"}
                            {type === "fuehrerschein" && "Vorder- und Rückseite"}
                          </span>
                        </div>
                      </div>
                      {selectedDocType === type && (
                        <Check className="h-4 w-4 text-destructive shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Document Upload */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">2</div>
                  <span className="font-medium">Dokumente hochladen</span>
                </div>
                {selectedDocType && (
                  <span className="text-sm text-muted-foreground">
                    {uploadedCount} / {requiredCount} hochgeladen
                  </span>
                )}
              </div>

              {!selectedDocType ? (
                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <User className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">Bitte wählen Sie zuerst einen Ausweistyp aus</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {required.map((req) => {
                    const uploaded = uploadedDocs.find(d => d.side === req.side);
                    const isCurrentlyUploading = isUploading === req.side;

                    return (
                      <div
                        key={req.side}
                        className={`flex items-center justify-between p-4 rounded-lg border ${
                          uploaded ? "border-primary/30 bg-primary/5" : "border-muted"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Upload className={`h-5 w-5 ${uploaded ? "text-primary" : "text-muted-foreground"}`} />
                          <div>
                            <p className="font-medium text-sm">{req.label}</p>
                            {req.description && (
                              <p className="text-xs text-muted-foreground">{req.description}</p>
                            )}
                            {uploaded && (
                              <p className="text-xs text-primary mt-1">{uploaded.fileName}</p>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant={uploaded ? "outline" : "default"}
                          onClick={() => triggerUpload(req.side)}
                          disabled={isCurrentlyUploading || !canUpload}
                          className={!uploaded ? "bg-green-600 hover:bg-green-700 shadow-[0_4px_12px_rgba(0,0,0,0.3)] hover:shadow-[0_6px_20px_rgba(34,197,94,0.5)] transition-all duration-200" : ""}
                        >
                          {isCurrentlyUploading ? (
                            "Hochladen..."
                          ) : uploaded ? (
                            <>
                              <Check className="h-4 w-4 mr-1" />
                              Ersetzen
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-1" />
                              Hochladen
                            </>
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Submit */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="h-6 w-6 rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">3</div>
                <span className="font-medium">Zur Überprüfung einreichen</span>
              </div>

              {!allUploaded && (
                <div className="flex items-center gap-2 text-amber-600 text-sm mb-4">
                  <AlertCircle className="h-4 w-4" />
                  Bitte laden Sie alle erforderlichen Dokumente hoch
                </div>
              )}

              <Button
                disabled={!canSubmit || isSubmitting}
                onClick={handleSubmit}
                className={canSubmit ? "bg-black hover:bg-black/90 text-white hover:shadow-[0_6px_20px_rgba(0,0,0,0.5)] transition-all duration-200" : "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"}
              >
                <FileText className="h-4 w-4 mr-2" />
                {isSubmitting ? "Wird eingereicht..." : "Zur Prüfung einreichen"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mt-6">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Hinweise zur Verifizierung</p>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                  <li>Akzeptierte Formate: JPG, PNG, WebP oder PDF (max. 10 MB)</li>
                  <li>Dokumente müssen gut lesbar und nicht abgelaufen sein</li>
                  <li>Die Überprüfung dauert in der Regel 1-2 Werktage</li>
                  <li>Bei Fragen wenden Sie sich an unseren Support</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterVerifizierung;
