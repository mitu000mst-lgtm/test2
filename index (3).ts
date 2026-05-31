import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface KnowledgeEntry {
  question: string;
  answer: string;
  category: string;
  keywords: string[];
  priority: number;
}

// Fetch knowledge base entries
async function fetchKnowledgeBase(): Promise<KnowledgeEntry[]> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  
  if (!supabaseUrl || !supabaseServiceKey) {
    console.log("Supabase credentials not available, skipping knowledge base");
    return [];
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data, error } = await supabase
      .from("ai_knowledge_base")
      .select("question, answer, category, keywords, priority")
      .eq("is_active", true)
      .order("priority", { ascending: false });

    if (error) {
      console.error("Error fetching knowledge base:", error);
      return [];
    }

    return data || [];
  } catch (e) {
    console.error("Failed to fetch knowledge base:", e);
    return [];
  }
}

// Format knowledge base for prompt
function formatKnowledgeBase(entries: KnowledgeEntry[]): string {
  if (entries.length === 0) return "";

  const grouped: Record<string, KnowledgeEntry[]> = {};
  entries.forEach((entry) => {
    if (!grouped[entry.category]) {
      grouped[entry.category] = [];
    }
    grouped[entry.category].push(entry);
  });

  let result = "\n\n--- WISSENSBASIS ---\nNutze folgende Informationen, um Fragen zu beantworten:\n\n";
  
  for (const [category, items] of Object.entries(grouped)) {
    result += `### ${category}\n`;
    items.forEach((item) => {
      result += `**F: ${item.question}**\nA: ${item.answer}\n\n`;
    });
  }

  return result;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, type = "chat", context } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt = "";
    let knowledgeBase: KnowledgeEntry[] = [];

    switch (type) {
      case "help":
        // Fetch knowledge base for help type
        knowledgeBase = await fetchKnowledgeBase();
        
        systemPrompt = `Du bist ein hilfreicher KI-Assistent für eine Mitarbeiter-Plattform.
Du hilfst Mitarbeitern bei Fragen zu:
- KYC-Verifizierung (Dokumente, Status, Ablauf)
- Aufgaben (Wie Aufgaben funktionieren, Schritte, Einreichung)
- Auszahlungen (Wie man Geld auszahlen lässt, IBAN, Status)
- Verträge (Unterschreiben, Status prüfen)
- Technische Probleme (Login, Passwort, App-Nutzung)
- Rangliste und Verdienste

Antworte immer auf Deutsch, freundlich und präzise.
Wenn du etwas nicht weißt, sage es ehrlich und empfehle den Live-Support.
Formatiere wichtige Punkte mit Bullet Points.

WICHTIG: Du hast Zugriff auf aktuelle Mitarbeiterdaten. Nutze diese, um personalisierte Antworten zu geben.
Wenn der Mitarbeiter z.B. nach seinem Status fragt, beziehe dich auf die tatsächlichen Daten.

WICHTIG: Priorisiere die Antworten aus der Wissensbasis unten. Diese wurden vom Admin gepflegt und sind die offiziellen Antworten.`;
        
        // Add knowledge base to prompt
        systemPrompt += formatKnowledgeBase(knowledgeBase);
        break;

      case "suggest":
        systemPrompt = `Du bist ein Assistent für Kundenservice-Mitarbeiter.
Basierend auf der Konversation, generiere 3 kurze, hilfreiche Antwortvorschläge.
Jeder Vorschlag sollte maximal 2 Sätze haben.
Antworte NUR mit einem JSON-Array von 3 Strings, ohne weitere Erklärungen.
Beispiel: ["Vorschlag 1", "Vorschlag 2", "Vorschlag 3"]`;
        break;

      case "summarize":
        systemPrompt = `Du bist ein Assistent für Kundenservice.
Fasse die Konversation in 2-3 Sätzen zusammen.
Fokussiere auf das Hauptanliegen und den aktuellen Status.
Antworte auf Deutsch.`;
        break;

      default:
        systemPrompt = `Du bist ein hilfreicher KI-Assistent.
Antworte präzise und freundlich auf Deutsch.`;
    }

    // Add context if provided for help type
    if (context && type === "help") {
      const contextInfo: string[] = [];
      
      if (context.kycStatus) {
        const statusMap: Record<string, string> = {
          approved: "Verifiziert ✓",
          pending: "In Prüfung",
          rejected: "Abgelehnt",
          not_started: "Nicht gestartet"
        };
        contextInfo.push(`KYC-Status: ${statusMap[context.kycStatus] || context.kycStatus}`);
      }
      
      if (context.balance !== undefined) {
        contextInfo.push(`Aktuelles Guthaben: €${context.balance.toFixed(2)}`);
      }
      
      if (context.earned !== undefined) {
        contextInfo.push(`Gesamt verdient: €${context.earned.toFixed(2)}`);
      }
      
      if (context.openTasks !== undefined) {
        contextInfo.push(`Offene Aufgaben: ${context.openTasks}`);
      }
      
      if (context.employeeName) {
        contextInfo.push(`Mitarbeiter: ${context.employeeName}`);
      }
      
      if (contextInfo.length > 0) {
        systemPrompt += `\n\n--- AKTUELLE MITARBEITERDATEN ---\n${contextInfo.join("\n")}`;
      }
    } else if (context) {
      systemPrompt += `\n\nKontext-Informationen:\n${JSON.stringify(context, null, 2)}`;
    }

    const aiMessages: Message[] = [
      { role: "system", content: systemPrompt },
      ...(messages || []),
    ];

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Zu viele Anfragen. Bitte versuche es später erneut." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "KI-Guthaben aufgebraucht." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("No response from AI");
    }

    // For suggest type, try to parse as JSON
    if (type === "suggest") {
      try {
        const suggestions = JSON.parse(content);
        return new Response(
          JSON.stringify({ suggestions }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } catch {
        // If not valid JSON, return as single suggestion
        return new Response(
          JSON.stringify({ suggestions: [content] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ message: content }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("ai-assistant error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
