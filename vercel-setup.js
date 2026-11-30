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

if (!fs.existsSync(configPath)) {
  const examplePath = path.join(process.cwd(), 'config.example.js');
  if (!fs.existsSync(examplePath)) fail('config.example.js is missing.');
  fs.copyFileSync(examplePath, configPath);
  fs.chmodSync(configPath, 0o600);
}
let config;
try { delete require.cache[require.resolve(configPath)]; config = require(configPath); }
catch (e) { fail('Could not load config.js: ' + e.message); }

const engineUrl = String(config.ENGINE_URL || '').trim().replace(/\/+$/, '');
const appUrl = String(config.APP_URL || '').trim().replace(/\/+$/, '');
if (isPlaceholder(engineUrl) || !/^https:\/\//i.test(engineUrl)) fail('Put your deployed engine HTTPS address in config.js → ENGINE_URL.');
if (isPlaceholder(appUrl) || !/^https:\/\//i.test(appUrl)) fail('Put your Vercel website HTTPS address in config.js → APP_URL.');

config.JWT_SECRET = String(config.JWT_SECRET || '').trim() || crypto.randomBytes(48).toString('base64url');
config.PAIR_BRIDGE_KEY = String(config.PAIR_BRIDGE_KEY || '').trim() || crypto.randomBytes(48).toString('base64url');
if (config.JWT_SECRET.length < 32) fail('JWT_SECRET must contain at least 32 characters.');
if (config.PAIR_BRIDGE_KEY.length < 32) fail('PAIR_BRIDGE_KEY must contain at least 32 characters.');
config.SERVERS = String(config.SERVERS || engineUrl).split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean).join(',');
// Keep runtime settings in a local config file; the script does not add environment variables.
fs.writeFileSync(configPath, `/** PRIVATE — DO NOT COMMIT OR SHARE */\nmodule.exports = ${JSON.stringify(config, null, 2)};\n`, { mode: 0o600 });

console.log('\nKING MD V4 — deploying from config.js without environment-variable uploads');
run('vercel', ['--prod']);
console.log('\nSetup finished.');
console.log('Copy the generated PAIR_BRIDGE_KEY from panel/config.js into engine/bridge.config.js.');
console.log('GitHub OAuth callback: ' + appUrl + '/api/auth/github/callback');
if (config.GOOGLE_CLIENT_ID) console.log('Google OAuth callback: ' + appUrl + '/api/auth/google/callback');
console.log('Keep panel/config.js and engine/bridge.config.js private; they contain credentials.');
