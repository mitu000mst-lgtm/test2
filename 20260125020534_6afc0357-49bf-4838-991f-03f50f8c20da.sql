import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { token } = await req.json()

    if (!token || typeof token !== 'string') {
      return new Response(JSON.stringify({ valid: false, error: 'Token fehlt' }), { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const adminClient = createClient(supabaseUrl, supabaseServiceKey)

    // Find the token
    const { data: tokenData, error: tokenError } = await adminClient
      .from('admin_access_tokens')
      .select('id, created_by, expires_at, is_active, used_at')
      .eq('token', token)
      .maybeSingle()

    if (tokenError || !tokenData) {
      return new Response(JSON.stringify({ valid: false, error: 'Token ungültig' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Check if token is still active
    if (!tokenData.is_active) {
      return new Response(JSON.stringify({ valid: false, error: 'Token wurde deaktiviert' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Check if token has expired
    if (new Date(tokenData.expires_at) < new Date()) {
      return new Response(JSON.stringify({ valid: false, error: 'Token abgelaufen' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Get the admin user's email
    const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(tokenData.created_by)

    if (userError || !userData.user) {
      return new Response(JSON.stringify({ valid: false, error: 'Admin-Benutzer nicht gefunden' }), { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Mark token as used
    await adminClient
      .from('admin_access_tokens')
      .update({ used_at: new Date().toISOString() })
      .eq('id', tokenData.id)

    // Generate a magic link and immediately verify it server-side to get a session
    const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
      type: 'magiclink',
      email: userData.user.email!,
    })

    if (linkError || !linkData) {
      console.error('Link generation error:', linkError)
      return new Response(JSON.stringify({ valid: false, error: 'Login-Link konnte nicht erstellt werden' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Extract token from the action link
    const actionLink = linkData.properties.action_link
    const url = new URL(actionLink)
    const emailToken = url.searchParams.get('token')

    if (!emailToken) {
      console.error('No token found in action link:', actionLink)
      return new Response(JSON.stringify({ valid: false, error: 'Token konnte nicht extrahiert werden' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Immediately verify the OTP server-side to get a valid session
    const { data: sessionData, error: sessionError } = await adminClient.auth.verifyOtp({
      email: userData.user.email!,
      token: emailToken,
      type: 'magiclink'
    })

    if (sessionError || !sessionData.session) {
      console.error('Session creation error:', sessionError)
      return new Response(JSON.stringify({ valid: false, error: 'Session konnte nicht erstellt werden' }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    return new Response(JSON.stringify({ 
      valid: true,
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
      redirect_to: '/admin'
    }), { 
      status: 200, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })

  } catch (error) {
    console.error('Error:', error)
    return new Response(JSON.stringify({ valid: false, error: 'Interner Serverfehler' }), { 
      status: 500, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })
  }
})
