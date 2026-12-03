'use strict';

// Dedicated Vercel function for the admin Monitoring endpoint.
// Normalize the path because catch-all Vercel functions can receive a
// rewritten/stripped URL; Express must always see its registered API path.
const app = require('../../server');

module.exports = (req, res) => {
  const queryAt = String(req.url || '').indexOf('?');
  const query = queryAt >= 0 ? String(req.url).slice(queryAt) : '';
  req.url = '/api/admin/monitoring' + query;
  return app(req, res);
};
