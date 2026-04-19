/**
 * Vercel Edge Function — Claude API proxy
 *
 * This is OPTIONAL. By default the app calls Anthropic directly from your
 * browser using the key you paste in Settings. If you'd rather keep the key
 * off your device, deploy this function and set ANTHROPIC_API_KEY in your
 * Vercel project's Environment Variables, then flip the "Use server proxy"
 * toggle in Settings.
 *
 * Setup:
 *   1. Deploy app to Vercel as normal
 *   2. Vercel Dashboard → Project → Settings → Environment Variables
 *   3. Add: ANTHROPIC_API_KEY = sk-ant-... (your key)
 *   4. Redeploy
 *   5. In the app, Settings → "Use server proxy" → on
 */

export const config = {
  runtime: 'edge',
};

export default async function handler(request) {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'content-type': 'application/json' },
    });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: 'Server not configured — set ANTHROPIC_API_KEY in Vercel environment variables.',
      }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { 'content-type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Proxy request failed' }),
      {
        status: 502,
        headers: { 'content-type': 'application/json' },
      }
    );
  }
}
