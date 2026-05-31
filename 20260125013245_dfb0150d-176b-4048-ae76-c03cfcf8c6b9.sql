import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@4.2.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmployeeData {
  email: string;
  first_name: string;
  last_name: string;
}

interface InactiveTask {
  id: string;
  title: string;
  employee_id: string;
  current_step: number;
  flow_phase: string;
  updated_at: string;
  employee: EmployeeData[];
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY not configured");
    }

    const resend = new Resend(resendApiKey);
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get app settings for sender email and company name
    const { data: settings } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["company_name", "contact_email", "email_sender_name"]);

    const companyName = settings?.find(s => s.key === "company_name")?.value || "Codexa";
    const senderEmail = settings?.find(s => s.key === "contact_email")?.value || "kontakt@codexa-it.de";
    const senderName = settings?.find(s => s.key === "email_sender_name")?.value || companyName;

    // Find tasks that are assigned/in_progress but inactive for more than 24 hours
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    const { data: inactiveTasks, error: tasksError } = await supabase
      .from("tasks")
      .select(`
        id,
        title,
        employee_id,
        current_step,
        flow_phase,
        updated_at,
        employee:employees!inner(email, first_name, last_name)
      `)
      .in("status", ["assigned", "in_progress"])
      .lt("updated_at", twentyFourHoursAgo.toISOString())
      .not("employee.email", "is", null);

    if (tasksError) {
      throw tasksError;
    }

    console.log(`Found ${inactiveTasks?.length || 0} inactive tasks`);

    const emailsSent: string[] = [];
    const errors: string[] = [];

    // Group tasks by employee to send one email per employee
    const tasksByEmployee = new Map<string, { employee: EmployeeData; tasks: InactiveTask[] }>();
    
    for (const task of (inactiveTasks as unknown as InactiveTask[]) || []) {
      const employeeId = task.employee_id;
      const emp = task.employee[0]; // employee is an array from join
      if (!emp || !emp.email) continue;
      
      if (!tasksByEmployee.has(employeeId)) {
        tasksByEmployee.set(employeeId, {
          employee: emp,
          tasks: []
        });
      }
      tasksByEmployee.get(employeeId)!.tasks.push(task);
    }

    // Send reminder emails
    for (const [employeeId, data] of tasksByEmployee) {
      const { employee, tasks } = data;
      const employeeName = `${employee.first_name} ${employee.last_name}`;
      
      const taskList = tasks.map(t => {
        const phaseText = getPhaseText(t.flow_phase, t.current_step);
        return `<li><strong>${t.title}</strong> - ${phaseText}</li>`;
      }).join("");

      try {
        await resend.emails.send({
          from: `${senderName} <${senderEmail}>`,
          to: [employee.email],
          subject: `Erinnerung: ${tasks.length === 1 ? "Offene Aufgabe" : `${tasks.length} offene Aufgaben`} warten auf dich`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Hallo ${employee.first_name}! 👋</h2>
              
              <p>Wir haben bemerkt, dass du noch ${tasks.length === 1 ? "eine offene Aufgabe hast" : `${tasks.length} offene Aufgaben hast`}, die auf dich ${tasks.length === 1 ? "wartet" : "warten"}:</p>
              
              <ul style="background: #f5f5f5; padding: 20px 20px 20px 40px; border-radius: 8px;">
                ${taskList}
              </ul>
              
              <p>Melde dich jetzt an und schließe deine Aufgaben ab, um dein Guthaben zu erhöhen! 💰</p>
              
              <div style="margin: 30px 0;">
                <a href="https://howimetu9920010.lovable.app/mitarbeiter/auftraege" 
                   style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                  Zu meinen Aufgaben
                </a>
              </div>
              
              <p style="color: #666; font-size: 14px;">
                Viele Grüße,<br>
                Dein ${companyName} Team
              </p>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
              <p style="color: #999; font-size: 12px;">
                Diese E-Mail wurde automatisch gesendet. Bei Fragen wende dich an unseren Support.
              </p>
            </div>
          `,
        });

        emailsSent.push(employee.email);
        console.log(`Reminder sent to ${employee.email} for ${tasks.length} tasks`);
      } catch (emailError: any) {
        errors.push(`Failed to send to ${employee.email}: ${emailError.message}`);
        console.error(`Failed to send reminder to ${employee.email}:`, emailError);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        emailsSent: emailsSent.length,
        emails: emailsSent,
        errors: errors.length > 0 ? errors : undefined
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-task-reminders:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

function getPhaseText(flowPhase: string, currentStep: number): string {
  switch (flowPhase) {
    case "steps":
      return `Arbeitsschritt ${currentStep + 1}`;
    case "rating":
      return "Bewertung ausstehend";
    case "video_consent":
      return "Video-Chat Einwilligung";
    case "waiting_data":
      return "Warten auf Testdaten";
    case "video_rating":
      return "Video-Chat Bewertung";
    case "documents":
      return "Dokumente hochladen";
    default:
      return "In Bearbeitung";
  }
}
