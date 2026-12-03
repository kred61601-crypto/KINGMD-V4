'use strict';

// Reuse the complete Express application for Vercel's explicit API functions.
// Vercel may rewrite a request before invoking a function, so restore the
// canonical Express route while preserving its query string and HTTP method.
const app = require('../server');

module.exports = function dispatch(req, res, route) {
  const originalUrl = String(req.url || '');
  const queryAt = originalUrl.indexOf('?');
  const query = queryAt >= 0 ? originalUrl.slice(queryAt) : '';
  req.url = route + query;
  return app(req, res);
};
