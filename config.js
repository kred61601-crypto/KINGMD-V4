/**
 * KING MD V4 — PRIVATE LOCAL DEPLOYMENT CONFIG
 *
 * Fill this file on your own device, then run:
 *   npm run setup:vercel
 *
 * This file is intentionally excluded from Git. Do not upload it to GitHub
 * *or share it*. The setup script uploads the values to Vercel securely
 * through the Vercel CLI; the website reads them from process.env at runtime.
 */
module.exports = {
  // Required: Neon PostgreSQL connection string (pooled connection recommended).
  DATABASE_URL: 'postgresql://neondb_owner:npg_dr2V9qQwipSE@ep-flat-hall-beco5hjw-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require',

  // Required: public HTTPS URL of your deployed KING MD WhatsApp engine.
  ENGINE_URL: 'https://king-md-v4-a6ls.onrender.com',

  // Required: public HTTPS URL of this Vercel website.
  APP_URL: 'https://kingmd-v5.vercel.app',

  // Leave blank to generate secure values automatically on first setup.
  // The generated PAIR_BRIDGE_KEY is also needed by the engine deployment.
  JWT_SECRET: '',
  PAIR_BRIDGE_KEY: '1AZ8VQYoV-MwEbNJRViAXz8UrZ2r_uEiVP2ec_JFfqdoYoH2Z5_vTm0UXPk8AHsr',

  // Optional OAuth credentials. Leave blank if not enabling social login yet.
  GITHUB_CLIENT_ID: '',
  GITHUB_CLIENT_SECRET: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',

  // Server capacity defaults.
  SLOTS_PER_SERVER: 15
};
