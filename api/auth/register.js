'use strict';
const app = require('../../server');
module.exports = (req, res) => { req.url = '/api/auth/register'; return app(req, res); };
