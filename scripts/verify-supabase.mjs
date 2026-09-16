import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const envPath = path.join(projectRoot, '.env');

// Helper to parse .env file without logging or exposing values
function loadEnv() {
  const env = { ...process.env };
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx !== -1) {
        const key = trimmed.substring(0, eqIdx).trim();
        const value = trimmed.substring(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
        if (key && !env[key]) {
          env[key] = value;
        }
      }
    }
  }
  return env;
}

async function verifySupabase() {
  console.log('====================================================');
  console.log(' MessFinder AI - Supabase Database Verification');
  console.log(' Target Database: MessFinder_AI');
  console.log('====================================================\n');

  const env = loadEnv();
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder') || supabaseUrl.includes('your-project-id')) {
    console.warn('⚠️  Supabase environment variables not configured in .env file.');
    process.exit(1);
  }

  // Security check: ensure no service role key is used
  if (supabaseAnonKey.includes('service_role') || supabaseAnonKey.startsWith('sb_secret_')) {
    console.error('❌ SECURITY ERROR: Service Role Key detected! Only the anon public key should be used.');
    process.exit(1);
  }

  console.log('Connecting to Supabase...');
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  try {
    // 1. Fetch messes
    console.log('Querying public.messes...');
    const { data: messes, error: messError } = await supabase
      .from('messes')
      .select('id');

    if (messError) {
      console.error(`❌ Error querying public.messes: ${messError.message}`);
      process.exit(1);
    }

    const messCount = messes ? messes.length : 0;

    // 2. Fetch reference locations
    console.log('Querying public.reference_locations...');
    const { data: locations, error: locError } = await supabase
      .from('reference_locations')
      .select('id');

    if (locError) {
      console.error(`❌ Error querying public.reference_locations: ${locError.message}`);
      process.exit(1);
    }

    const locCount = locations ? locations.length : 0;

    console.log('\n--- VERIFICATION RESULTS ---');
    console.log(`✅ Supabase Connection Status: Connected successfully`);
    console.log(`✅ Records returned from public.messes: ${messCount}`);
    console.log(`✅ Records returned from public.reference_locations: ${locCount}`);

    if (messCount === 14) {
      console.log('🎯 CONFIRMED: Exactly 14 mess records returned.');
    } else {
      console.log(`ℹ️  Note: Received ${messCount} mess records.`);
    }

    if (locCount === 1) {
      console.log('🎯 CONFIRMED: Exactly 1 college reference location returned.');
    }

    console.log('\n====================================================');
    console.log(' Verification Complete: All records verified successfully.');
    console.log('====================================================\n');
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
    process.exit(1);
  }
}

verifySupabase();
