import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Mail, Phone, MapPin, Clock, Send, MessageCircle, ImagePlus, X } from "lucide-react";
import MitarbeiterLayout from "@/components/mitarbeiter/MitarbeiterLayout";
import { toast } from "sonner";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  kyc_status: string;
}

const subjectOptions = [
  { value: "auszahlung", label: "Auszahlung", requiresKYC: true },
  { value: "auftraege", label: "Aufträge", requiresKYC: true },
  { value: "kyc", label: "KYC-Verifizierung", requiresKYC: false },
  { value: "dokumentenupload", label: "Dokumentenupload", requiresKYC: true },
  { value: "fehlermeldung", label: "Fehlermeldung", requiresKYC: true },
  { value: "hilfe", label: "Hilfe & Sonstiges", requiresKYC: true },
];

const MitarbeiterSupport = () => {
  const { user } = useAuth();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Fetch employee data
  useEffect(() => {
    const fetchEmployee = async () => {
      if (!user) return;

      const { data } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email, kyc_status")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        setEmployee(data);
        setFormData((prev) => ({
          ...prev,
          name: `${data.first_name} ${data.last_name}`,
          email: data.email,
        }));
      }
    };

    fetchEmployee();
  }, [user]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Bitte wählen Sie eine Bilddatei aus.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Die Datei ist zu groß. Maximum: 5MB");
      return;
    }

    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      let imageUrl: string | null = null;

      // Upload image if selected
      if (selectedImage && employee) {
        setUploadingImage(true);
        const fileExt = selectedImage.name.split(".").pop();
        const fileName = `support_${employee.id}_${Date.now()}.${fileExt}`;
        const filePath = `support-images/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("kyc-documents")
          .upload(filePath, selectedImage);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("kyc-documents")
          .getPublicUrl(filePath);

        imageUrl = urlData.publicUrl;
        setUploadingImage(false);
      }

      const messageWithImage = imageUrl 
        ? `${formData.message}\n\n[Anhang: ${imageUrl}]` 
        : formData.message;

      const { error } = await supabase.from("contact_messages").insert([
        {
          name: formData.name,
          email: formData.email,
          subject: `[Mitarbeiter] ${subjectOptions.find(o => o.value === formData.subject)?.label || formData.subject}`,
          message: messageWithImage,
          status: "unread",
        },
      ]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Ihre Nachricht wurde erfolgreich gesendet!");
      setFormData((prev) => ({
        ...prev,
        subject: "",
        message: "",
      }));
      setSelectedImage(null);
      setImagePreview(null);
    },
    onError: () => {
      setUploadingImage(false);
      toast.error("Fehler beim Senden der Nachricht. Bitte versuchen Sie es erneut.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.subject) {
      toast.error("Bitte wählen Sie einen Betreff aus.");
      return;
    }

    if (!formData.message.trim()) {
      toast.error("Bitte geben Sie eine Nachricht ein.");
      return;
    }

    submitMutation.mutate();
  };

  return (
    <MitarbeiterLayout
      title="Support"
      subtitle="Haben Sie Fragen oder benötigen Sie Hilfe? Kontaktieren Sie uns!"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contact Info Section */}
        <div className="space-y-4">
          <Card className="bg-muted/30">
            <CardContent className="p-6">
              <h3 className="font-semibold text-foreground mb-4">So erreichst du uns</h3>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center shrink-0">
                    <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">E-Mail</p>
                    <a 
                      href="mailto:info@codexa-it.de" 
                      className="text-sm text-muted-foreground hover:text-primary"
                    >
                      info@codexa-it.de
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center shrink-0">
                    <Phone className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Telefon</p>
                    <a 
                      href="tel:+4915739523730" 
                      className="text-sm text-muted-foreground hover:text-primary"
                    >
                      +49 157 39523730
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Adresse</p>
                    <p className="text-sm text-muted-foreground">
                      Markgrafenstr.2<br />
                      04109 Leipzig
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center shrink-0">
                    <MessageCircle className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Live-Chat</p>
                    <p className="text-sm text-muted-foreground">
                      Direkt schreiben
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-muted/30">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Schnelle Antwort</p>
                  <p className="text-sm text-muted-foreground">
                    Wir antworten in der Regel innerhalb von 24 Stunden auf deine Anfrage.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contact Form Section */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Name"
                      disabled
                      className="bg-muted/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-Mail</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="E-Mail Adresse"
                      disabled
                      className="bg-muted/50"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Betreff</Label>
                  <Select
                    value={formData.subject}
                    onValueChange={(value) => setFormData({ ...formData, subject: value })}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Worum geht es?" />
                    </SelectTrigger>
                    <SelectContent className="bg-background z-50">
                      {subjectOptions
                        .filter((option) => 
                          employee?.kyc_status === "approved" || !option.requiresKYC
                        )
                        .map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {employee?.kyc_status !== "approved" && (
                    <p className="text-xs text-amber-600">
                      Weitere Betreff-Optionen werden nach Abschluss der KYC-Verifizierung freigeschaltet.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Nachricht</Label>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Deine Nachricht an uns..."
                    rows={6}
                    className="resize-none"
                  />
                </div>

                {/* Image Upload Section */}
                <div className="space-y-2">
                  <Label>Bild anhängen (optional)</Label>
                  {imagePreview ? (
                    <div className="relative inline-block">
                      <img
                        src={imagePreview}
                        alt="Vorschau"
                        className="max-h-32 rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6"
                        onClick={removeImage}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground hover:text-primary transition-colors">
                      <div className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg hover:border-primary">
                        <ImagePlus className="h-5 w-5" />
                        <span>Bild auswählen</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageSelect}
                      />
                    </label>
                  )}
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG, WEBP (max. 5MB)
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                  disabled={submitMutation.isPending || uploadingImage}
                >
                  {submitMutation.isPending || uploadingImage ? (
                    "Wird gesendet..."
                  ) : (
                    <>
                      Nachricht senden
                      <Send className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </MitarbeiterLayout>
  );
};

export default MitarbeiterSupport;
