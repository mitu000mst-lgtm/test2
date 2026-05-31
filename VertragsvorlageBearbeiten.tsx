import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import RichTextEditor from "@/components/ui/rich-text-editor";
import { supabase } from "@/integrations/supabase/client";

interface Variable {
  id: string;
  name: string;
  defaultValue: string;
}

const VertragsvorlageBearbeiten = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  
  // Form state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveAsNewVersion, setSaveAsNewVersion] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Teilzeit");
  const [version, setVersion] = useState("1");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [contractText, setContractText] = useState("");
  const [variables, setVariables] = useState<Variable[]>([]);
  const [isActive, setIsActive] = useState(true);

  // Load existing template
  useEffect(() => {
    const loadTemplate = async () => {
      if (!id) return;

      const { data, error } = await supabase
        .from("contract_templates")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        console.error("Error loading template:", error);
        toast.error("Fehler beim Laden der Vorlage");
        navigate("/admin/einstellungen");
        return;
      }

      if (!data) {
        toast.error("Vorlage nicht gefunden");
        navigate("/admin/einstellungen");
        return;
      }

      setTitle(data.title);
      setCategory(data.category);
      setVersion(String(data.version));
      setMonthlySalary(data.monthly_salary ? String(data.monthly_salary) : "");
      setContractText(data.content || "");
      setIsActive(data.is_active ?? true);
      
      // Load variables
      if (data.variables && Array.isArray(data.variables)) {
        setVariables(
          (data.variables as { name: string; defaultValue: string }[]).map((v) => ({
            id: crypto.randomUUID(),
            name: v.name,
            defaultValue: v.defaultValue || "",
          }))
        );
      }

      setIsLoading(false);
    };

    loadTemplate();
  }, [id, navigate]);

  // Extract variables from contract text
  useEffect(() => {
    if (isLoading) return;
    
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = contractText.matchAll(regex);
    const foundVariables = new Set<string>();
    
    for (const match of matches) {
      foundVariables.add(match[1].trim());
    }

    // Keep existing variable values, add new ones
    setVariables(prev => {
      const existingMap = new Map(prev.map(v => [v.name, v]));
      const newVariables: Variable[] = [];

      foundVariables.forEach(name => {
        if (existingMap.has(name)) {
          newVariables.push(existingMap.get(name)!);
        } else {
          newVariables.push({
            id: crypto.randomUUID(),
            name,
            defaultValue: "",
          });
        }
      });

      return newVariables;
    });
  }, [contractText, isLoading]);

  const updateVariableValue = (variableId: string, value: string) => {
    setVariables(prev => 
      prev.map(v => v.id === variableId ? { ...v, defaultValue: value } : v)
    );
  };

  const removeVariable = (variableId: string) => {
    setVariables(prev => prev.filter(v => v.id !== variableId));
  };

  const addManualVariable = () => {
    const name = window.prompt("Variablenname eingeben (ohne {{ }}):"); 
    if (name && name.trim()) {
      setVariables(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          defaultValue: "",
        },
      ]);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Bitte geben Sie einen Titel ein");
      return;
    }

    setIsSaving(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      
      if (saveAsNewVersion) {
        // Create new version
        const newVersion = parseInt(version) + 1;
        const { error } = await supabase
          .from("contract_templates")
          .insert({
            title: title.trim(),
            category,
            version: newVersion,
            monthly_salary: monthlySalary ? parseFloat(monthlySalary) : null,
            content: contractText,
            variables: variables.map(v => ({ name: v.name, defaultValue: v.defaultValue })),
            created_by: userData.user?.id,
            is_active: isActive,
          });

        if (error) {
          console.error("Error creating new version:", error);
          toast.error("Fehler beim Erstellen der neuen Version: " + error.message);
          return;
        }

        toast.success(`Neue Version ${newVersion} erfolgreich erstellt`);
      } else {
        // Update existing
        const { error } = await supabase
          .from("contract_templates")
          .update({
            title: title.trim(),
            category,
            version: parseInt(version) || 1,
            monthly_salary: monthlySalary ? parseFloat(monthlySalary) : null,
            content: contractText,
            variables: variables.map(v => ({ name: v.name, defaultValue: v.defaultValue })),
            is_active: isActive,
          })
          .eq("id", id);

        if (error) {
          console.error("Error updating contract template:", error);
          toast.error("Fehler beim Speichern: " + error.message);
          return;
        }

        toast.success("Vertragsvorlage erfolgreich aktualisiert");
      }

      navigate("/admin/einstellungen");
    } catch (err) {
      console.error("Error:", err);
      toast.error("Ein unerwarteter Fehler ist aufgetreten");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    navigate("/admin/einstellungen");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold">Vorlage bearbeiten</h1>
      </div>

      {/* Version Checkbox */}
      <Card className="bg-muted/30 border-muted">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Checkbox
              id="newVersion"
              checked={saveAsNewVersion}
              onCheckedChange={(checked) => setSaveAsNewVersion(checked === true)}
            />
            <div>
              <Label htmlFor="newVersion" className="font-medium cursor-pointer">
                Als neue Version speichern (Version {parseInt(version) + 1})
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                Wenn aktiviert, wird eine neue Version der Vorlage erstellt, anstatt die bestehende zu überschreiben.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title">Titel</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Arbeitsvertrag – Teilzeit"
          />
        </div>

        {/* Category */}
        <div className="space-y-2">
          <Label htmlFor="category">Kategorie</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Vollzeit">Vollzeit</SelectItem>
              <SelectItem value="Teilzeit">Teilzeit</SelectItem>
              <SelectItem value="Minijob">Minijob</SelectItem>
              <SelectItem value="Freelance">Freelance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Version */}
        <div className="space-y-2">
          <Label htmlFor="version">Version</Label>
          <Input
            id="version"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="1"
            disabled={saveAsNewVersion}
          />
        </div>

        {/* Monthly Salary */}
        <div className="space-y-2">
          <Label htmlFor="salary">Monatliches Gehalt (€)</Label>
          <Input
            id="salary"
            type="number"
            value={monthlySalary}
            onChange={(e) => setMonthlySalary(e.target.value)}
            placeholder="2560"
          />
        </div>
      </div>

      {/* Active Status */}
      <div className="flex items-center gap-3">
        <Checkbox
          id="isActive"
          checked={isActive}
          onCheckedChange={(checked) => setIsActive(checked === true)}
        />
        <Label htmlFor="isActive" className="cursor-pointer">
          Vorlage ist aktiv
        </Label>
      </div>

      {/* Contract Text Editor */}
      <div className="space-y-2">
        <Label>Vertragstext</Label>
        <RichTextEditor
          value={contractText}
          onChange={setContractText}
          className="min-h-[300px]"
        />
        <p className="text-xs text-muted-foreground">
          Verwenden Sie Platzhalter im Format {"{{ variableName }}"}. Diese werden automatisch erkannt und unten angezeigt.
        </p>
      </div>

      {/* Detected Variables */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Erkannte Variablen</h2>
          <Button variant="outline" size="sm" onClick={addManualVariable}>
            <Plus className="h-4 w-4 mr-2" />
            Variable hinzufügen
          </Button>
        </div>

        {variables.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Keine Variablen erkannt. Fügen Sie {"{{ variableName }}"} in den Vertragstext ein.
          </p>
        ) : (
          <div className="space-y-4">
            {variables.map((variable) => (
              <div key={variable.id} className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  Variable {`{{${variable.name}}}`}
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={variable.defaultValue}
                    onChange={(e) => updateVariableValue(variable.id, e.target.value)}
                    placeholder={`Standardwert für ${variable.name}`}
                    className="flex-1"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeVariable(variable.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Diese Werte werden als Standardwerte für die Variablen verwendet. Sie können beim Zuweisen des Vertrags überschrieben werden.
        </p>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={handleCancel}>
          Abbrechen
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {saveAsNewVersion ? "Neue Version speichern" : "Änderungen speichern"}
        </Button>
      </div>
    </div>
  );
};

export default VertragsvorlageBearbeiten;
