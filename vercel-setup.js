#!/usr/bin/env node
/*
 * KING MD V4 — Vercel setup from private local config.js.
 * Run `vercel login`, `vercel link`, then `npm run setup:vercel`.
 * No manual Vercel dashboard environment-variable entry is required.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const configPath = path.join(process.cwd(), 'config.js');

function fail(message) { console.error('\nSetup stopped: ' + message); process.exit(1); }
function run(cmd, args, input) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', input, stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.error) fail(r.error.message);
  if (r.status !== 0) fail(`${cmd} ${args.join(' ')} failed (exit ${r.status}).`);
}
function isPlaceholder(value) {
  return !value || /PASTE_YOUR_|YOUR-KING-MD-/i.test(String(value));
}

if (!fs.existsSync(configPath)) fail('config.js is missing. Copy config.example.js to config.js and fill it in.');
let config;
try { delete require.cache[require.resolve(configPath)]; config = require(configPath); }
catch (e) { fail('Could not load config.js: ' + e.message); }

const firebaseServiceAccount = String(config.FIREBASE_SERVICE_ACCOUNT || '').trim();
const engineUrl = String(config.ENGINE_URL || '').trim().replace(/\/+$/, '');
const appUrl = String(config.APP_URL || '').trim().replace(/\/+$/, '');
if (isPlaceholder(firebaseServiceAccount)) fail('Paste the Firebase service-account JSON into config.js → FIREBASE_SERVICE_ACCOUNT.');
try { const sa = JSON.parse(firebaseServiceAccount); if (!sa.project_id || !sa.client_email || !sa.private_key) throw new Error('missing fields'); } catch (_) { fail('FIREBASE_SERVICE_ACCOUNT must be the complete valid Firebase service-account JSON.'); }
if (isPlaceholder(engineUrl) || !/^https:\/\//i.test(engineUrl)) fail('Put your deployed engine HTTPS address in config.js → ENGINE_URL.');
if (isPlaceholder(appUrl) || !/^https:\/\//i.test(appUrl)) fail('Put your Vercel website HTTPS address in config.js → APP_URL.');

config.JWT_SECRET = String(config.JWT_SECRET || '').trim() || crypto.randomBytes(48).toString('base64url');
config.PAIR_BRIDGE_KEY = String(config.PAIR_BRIDGE_KEY || '').trim() || crypto.randomBytes(48).toString('base64url');
// Persist generated secrets locally so the exact same bridge key can be set on the engine.
fs.writeFileSync(configPath, `/** PRIVATE — DO NOT COMMIT OR SHARE */\nmodule.exports = ${JSON.stringify(config, null, 2)};\n`, { mode: 0o600 });

const values = {
  FIREBASE_SERVICE_ACCOUNT: firebaseServiceAccount,
  JWT_SECRET: config.JWT_SECRET,
  PAIR_BRIDGE_KEY: config.PAIR_BRIDGE_KEY,
  APP_URL: appUrl,
  ENGINE_URL: engineUrl,
  SERVERS: String(config.SERVERS || engineUrl).split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean).join(','),
  SLOTS_PER_SERVER: String(Number(config.SLOTS_PER_SERVER) > 0 ? Number(config.SLOTS_PER_SERVER) : 15)
};
for (const key of ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET']) {
  if (config[key]) values[key] = String(config[key]).trim();
}

console.log('\nKING MD V4 — uploading configuration to Vercel');
console.log('Target: Production, Preview and Development');
console.log('Secrets are read from your local config.js and are not printed.\n');
for (const [key, value] of Object.entries(values)) {
  for (const target of ['production', 'preview', 'development']) {
    console.log(`Uploading ${key} → ${target}`);
    // Vercel CLI accepts values through stdin; secrets are not included in command arguments.
    run('vercel', ['env', 'add', key, target], `${value}\n`);
  }
}
console.log('\nEnvironment upload complete. Starting production deployment...\n');
run('vercel', ['--prod']);
console.log('\nSetup finished.');
console.log('IMPORTANT: Set the exact PAIR_BRIDGE_KEY from your private local config.js on the WhatsApp engine deployment too.');
console.log('GitHub OAuth callback: ' + appUrl + '/api/auth/github/callback');
if (values.GOOGLE_CLIENT_ID) console.log('Google OAuth callback: ' + appUrl + '/api/auth/google/callback');
console.log('Keep config.js private. It contains production credentials.');
