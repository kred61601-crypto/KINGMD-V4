'use strict';
const dispatch = require('../../lib/vercel-dispatch');
module.exports = (req, res) => {
  const url = String(req.url || '');
  const queryAt = url.indexOf('?');
  const query = queryAt >= 0 ? url.slice(queryAt) : '';
  const pathname = url.slice(0, queryAt >= 0 ? queryAt : undefined);
  // Keep admin API subpaths inside Express, including monitoring/purge-dead.
  const suffix = pathname.replace(/^\/api\/admin\/?/, '');
  return dispatch(req, res, '/api/admin/' + suffix);
};
