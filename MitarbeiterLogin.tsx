import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, LogIn, ArrowLeft, Star, Shield, Zap } from "lucide-react";
import { useAppSettings } from "@/hooks/use-app-settings";

const MitarbeiterLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings } = useAppSettings();
  
  const logoUrl = settings.logo_url as string | undefined;
  const logoLetter = settings.website_name?.charAt(0)?.toUpperCase() || "C";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await signIn(email, password);

      if (error) {
        toast({
          variant: "destructive",
          title: "Anmeldung fehlgeschlagen",
          description: "E-Mail oder Passwort ist falsch.",
        });
        setIsLoading(false);
        return;
      }

      toast({
        title: "Erfolgreich angemeldet",
        description: "Willkommen zurück!",
      });
      
      navigate("/mitarbeiter");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Anmeldung fehlgeschlagen",
        description: "Ein Fehler ist aufgetreten.",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center overflow-hidden relative py-8" style={{ background: 'var(--gradient-hero)' }}>
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 md:w-96 h-64 md:h-96 bg-white/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-72 md:w-[500px] h-72 md:h-[500px] bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 md:w-[800px] h-96 md:h-[800px] bg-blue-400/5 rounded-full blur-3xl" />
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      {/* Mobile Floating Elements - Visible on small screens */}
      <div className="lg:hidden absolute inset-0 pointer-events-none">
        {/* Top Left */}
        <div className="absolute top-8 left-4 animate-float">
          <div className="w-10 h-10 bg-white rounded-xl shadow-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
        </div>
        
        {/* Top Right */}
        <div className="absolute top-12 right-4 animate-float" style={{ animationDelay: '0.5s' }}>
          <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl shadow-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">€</span>
          </div>
        </div>
        
        {/* Middle Left */}
        <div className="absolute top-1/3 left-2 animate-float" style={{ animationDelay: '1s' }}>
          <div className="w-9 h-9 bg-gradient-to-br from-pink-500 to-rose-500 rounded-xl shadow-lg flex items-center justify-center">
            <Star className="w-4 h-4 text-white fill-white" />
          </div>
        </div>
        
        {/* Middle Right */}
        <div className="absolute top-1/3 right-2 animate-float" style={{ animationDelay: '1.5s' }}>
          <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl shadow-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
        </div>
        
        {/* Bottom Left */}
        <div className="absolute bottom-24 left-4 animate-float" style={{ animationDelay: '2s' }}>
          <div className="w-10 h-10 bg-white rounded-xl shadow-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        
        {/* Bottom Right */}
        <div className="absolute bottom-28 right-4 animate-float" style={{ animationDelay: '2.5s' }}>
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-green-500 rounded-xl shadow-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>

      {/* Desktop Floating Animated Elements - Left Side */}
      <div className="hidden lg:block absolute left-8 xl:left-16 top-1/2 -translate-y-1/2">
        <div className="relative w-64 h-96">
          {/* Orbiting Elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center animate-float">
              <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          
          <div className="absolute top-1/3 left-0">
            <div className="w-14 h-14 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '0.5s' }}>
              <span className="text-white text-xl font-bold">€</span>
            </div>
          </div>
          
          <div className="absolute top-1/2 right-0">
            <div className="w-14 h-14 bg-gradient-to-br from-pink-500 to-rose-500 rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '1s' }}>
              <Star className="w-6 h-6 text-white fill-white" />
            </div>
          </div>
          
          <div className="absolute bottom-1/4 left-1/4">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '1.5s' }}>
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          
          {/* Connecting Lines */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 256 384">
            <circle cx="128" cy="192" r="100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="8 8" className="animate-spin" style={{ animationDuration: '30s' }} />
            <circle cx="128" cy="192" r="140" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="4 12" className="animate-spin" style={{ animationDuration: '40s', animationDirection: 'reverse' }} />
          </svg>
        </div>
      </div>

      {/* Desktop Floating Animated Elements - Right Side */}
      <div className="hidden lg:block absolute right-8 xl:right-16 top-1/2 -translate-y-1/2">
        <div className="relative w-64 h-96">
          <div className="absolute top-8 right-0">
            <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '0.3s' }}>
              <Zap className="w-6 h-6 text-white" />
            </div>
          </div>
          
          <div className="absolute top-1/3 left-0">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '0.8s' }}>
              <svg className="w-8 h-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          
          <div className="absolute top-1/2 right-4">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-green-500 rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '1.3s' }}>
              <Shield className="w-6 h-6 text-white" />
            </div>
          </div>
          
          <div className="absolute bottom-1/4 left-1/3">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center animate-float" style={{ animationDelay: '1.8s' }}>
              <svg className="w-8 h-8 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          
          {/* Connecting Lines */}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 256 384">
            <circle cx="128" cy="192" r="90" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="6 10" className="animate-spin" style={{ animationDuration: '35s', animationDirection: 'reverse' }} />
            <circle cx="128" cy="192" r="130" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" strokeDasharray="3 9" className="animate-spin" style={{ animationDuration: '45s' }} />
          </svg>
        </div>
      </div>

      {/* Floating Cards - Mobile & Desktop */}
      <div className="absolute top-4 md:top-20 right-4 md:left-1/4 md:right-auto animate-float z-10" style={{ animationDelay: '0.5s' }}>
        <div className="bg-white/10 backdrop-blur-md rounded-xl md:rounded-2xl p-2 md:p-3 border border-white/20 shadow-xl">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 md:w-8 md:h-8 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-xs md:text-sm font-bold">€</span>
            </div>
            <div>
              <div className="text-[8px] md:text-[10px] text-white/70">Verdienst</div>
              <div className="font-semibold text-white text-xs md:text-sm">+35,00€</div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 md:bottom-24 left-4 md:right-1/4 md:left-auto animate-float z-10" style={{ animationDelay: '1.2s' }}>
        <div className="bg-white/10 backdrop-blur-md rounded-xl md:rounded-2xl p-2 md:p-3 border border-white/20 shadow-xl">
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-3 h-3 md:w-4 md:h-4 fill-amber-400 text-amber-400" />
            ))}
          </div>
          <div className="text-[8px] md:text-[10px] text-white/70 mt-1">Top bewertet</div>
        </div>
      </div>

      {/* Login Card */}
      <Card className="w-full max-w-md relative z-10 mx-4 bg-white/95 backdrop-blur-xl shadow-2xl border-0">
        <CardHeader className="space-y-1 text-center">
          <Link to="/" className="flex justify-center mb-4 cursor-pointer">
            {logoUrl ? (
              <img 
                src={logoUrl} 
                alt={settings.website_name || "Logo"} 
                className="h-16 w-auto object-contain"
              />
            ) : (
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-3xl">{logoLetter}</span>
              </div>
            )}
          </Link>
          <CardTitle className="text-2xl font-bold">Mitarbeiter Login</CardTitle>
          <CardDescription>
            Melden Sie sich an, um auf Ihren Arbeitsbereich zuzugreifen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-Mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="ihre.email@beispiel.de"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="bg-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Passwort</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="pr-10 bg-white"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent pointer-events-auto"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  Anmelden
                </>
              )}
            </Button>
          </form>
          <div className="mt-6 space-y-3 text-center">
            <p className="text-sm text-muted-foreground">
              Noch kein Konto?{" "}
              <Link 
                to="/mitarbeiter/registrieren" 
                className="text-primary hover:underline font-medium"
              >
                Jetzt registrieren
              </Link>
            </p>
            <Link 
              to="/" 
              className="text-sm text-muted-foreground hover:text-primary inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3 w-3" />
              Zurück zur Startseite
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MitarbeiterLogin;