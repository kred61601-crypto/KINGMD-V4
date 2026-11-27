const PAIR_BRIDGE_KEY = process.env.PAIR_BRIDGE_KEY || '';
const JWT_SECRET = process.env.JWT_SECRET || '';
const ENGINE_URL = (process.env.ENGINE_URL || '').replace(/\/+$/, '');

module.exports = { PAIR_BRIDGE_KEY, JWT_SECRET, ENGINE_URL };
