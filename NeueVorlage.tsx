import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, HelpCircle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkStep {
  id: string;
  title: string;
  description: string;
}

interface RequiredAttachment {
  id: string;
  name: string;
  description: string;
  required: boolean;
}

const NeueVorlage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);

  // Form State - Step 1
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("bankdrop");
  const [identificationMethod, setIdentificationMethod] = useState("videoident");
  const [priority, setPriority] = useState("medium");
  const [compensation, setCompensation] = useState("0.00");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [googlePlayUrl, setGooglePlayUrl] = useState("");
  const [appleStoreUrl, setAppleStoreUrl] = useState("");
  const [isStarterJob, setIsStarterJob] = useState(false);

  // Form State - Step 2
  const [workSteps, setWorkSteps] = useState<WorkStep[]>([]);

  // Form State - Step 3
  const [requiredAttachments, setRequiredAttachments] = useState<RequiredAttachment[]>([]);

  const steps = [
    { number: 1, title: "Grundinformationen" },
    { number: 2, title: "Arbeitsschritte definieren" },
    { number: 3, title: "Erforderliche Anhänge" },
  ];

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("job_templates").insert({
        title,
        description,
        category: type,
        identification_method: type === "platzhalter" ? null : identificationMethod,
        priority,
        compensation: parseFloat(compensation) || 0,
        work_hours: parseFloat(estimatedHours) || 0,
        google_play_url: googlePlayUrl || null,
        apple_store_url: appleStoreUrl || null,
        is_starter_job: isStarterJob,
        work_steps: JSON.stringify(workSteps),
        required_attachments: JSON.stringify(requiredAttachments),
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-templates"] });
      toast.success("Vorlage wurde erfolgreich erstellt");
      navigate("/admin/auftraege");
    },
    onError: () => {
      toast.error("Fehler beim Erstellen der Vorlage");
    },
  });

  const addWorkStep = () => {
    setWorkSteps([
      ...workSteps,
      { id: crypto.randomUUID(), title: "", description: "" },
    ]);
  };

  const updateWorkStep = (id: string, field: keyof WorkStep, value: string) => {
    setWorkSteps(
      workSteps.map((step) =>
        step.id === id ? { ...step, [field]: value } : step
      )
    );
  };

  const removeWorkStep = (id: string) => {
    setWorkSteps(workSteps.filter((step) => step.id !== id));
  };

  const addAttachment = () => {
    setRequiredAttachments([
      ...requiredAttachments,
      { id: crypto.randomUUID(), name: "", description: "", required: true },
    ]);
  };

  const updateAttachment = (
    id: string,
    field: keyof RequiredAttachment,
    value: string | boolean
  ) => {
    setRequiredAttachments(
      requiredAttachments.map((att) =>
        att.id === id ? { ...att, [field]: value } : att
      )
    );
  };

  const removeAttachment = (id: string) => {
    setRequiredAttachments(requiredAttachments.filter((att) => att.id !== id));
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!title.trim()) {
        toast.error("Bitte geben Sie einen Titel ein");
        return;
      }
      if (!description.trim()) {
        toast.error("Bitte geben Sie eine Beschreibung ein");
        return;
      }
    }
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      createMutation.mutate();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      navigate("/admin/auftraege");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/auftraege")}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Zurück
            </Button>
            <h1 className="text-xl font-bold">Neue Aufgabenvorlage erstellen</h1>
          </div>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex">
            {steps.map((step, index) => (
              <button
                key={step.number}
                onClick={() => setCurrentStep(step.number)}
                className={cn(
                  "flex-1 py-4 text-sm font-medium border-b-2 transition-colors",
                  currentStep === step.number
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {step.number}. {step.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Step 1: Grundinformationen */}
        {currentStep === 1 && (
          <Card>
            <CardContent className="p-6 space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title" className="text-primary">
                  Titel <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Titel der Aufgabenvorlage"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description" className="text-primary">
                  Beschreibung <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detaillierte Beschreibung der Aufgabe"
                  rows={5}
                />
              </div>

              {/* Type & Identification Method */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-primary">
                    Typ <span className="text-destructive">*</span>
                  </Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bankdrop">Bankdrop</SelectItem>
                      <SelectItem value="exchanger">Exchanger</SelectItem>
                      <SelectItem value="platzhalter">Platzhalter</SelectItem>
                      <SelectItem value="other">Sonstige</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {type !== "platzhalter" && (
                  <div className="space-y-2">
                    <Label className="text-primary">
                      Identifikationsmethode <span className="text-destructive">*</span>
                    </Label>
                    <RadioGroup
                      value={identificationMethod}
                      onValueChange={setIdentificationMethod}
                      className="space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="videoident" id="videoident" />
                        <Label htmlFor="videoident" className="font-normal cursor-pointer">
                          VideoIdent (Video-Chat)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="postident" id="postident" />
                        <Label htmlFor="postident" className="font-normal cursor-pointer">
                          PostIdent (Postversand)
                        </Label>
                      </div>
                    </RadioGroup>
                    <p className="text-xs text-muted-foreground">
                      Mitarbeiter führen Video-Chat für Identifikation durch
                    </p>
                  </div>
                )}
              </div>

              {/* Priority & Compensation */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-primary">
                    Priorität <span className="text-destructive">*</span>
                  </Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">Hoch</SelectItem>
                      <SelectItem value="medium">Mittel</SelectItem>
                      <SelectItem value="low">Niedrig</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="compensation">Vergütungsbetrag (€)</Label>
                  <Input
                    id="compensation"
                    type="number"
                    min="0"
                    step="0.01"
                    value={compensation}
                    onChange={(e) => setCompensation(e.target.value)}
                    placeholder="0.00"
                  />
                  <p className="text-xs text-muted-foreground">
                    Standard-Vergütung für diese Aufgabe. Kann bei der Zuweisung
                    überschrieben werden.
                  </p>
                </div>
              </div>

              {/* Estimated Hours */}
              <div className="space-y-2">
                <Label htmlFor="hours">Geschätzte Stunden</Label>
                <Input
                  id="hours"
                  type="number"
                  min="0"
                  step="0.5"
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(e.target.value)}
                  placeholder="Geschätzte Arbeitsstunden"
                  className="max-w-md"
                />
              </div>

              {/* App Store URLs */}
              <div className="space-y-4">
                <h3 className="font-semibold">App Store URLs</h3>
                <p className="text-sm text-muted-foreground">
                  Fügen Sie App Store URLs hinzu, die automatisch bei Task-Zuweisungen
                  verfügbar sind
                </p>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="google">Google Play Store URL</Label>
                    <Input
                      id="google"
                      value={googlePlayUrl}
                      onChange={(e) => setGooglePlayUrl(e.target.value)}
                      placeholder="https://play.google.com/store/apps/..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="apple">Apple App Store URL</Label>
                    <Input
                      id="apple"
                      value={appleStoreUrl}
                      onChange={(e) => setAppleStoreUrl(e.target.value)}
                      placeholder="https://apps.apple.com/app/..."
                    />
                  </div>
                </div>
              </div>

              {/* Starter Job Toggle */}
              <Card className="bg-muted/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Switch
                      checked={isStarterJob}
                      onCheckedChange={setIsStarterJob}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Label className="font-medium cursor-pointer">
                          Als Starter-Job für neue Mitarbeiter festlegen
                        </Label>
                        <Tooltip>
                          <TooltipTrigger>
                            <HelpCircle className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>
                              Diese Aufgabe wird automatisch neuen Mitarbeitern
                              zugewiesen
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Diese Aufgabe wird automatisch jedem neuen Mitarbeiter direkt
                        nach der Registrierung zugewiesen.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Arbeitsschritte definieren */}
        {currentStep === 2 && (
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Arbeitsschritte</h2>
                  <p className="text-sm text-muted-foreground">
                    Definieren Sie die einzelnen Schritte, die der Mitarbeiter
                    durchführen soll
                  </p>
                </div>
                <Button onClick={addWorkStep}>
                  <Plus className="h-4 w-4 mr-2" />
                  Schritt hinzufügen
                </Button>
              </div>

              {workSteps.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <p className="text-muted-foreground mb-4">
                    Noch keine Arbeitsschritte definiert
                  </p>
                  <Button variant="outline" onClick={addWorkStep}>
                    <Plus className="h-4 w-4 mr-2" />
                    Ersten Schritt hinzufügen
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {workSteps.map((step, index) => (
                    <Card key={step.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold text-sm">
                            {index + 1}
                          </div>
                          <div className="flex-1 space-y-4">
                            <div className="space-y-2">
                              <Label>Titel</Label>
                              <Input
                                value={step.title}
                                onChange={(e) =>
                                  updateWorkStep(step.id, "title", e.target.value)
                                }
                                placeholder="z.B. App herunterladen"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Beschreibung</Label>
                              <Textarea
                                value={step.description}
                                onChange={(e) =>
                                  updateWorkStep(step.id, "description", e.target.value)
                                }
                                placeholder="Detaillierte Anweisungen für diesen Schritt..."
                                rows={3}
                              />
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => removeWorkStep(step.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Erforderliche Anhänge */}
        {currentStep === 3 && (
          <Card>
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Erforderliche Anhänge</h2>
                  <p className="text-sm text-muted-foreground">
                    Definieren Sie welche Dokumente/Screenshots der Mitarbeiter
                    hochladen muss
                  </p>
                </div>
                <Button onClick={addAttachment}>
                  <Plus className="h-4 w-4 mr-2" />
                  Anhang hinzufügen
                </Button>
              </div>

              {requiredAttachments.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <p className="text-muted-foreground mb-4">
                    Keine erforderlichen Anhänge definiert
                  </p>
                  <Button variant="outline" onClick={addAttachment}>
                    <Plus className="h-4 w-4 mr-2" />
                    Ersten Anhang hinzufügen
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {requiredAttachments.map((att, index) => (
                    <Card key={att.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-secondary text-secondary-foreground font-semibold text-sm">
                            {index + 1}
                          </div>
                          <div className="flex-1 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Name</Label>
                                <Input
                                  value={att.name}
                                  onChange={(e) =>
                                    updateAttachment(att.id, "name", e.target.value)
                                  }
                                  placeholder="z.B. Screenshot der Anmeldung"
                                />
                              </div>
                              <div className="flex items-end gap-2">
                                <div className="flex items-center space-x-2">
                                  <Switch
                                    checked={att.required}
                                    onCheckedChange={(checked) =>
                                      updateAttachment(att.id, "required", checked)
                                    }
                                  />
                                  <Label>Pflichtfeld</Label>
                                </div>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>Beschreibung</Label>
                              <Textarea
                                value={att.description}
                                onChange={(e) =>
                                  updateAttachment(att.id, "description", e.target.value)
                                }
                                placeholder="Welches Dokument wird benötigt..."
                                rows={2}
                              />
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => removeAttachment(att.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="border-t bg-card sticky bottom-0">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button variant="outline" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Zurück
          </Button>
          <Button onClick={handleNext} disabled={createMutation.isPending}>
            {currentStep === 3 ? (
              createMutation.isPending ? (
                "Wird erstellt..."
              ) : (
                "Vorlage erstellen"
              )
            ) : (
              <>
                Weiter
                <ChevronDown className="h-4 w-4 ml-2 rotate-[-90deg]" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NeueVorlage;
