import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const TokenLogin = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const validateAndLogin = async () => {
      const token = searchParams.get("token");

      if (!token) {
        setStatus("error");
        setErrorMessage("Kein Token angegeben");
        return;
      }

      try {
        // Call the validate-admin-token edge function
        const { data, error } = await supabase.functions.invoke("validate-admin-token", {
          body: { token }
        });

        console.log("Token validation response:", data, error);

        if (error || !data?.valid) {
          setStatus("error");
          setErrorMessage(data?.error || error?.message || "Token ungültig");
          return;
        }

        // Use the session tokens returned from the server
        if (data.access_token && data.refresh_token) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token
          });

          if (sessionError) {
            console.error("Session error:", sessionError);
            setStatus("error");
            setErrorMessage("Login fehlgeschlagen: " + sessionError.message);
            return;
          }

          setStatus("success");
          // Redirect to admin panel after short delay
          setTimeout(() => {
            navigate("/admin", { replace: true });
          }, 1500);
        } else {
          setStatus("error");
          setErrorMessage("Ungültige Server-Antwort");
        }
      } catch (err) {
        console.error("Token validation error:", err);
        setStatus("error");
        setErrorMessage("Ein Fehler ist aufgetreten");
      }
    };

    validateAndLogin();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            {status === "loading" && (
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-white animate-spin" />
              </div>
            )}
            {status === "success" && (
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-primary-foreground" />
              </div>
            )}
            {status === "error" && (
              <div className="w-16 h-16 bg-gradient-to-br from-destructive to-destructive/80 rounded-2xl flex items-center justify-center">
                <XCircle className="h-8 w-8 text-destructive-foreground" />
              </div>
            )}
          </div>
          <CardTitle className="text-2xl font-bold">
            {status === "loading" && "Token wird überprüft..."}
            {status === "success" && "Login erfolgreich!"}
            {status === "error" && "Login fehlgeschlagen"}
          </CardTitle>
          <CardDescription>
            {status === "loading" && "Bitte warten Sie einen Moment."}
            {status === "success" && "Sie werden zum Admin-Panel weitergeleitet."}
            {status === "error" && errorMessage}
          </CardDescription>
        </CardHeader>
        {status === "error" && (
          <CardContent className="text-center">
            <Button 
              variant="outline" 
              onClick={() => navigate("/admin/login")}
              className="mt-4"
            >
              Zum normalen Login
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default TokenLogin;
