import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Extract verification codes from SMS text
function extractCode(message: string): string | null {
  const patterns = [
    /\b(\d{4,8})\b/,
    /code[:\s]+(\d{4,8})/i,
    /PIN[:\s]+(\d{4,8})/i,
    /OTP[:\s]+(\d{4,8})/i,
    /verification[:\s]+(\d{4,8})/i,
    /Verifizierungscode[:\s]+(\d{4,8})/i,
    /Bestätigungscode[:\s]+(\d{4,8})/i,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

// Parse SMS from receive-sms-online.info HTML
function parseSmsFromReceiveSmsOnline(html: string): Array<{ sender: string; message: string; receivedAt: string }> {
  const messages: Array<{ sender: string; message: string; receivedAt: string }> = [];
  
  // Find the table section containing SMS
  const tableMatch = html.match(/<table[^>]*>([\s\S]*?)<\/table>/gi);
  if (tableMatch) {
    for (const table of tableMatch) {
      if (table.includes('From') && (table.includes('SMS') || table.includes('Message') || table.includes('Added'))) {
        const rowPattern = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
        let rowMatch;
        
        while ((rowMatch = rowPattern.exec(table)) !== null) {
          const row = rowMatch[1];
          const cellPattern = /<td[^>]*>([\s\S]*?)<\/td>/gi;
          const cells: string[] = [];
          let cellMatch;
          
          while ((cellMatch = cellPattern.exec(row)) !== null) {
            const cellContent = cellMatch[1].replace(/<[^>]*>/g, '').trim();
            cells.push(cellContent);
          }
          
          if (cells.length >= 2) {
            const sender = cells[0];
            const message = cells[1];
            const time = cells[2] || '';
            
            if (sender && message && 
                sender.toLowerCase() !== 'from' && 
                !sender.toLowerCase().includes('sender') &&
                message.length >= 5) {
              messages.push({ sender, message, receivedAt: time });
            }
          }
        }
      }
    }
  }

  // Fallback patterns
  if (messages.length === 0) {
    const styledTablePattern = /<tr[^>]*style[^>]*>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi;
    
    let match;
    while ((match = styledTablePattern.exec(html)) !== null) {
      const sender = match[1].replace(/<[^>]*>/g, '').trim();
      const message = match[2].replace(/<[^>]*>/g, '').trim();
      const time = match[3].replace(/<[^>]*>/g, '').trim();
      
      if (sender && message && 
          sender.toLowerCase() !== 'from' && 
          message.length >= 5 &&
          !sender.includes('<') && !message.includes('<')) {
        messages.push({ sender, message, receivedAt: time });
      }
    }
  }

  if (messages.length === 0) {
    const loosePattern = /<td[^>]*>\s*([^<]+?)\s*<\/td>\s*<td[^>]*>\s*([^<]{10,}?)\s*<\/td>\s*<td[^>]*>\s*([^<]*(?:ago|hour|minute|day|second)[^<]*)\s*<\/td>/gi;
    
    let match;
    while ((match = loosePattern.exec(html)) !== null) {
      const sender = match[1].trim();
      const message = match[2].trim();
      const time = match[3].trim();
      
      if (sender && message && sender.length < 50 && !sender.includes('script')) {
        messages.push({ sender, message, receivedAt: time });
      }
    }
  }

  return messages;
}

// Parse SMS from anosim.net API (JSON response)
function parseSmsFromAnosim(responseText: string): Array<{ sender: string; message: string; receivedAt: string }> {
  const messages: Array<{ sender: string; message: string; receivedAt: string }> = [];
  
  console.log("Parsing Anosim response, length:", responseText.length);
  
  try {
    const json = JSON.parse(responseText);
    const smsArray = json.sms || [];
    
    console.log(`Anosim: Found ${smsArray.length} SMS in response`);
    
    for (const sms of smsArray) {
      // Anosim uses: messageSender, messageDate, messageText
      const sender = sms.messageSender || sms.sender || sms.from || "Unknown";
      const message = sms.messageText || sms.text || sms.message || "";
      const receivedAt = sms.messageDate || sms.receivedAt || new Date().toISOString();
      
      if (message && message.length > 0) {
        messages.push({ sender, message, receivedAt });
        console.log("Anosim SMS added:", sender, message.substring(0, 40));
      }
    }
  } catch (e) {
    console.error("Error parsing Anosim JSON:", e);
  }

  console.log(`Anosim: Parsed ${messages.length} SMS messages`);
  return messages;
}

// Build URL based on provider
function buildProviderUrl(provider: string, phoneNumber: string, apiKey: string): string {
  const cleanPhone = phoneNumber.replace(/[^\d+]/g, '').replace('+', '');
  const timestamp = Date.now();
  
  switch (provider) {
    case 'anosim':
      // Anosim.net API format - uses token-based URL
      // The apiKey field stores the token for the orderbookingshare endpoint
      // Format: https://anosim.net/api/v1/orderbookingshare?token=TOKEN
      return `https://anosim.net/api/v1/orderbookingshare?token=${apiKey}&_t=${timestamp}`;
    
    case 'receive-sms-online':
    default:
      // receive-sms-online.info format
      return `https://receive-sms-online.info/private.php?phone=${cleanPhone}&key=${apiKey}&_t=${timestamp}`;
  }
}

// Parse SMS based on provider
function parseSmsFromProvider(
  provider: string, 
  html: string
): Array<{ sender: string; message: string; receivedAt: string }> {
  switch (provider) {
    case 'anosim':
      return parseSmsFromAnosim(html);
    
    case 'receive-sms-online':
    default:
      return parseSmsFromReceiveSmsOnline(html);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all phone numbers that have an sms_api_key configured
    const { data: phoneNumbers, error: phoneError } = await supabase
      .from("phone_numbers")
      .select("id, phone_number, sms_api_key, sms_provider")
      .not("sms_api_key", "is", null)
      .eq("status", "active");

    if (phoneError) {
      throw phoneError;
    }

    if (!phoneNumbers || phoneNumbers.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No phone numbers configured for SMS fetching" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: Array<{ phone: string; provider: string; newMessages: number; totalParsed: number; error?: string }> = [];

    for (const phone of phoneNumbers) {
      try {
        const provider = phone.sms_provider || 'receive-sms-online';
        const smsUrl = buildProviderUrl(provider, phone.phone_number, phone.sms_api_key);

        console.log(`Fetching SMS for phone: ${phone.phone_number} via ${provider}`);

        const response = await fetch(smsUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8,application/json",
            "Accept-Language": "de-DE,de;q=0.9,en;q=0.8",
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
          },
        });

        if (!response.ok) {
          results.push({ 
            phone: phone.phone_number, 
            provider,
            newMessages: 0, 
            totalParsed: 0, 
            error: `HTTP ${response.status}` 
          });
          continue;
        }

        const html = await response.text();
        console.log(`Received response from ${provider}, length:`, html.length);
        
        const smsMessages = parseSmsFromProvider(provider, html);
        console.log(`Parsed ${smsMessages.length} messages from ${provider}`);

        let newMessageCount = 0;

        for (const sms of smsMessages) {
          // Check if we already have this exact message
          const { data: existing } = await supabase
            .from("sms_messages")
            .select("id")
            .eq("phone_number_id", phone.id)
            .eq("sender", sms.sender)
            .eq("message", sms.message)
            .limit(1)
            .maybeSingle();

          if (!existing) {
            const extractedCode = extractCode(sms.message);
            
            const { error: insertError } = await supabase
              .from("sms_messages")
              .insert({
                phone_number_id: phone.id,
                phone_number: phone.phone_number,
                sender: sms.sender,
                message: sms.message,
                received_at: new Date().toISOString(),
                extracted_code: extractedCode,
                is_read: false,
              });

            if (!insertError) {
              newMessageCount++;
              console.log(`New SMS from ${sms.sender}: ${sms.message.substring(0, 50)}...`);
            } else if (insertError.code === '23505') {
              console.log(`Duplicate SMS ignored: ${sms.sender}`);
            } else {
              console.error("Insert error:", insertError);
            }
          }
        }

        results.push({ 
          phone: phone.phone_number, 
          provider,
          newMessages: newMessageCount,
          totalParsed: smsMessages.length
        });
      } catch (err) {
        console.error(`Error fetching SMS for ${phone.phone_number}:`, err);
        results.push({ 
          phone: phone.phone_number, 
          provider: phone.sms_provider || 'receive-sms-online',
          newMessages: 0, 
          totalParsed: 0, 
          error: String(err) 
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in fetch-sms function:", error);
    return new Response(
      JSON.stringify({ success: false, error: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
