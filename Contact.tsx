import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import HeaderNew from "@/components/layout/HeaderNew";
import FooterNew from "@/components/layout/FooterNew";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  Mail, 
  Calendar,
  Send, 
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Star,
  Euro,
  Clock,
  Smartphone,
  MapPin,
  Phone,
  Home,
  Flag
} from "lucide-react";

const applicationSchema = z.object({
  // Step 1 - Persönliche Daten
  email: z.string().email("Bitte gib eine gültige E-Mail-Adresse ein"),
  firstName: z.string().min(2, "Vorname muss mindestens 2 Zeichen haben"),
  lastName: z.string().min(2, "Nachname muss mindestens 2 Zeichen haben"),
  phone: z.string().min(6, "Bitte gib eine gültige Telefonnummer ein"),
  birthDate: z.string().min(1, "Bitte gib dein Geburtsdatum ein"),
  gender: z.string().min(1, "Bitte wähle dein Geschlecht"),
  // Step 2 - Adresse
  street: z.string().min(3, "Bitte gib deine Straße und Hausnummer ein"),
  postalCode: z.string().min(4, "Bitte gib deine Postleitzahl ein"),
  city: z.string().min(2, "Bitte gib deine Stadt ein"),
  country: z.string().min(1, "Bitte wähle dein Land"),
  nationality: z.string().min(1, "Bitte wähle deine Nationalität"),
  // Step 3
  hasSmartphone: z.boolean(),
  hasComputer: z.boolean(),
  motivation: z.string().optional(),
  agreeTerms: z.boolean().refine((val) => val === true, {
    message: "Du musst die Datenschutzbestimmungen akzeptieren",
  }),
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

const Contact = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  const { toast } = useToast();
  
  const form = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      phone: "",
      birthDate: "",
      gender: "",
      street: "",
      postalCode: "",
      city: "",
      country: "",
      nationality: "",
      hasSmartphone: false,
      hasComputer: false,
      motivation: "",
      agreeTerms: false,
    },
  });

  const validateStep = async (step: number) => {
    let fieldsToValidate: (keyof ApplicationFormData)[] = [];
    
    switch (step) {
      case 1:
        fieldsToValidate = ["email", "firstName", "lastName", "phone", "birthDate", "gender"];
        break;
      case 2:
        fieldsToValidate = ["street", "postalCode", "city", "country", "nationality"];
        break;
      case 3:
        fieldsToValidate = ["agreeTerms"];
        break;
    }

    const result = await form.trigger(fieldsToValidate);
    return result;
  };

  const nextStep = async () => {
    const isValid = await validateStep(currentStep);
    if (isValid && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (data: ApplicationFormData) => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("applications").insert({
        email: data.email,
        first_name: data.firstName,
        last_name: data.lastName,
        phone: data.phone,
        birth_date: data.birthDate,
        gender: data.gender,
        street: data.street,
        postal_code: data.postalCode,
        city: data.city,
        country: data.country,
        nationality: data.nationality,
        has_smartphone: data.hasSmartphone,
        has_computer: data.hasComputer,
        motivation: data.motivation || null,
      });

      if (error) {
        console.error("Fehler beim Speichern:", error);
        toast({
          title: "Fehler",
          description: "Die Bewerbung konnte nicht gespeichert werden. Bitte versuche es erneut.",
          variant: "destructive",
        });
        return;
      }

      setIsSubmitted(true);
      toast({
        title: "Bewerbung erfolgreich!",
        description: "Wir melden uns in Kürze bei dir.",
      });
    } catch (err) {
      console.error("Unerwarteter Fehler:", err);
      toast({
        title: "Fehler",
        description: "Ein unerwarteter Fehler ist aufgetreten.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background">
        <HeaderNew />
        <main className="pt-16">
          <section className="section-padding min-h-[70vh] flex items-center justify-center animate-fade-in" style={{ animationFillMode: "both" }}>
            <div className="text-center max-w-md mx-auto">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-6 animate-scale-in" style={{ animationDelay: "200ms", animationFillMode: "both" }}>
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
              <h1 className="text-3xl font-bold text-foreground mb-4">
                Willkommen bei Codexa! 🎉
              </h1>
              <p className="text-muted-foreground mb-8">
                Deine Bewerbung wurde erfolgreich eingereicht. Wir prüfen deine Angaben 
                und senden dir in Kürze eine E-Mail mit den nächsten Schritten.
              </p>
              <Button onClick={() => window.location.href = "/"} className="group">
                Zurück zur Startseite
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </div>
          </section>
        </main>
        <FooterNew />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <HeaderNew />
      <main className="pt-16">
        {/* Hero Section */}
        <section className="bg-background py-12 md:py-16 animate-fade-in" style={{ animationDelay: "0ms", animationFillMode: "both" }}>
          <div className="container-narrow px-4 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium mb-6">
              <span>✨</span>
              <span>Nur noch 3 einfache Schritte</span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              Starten Sie Ihre <span className="text-primary">Remote-<br />Karriere</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Schnelle Bewerbung • Keine Vorkenntnisse nötig • Start in 24h<br />
              möglich
            </p>
          </div>
        </section>

        {/* Form Section */}
        <section className="section-padding animate-fade-in" style={{ animationDelay: "150ms", animationFillMode: "both" }}>
          <div className="container-narrow px-4">
            <div className="max-w-2xl mx-auto">
              <div className="bg-card rounded-2xl p-6 md:p-10 shadow-lg border border-border">
                {/* Step Indicator */}
                <div className="mb-8">
                  <div className="grid grid-cols-3 gap-2 md:gap-4">
                    {/* Step 1 */}
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-2 transition-colors ${
                          currentStep === 1
                            ? "bg-primary text-primary-foreground"
                            : currentStep > 1
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <User className="w-5 h-5 md:w-6 md:h-6" />
                      </div>
                      <p className={`text-xs md:text-sm font-medium ${currentStep >= 1 ? "text-foreground" : "text-muted-foreground"}`}>
                        Persönliche Daten
                      </p>
                      <p className="text-[10px] md:text-xs text-muted-foreground hidden md:block">
                        Grundlegende Informationen über Sie
                      </p>
                    </div>

                    {/* Step 2 */}
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-2 transition-colors ${
                          currentStep === 2
                            ? "bg-primary text-primary-foreground"
                            : currentStep > 2
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <MapPin className="w-5 h-5 md:w-6 md:h-6" />
                      </div>
                      <p className={`text-xs md:text-sm font-medium ${currentStep >= 2 ? "text-foreground" : "text-muted-foreground"}`}>
                        Kontakt & Adresse
                      </p>
                      <p className="text-[10px] md:text-xs text-muted-foreground hidden md:block">
                        Ihre Kontaktdaten und Anschrift
                      </p>
                    </div>

                    {/* Step 3 */}
                    <div className="flex flex-col items-center text-center">
                      <div
                        className={`w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center mb-2 transition-colors ${
                          currentStep === 3
                            ? "bg-primary text-primary-foreground"
                            : currentStep > 3
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Send className="w-5 h-5 md:w-6 md:h-6" />
                      </div>
                      <p className={`text-xs md:text-sm font-medium ${currentStep >= 3 ? "text-foreground" : "text-muted-foreground"}`}>
                        Ihre Bewerbung
                      </p>
                      <p className="text-[10px] md:text-xs text-muted-foreground hidden md:block">
                        Motivation und Erfahrungen
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center mb-8">
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                    {currentStep === 1 && "Persönliche Daten"}
                    {currentStep === 2 && "Kontakt & Adresse"}
                    {currentStep === 3 && "Ihre Bewerbung"}
                  </h2>
                  <p className="text-muted-foreground">
                    {currentStep === 1 && "Gib deine Kontaktdaten ein"}
                    {currentStep === 2 && "Deine Adresse und Wohnort"}
                    {currentStep === 3 && "Motivation und Geräte"}
                  </p>
                </div>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Step 1: Personal Data */}
                    {currentStep === 1 && (
                      <div className="space-y-6">
                        {/* Name Row */}
                        <div className="grid md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="firstName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Vorname *</FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                      placeholder="Max" 
                                      className="pl-10" 
                                      {...field} 
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="lastName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nachname *</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="Mustermann" 
                                    {...field} 
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Email */}
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>E-Mail-Adresse *</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input 
                                    type="email"
                                    placeholder="max.mustermann@beispiel.de" 
                                    className="pl-10" 
                                    {...field} 
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Phone */}
                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Telefonnummer *</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input 
                                    type="tel"
                                    placeholder="+49 123 456789" 
                                    className="pl-10" 
                                    {...field} 
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Birth Date & Gender Row */}
                        <div className="grid md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="birthDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Geburtsdatum *</FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                      type="date"
                                      className="pl-10" 
                                      {...field} 
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="gender"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Geschlecht *</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Bitte wählen" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="male">Männlich</SelectItem>
                                    <SelectItem value="female">Weiblich</SelectItem>
                                    <SelectItem value="diverse">Divers</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 2: Address Info */}
                    {currentStep === 2 && (
                      <div className="space-y-6">
                        {/* Street */}
                        <FormField
                          control={form.control}
                          name="street"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Straße und Hausnummer *</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                  <Input 
                                    placeholder="Musterstraße 123" 
                                    className="pl-10" 
                                    {...field} 
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Postal Code & City Row */}
                        <div className="grid md:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="postalCode"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Postleitzahl *</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="12345" 
                                    {...field} 
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="city"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Stadt *</FormLabel>
                                <FormControl>
                                  <Input 
                                    placeholder="Berlin" 
                                    {...field} 
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {/* Country & Nationality Row */}
                        <div className="grid md:grid-cols-2 gap-4">

                          <FormField
                            control={form.control}
                            name="country"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Land *</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <div className="flex items-center gap-2">
                                        <MapPin className="h-4 w-4 text-muted-foreground" />
                                        <SelectValue placeholder="Bitte wählen" />
                                      </div>
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="de">🇩🇪 Deutschland</SelectItem>
                                    <SelectItem value="at">🇦🇹 Österreich</SelectItem>
                                    <SelectItem value="ch">🇨🇭 Schweiz</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="nationality"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nationalität *</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <div className="flex items-center gap-2">
                                        <Flag className="h-4 w-4 text-muted-foreground" />
                                        <SelectValue placeholder="Bitte wählen" />
                                      </div>
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="de">🇩🇪 Deutsch</SelectItem>
                                    <SelectItem value="at">🇦🇹 Österreichisch</SelectItem>
                                    <SelectItem value="ch">🇨🇭 Schweizerisch</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step 3: Devices & Terms */}
                    {currentStep === 3 && (
                      <div className="space-y-6">
                        {/* Device Checkboxes */}
                        <div className="space-y-4">
                          <FormLabel className="text-base">Welche Geräte besitzt du?</FormLabel>
                          <div className="grid md:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="hasSmartphone"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border border-border p-4">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal cursor-pointer">
                                    Smartphone (iOS oder Android)
                                  </FormLabel>
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={form.control}
                              name="hasComputer"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border border-border p-4">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value}
                                      onCheckedChange={field.onChange}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal cursor-pointer">
                                    Computer/Laptop
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>

                        {/* Motivation */}
                        <FormField
                          control={form.control}
                          name="motivation"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Warum möchtest du Tester werden? (optional)</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Erzähle uns kurz von dir..."
                                  className="min-h-[100px] resize-none"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Terms */}
                        <FormField
                          control={form.control}
                          name="agreeTerms"
                          render={({ field }) => (
                            <FormItem className="flex items-start space-x-3 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel className="font-normal text-sm text-muted-foreground cursor-pointer">
                                  Ich stimme den{" "}
                                  <a href="#" className="text-primary underline hover:no-underline">
                                    Datenschutzbestimmungen
                                  </a>
                                  {" "}und{" "}
                                  <a href="#" className="text-primary underline hover:no-underline">
                                    AGB
                                  </a>
                                  {" "}zu. *
                                </FormLabel>
                                <FormMessage />
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex gap-4 pt-4">
                      {currentStep > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={prevStep}
                          className="flex-1"
                        >
                          <ArrowLeft className="mr-2 h-4 w-4" />
                          Zurück
                        </Button>
                      )}
                      
                      {currentStep < totalSteps ? (
                        <Button
                          type="button"
                          onClick={nextStep}
                          className="flex-1 font-semibold bg-yellow-500 hover:bg-yellow-400 text-gray-900 group"
                        >
                          Weiter
                          <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Button>
                      ) : (
                        <Button 
                          type="submit" 
                          size="lg" 
                          className="flex-1 font-semibold bg-yellow-500 hover:bg-yellow-400 text-gray-900 group"
                        >
                          Kostenlos registrieren
                          <Send className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Button>
                      )}
                    </div>

                    <p className="text-xs text-center text-muted-foreground">
                      Die Registrierung ist 100% kostenlos und unverbindlich.
                    </p>
                  </form>
                </Form>
              </div>
            </div>
          </div>
        </section>
      </main>
      <FooterNew />
    </div>
  );
};

export default Contact;
