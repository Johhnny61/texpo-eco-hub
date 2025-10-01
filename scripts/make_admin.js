#!/usr/bin/env node

// Promote a user to admin in Supabase without installing libraries.
// Uses Node's built-in fetch and Supabase Postgres API. Requires env:
// - SUPABASE_PROJECT_REF (e.g. abcdefghijklmno)
// - SUPABASE_SERVICE_ROLE (service_role key)
// - EMAIL (target email)

function getEnv(name) {
  const val = process.env[name];
  if (!val) {
    console.error(`Missing env ${name}`);
    process.exit(1);
  }
  return val;
}

const EMAIL = process.env.EMAIL || process.env.USER_EMAIL;
if (!EMAIL) {
  console.error('Please provide EMAIL env, e.g. EMAIL="user@example.com"');
  process.exit(1);
}

const PROJECT_REF = getEnv('SUPABASE_PROJECT_REF');
const SERVICE_ROLE = getEnv('SUPABASE_SERVICE_ROLE');

// Use pg-meta SQL execute endpoint
const restBase = `https://${PROJECT_REF}.supabase.co/rest/v1`;

(async () => {
  try {
    // 1) Check profile exists
    const selectUrl = `${restBase}/profiles?select=id,email,role&email=eq.${encodeURIComponent(EMAIL)}`;
    const selRes = await fetch(selectUrl, {
      method: 'GET',
      headers: {
        'apikey': SERVICE_ROLE,
        'Authorization': `Bearer ${SERVICE_ROLE}`,
        'Accept': 'application/json',
      },
    });
    if (!selRes.ok) {
      const t = await selRes.text();
      console.error(t || `HTTP ${selRes.status}`);
      process.exit(1);
    }
    const rows = await selRes.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      console.error(`Profile with email ${EMAIL} not found. Register/login first.`);
      process.exit(1);
    }

    // 2) Update role to admin using PostgREST
    const patchUrl = `${restBase}/profiles?email=eq.${encodeURIComponent(EMAIL)}`;
    const updRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        'apikey': SERVICE_ROLE,
        'Authorization': `Bearer ${SERVICE_ROLE}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
      },
      body: JSON.stringify({ role: 'admin' }),
    });

    const updText = await updRes.text();
    if (!updRes.ok) {
      console.error(updText || `HTTP ${updRes.status}`);
      process.exit(1);
    }
    console.log(updText || `Updated ${EMAIL} to admin.`);
    console.log(`\nDone. ${EMAIL} is now admin.`);
  } catch (err) {
    console.error('Failed to call Supabase Postgres API via fetch.');
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  }
})();


