import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.2.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  type: "welcome" | "kyc_approved" | "kyc_rejected" | "payout_completed" | "new_task" | "application_approved";
  to: string;
  employeeName: string;
  taskTitle?: string;
  payoutAmount?: number;
  rejectionReason?: string;
}

// Map email types to database keys
const templateKeyMap: Record<string, string> = {
  welcome: "welcome",
  kyc_approved: "kyc_approved",
  kyc_rejected: "kyc_rejected",
  payout_completed: "payout_completed",
  new_task: "new_task",
  application_approved: "application_approved",
};

// Default templates as fallback
const getDefaultEmailContent = (request: EmailRequest): { subject: string; html: string } => {
  const { type, employeeName, taskTitle, payoutAmount, rejectionReason } = request;
  
  const baseStyle = `
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
      .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
      .button { display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
      .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
      .success { color: #10b981; }
      .error { color: #ef4444; }
    </style>
  `;

  switch (type) {
    case "welcome":
      return {
        subject: "Willkommen im Team! 🎉",
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header">
              <h1>Willkommen, ${employeeName}!</h1>
            </div>
            <div class="content">
              <p>Wir freuen uns, dich in unserem Team begrüßen zu dürfen!</p>
              <p>Dein Account wurde erfolgreich erstellt. Um loszulegen, musst du zunächst deine Identität verifizieren.</p>
              <h3>Nächste Schritte:</h3>
              <ol>
                <li>Logge dich in dein Konto ein</li>
                <li>Gehe zur Verifizierungsseite</li>
                <li>Lade deine Dokumente hoch</li>
                <li>Warte auf die Freigabe</li>
              </ol>
              <p>Nach erfolgreicher Verifizierung kannst du sofort mit deinem ersten Auftrag beginnen!</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    case "kyc_approved":
      return {
        subject: "Verifizierung erfolgreich ✓",
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header">
              <h1>Glückwunsch, ${employeeName}!</h1>
            </div>
            <div class="content">
              <p class="success" style="font-size: 18px; font-weight: bold;">✓ Deine Verifizierung wurde genehmigt!</p>
              <p>Du hast jetzt vollen Zugang zu allen Funktionen:</p>
              <ul>
                <li>✓ Aufträge annehmen und bearbeiten</li>
                <li>✓ Geld verdienen</li>
                <li>✓ Am Glücksrad drehen</li>
                <li>✓ Auszahlungen beantragen</li>
              </ul>
              <p>Starte jetzt und sieh dir die verfügbaren Aufträge an!</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    case "kyc_rejected":
      return {
        subject: "Verifizierung - Aktion erforderlich",
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
              <h1>Hallo ${employeeName}</h1>
            </div>
            <div class="content">
              <p class="error" style="font-size: 18px; font-weight: bold;">Deine Verifizierung konnte nicht abgeschlossen werden.</p>
              ${rejectionReason ? `<p><strong>Grund:</strong> ${rejectionReason}</p>` : ''}
              <p>Bitte überprüfe deine Dokumente und reiche sie erneut ein:</p>
              <ul>
                <li>Stelle sicher, dass alle Dokumente gut lesbar sind</li>
                <li>Achte auf gute Beleuchtung</li>
                <li>Alle Ecken des Dokuments müssen sichtbar sein</li>
              </ul>
              <p>Logge dich ein und starte den Verifizierungsprozess erneut.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    case "payout_completed":
      return {
        subject: "Auszahlung erfolgreich durchgeführt 💰",
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header">
              <h1>Auszahlung bestätigt!</h1>
            </div>
            <div class="content">
              <p>Hallo ${employeeName},</p>
              <p class="success" style="font-size: 24px; font-weight: bold; text-align: center;">
                ${payoutAmount?.toFixed(2)} € wurden ausgezahlt
              </p>
              <p>Der Betrag wurde auf dein hinterlegtes Bankkonto überwiesen. Die Gutschrift kann je nach Bank 1-3 Werktage dauern.</p>
              <p>Vielen Dank für deine Arbeit!</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    case "new_task":
      return {
        subject: `Neuer Auftrag verfügbar: ${taskTitle || 'Jetzt ansehen!'}`,
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header">
              <h1>Neuer Auftrag!</h1>
            </div>
            <div class="content">
              <p>Hallo ${employeeName},</p>
              <p>Ein neuer Auftrag wurde dir zugewiesen:</p>
              <p style="font-size: 20px; font-weight: bold; background: #e5e7eb; padding: 15px; border-radius: 5px;">
                ${taskTitle || 'Neuer Auftrag'}
              </p>
              <p>Logge dich ein, um die Details zu sehen und den Auftrag zu starten.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    case "application_approved":
      return {
        subject: "Herzlichen Glückwunsch - Deine Bewerbung wurde angenommen! 🎉",
        html: `
          ${baseStyle}
          <div class="container">
            <div class="header">
              <h1>Willkommen im Team, ${employeeName}!</h1>
            </div>
            <div class="content">
              <p class="success" style="font-size: 18px; font-weight: bold;">✓ Deine Bewerbung wurde angenommen!</p>
              <p>Wir freuen uns, dich in unserem Team begrüßen zu dürfen. In Kürze erhältst du weitere Informationen zu deinem Mitarbeiterzugang.</p>
              <h3>Was passiert als nächstes?</h3>
              <ol>
                <li>Du erhältst deine Zugangsdaten per E-Mail</li>
                <li>Logge dich in das Mitarbeiterportal ein</li>
                <li>Vervollständige deine Verifizierung (KYC)</li>
                <li>Starte mit deinem ersten Auftrag!</li>
              </ol>
              <p>Bei Fragen stehen wir dir jederzeit zur Verfügung.</p>
            </div>
            <div class="footer">
              <p>Diese E-Mail wurde automatisch versendet.</p>
            </div>
          </div>
        `,
      };

    default:
      throw new Error(`Unknown email type: ${type}`);
  }
};

// Replace template variables with actual values
const replaceTemplateVariables = (
  html: string, 
  request: EmailRequest
): string => {
  const { employeeName, taskTitle, payoutAmount, rejectionReason } = request;
  
  return html
    .replace(/\{\{employeeName\}\}/g, employeeName || '')
    .replace(/\{\{employee_name\}\}/g, employeeName || '')
    .replace(/\{\{name\}\}/g, employeeName || '')
    .replace(/\{\{taskTitle\}\}/g, taskTitle || '')
    .replace(/\{\{task_title\}\}/g, taskTitle || '')
    .replace(/\{\{payoutAmount\}\}/g, payoutAmount?.toFixed(2) || '0.00')
    .replace(/\{\{payout_amount\}\}/g, payoutAmount?.toFixed(2) || '0.00')
    .replace(/\{\{rejectionReason\}\}/g, rejectionReason || '')
    .replace(/\{\{rejection_reason\}\}/g, rejectionReason || '');
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const emailRequest: EmailRequest = await req.json();

    // Validate required fields
    if (!emailRequest.type || !emailRequest.to || !emailRequest.employeeName) {
      throw new Error("Missing required fields: type, to, employeeName");
    }

    // Create Supabase client to fetch custom templates
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch custom templates from database
    const templateKey = templateKeyMap[emailRequest.type];
    const htmlKey = `email_template_${templateKey}_html`;
    const subjectKey = `email_template_${templateKey}_subject`;

    console.log(`Fetching templates: ${htmlKey}, ${subjectKey}`);

    const { data: settingsData, error: settingsError } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", [htmlKey, subjectKey]);

    if (settingsError) {
      console.error("Error fetching email templates:", settingsError);
    }

    console.log("Settings data:", JSON.stringify(settingsData));

    // Parse the fetched templates
    let customHtml: string | null = null;
    let customSubject: string | null = null;

    if (settingsData && settingsData.length > 0) {
      for (const setting of settingsData) {
        if (setting.key === htmlKey && setting.value) {
          // Value is stored as JSONB, so it might be a string or already parsed
          customHtml = typeof setting.value === 'string' ? setting.value : String(setting.value);
          console.log(`Found custom HTML template for ${templateKey}, length: ${customHtml.length}`);
        }
        if (setting.key === subjectKey && setting.value) {
          customSubject = typeof setting.value === 'string' ? setting.value : String(setting.value);
          console.log(`Found custom subject for ${templateKey}: ${customSubject}`);
        }
      }
    }

    // Use custom templates or fall back to defaults
    let subject: string;
    let html: string;

    if (customHtml && customHtml.trim().length > 0) {
      // Use custom template
      html = replaceTemplateVariables(customHtml, emailRequest);
      subject = customSubject && customSubject.trim().length > 0 
        ? replaceTemplateVariables(customSubject, emailRequest)
        : getDefaultEmailContent(emailRequest).subject;
      console.log("Using CUSTOM template from database");
    } else {
      // Use default template
      const defaultContent = getDefaultEmailContent(emailRequest);
      subject = defaultContent.subject;
      html = defaultContent.html;
      console.log("Using DEFAULT template (no custom template found)");
    }

    // Send the email
    const emailResponse = await resend.emails.send({
      from: "Codexa IT <kontakt@codexa-it.de>",
      to: [emailRequest.to],
      subject: subject,
      html: html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-email function:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
