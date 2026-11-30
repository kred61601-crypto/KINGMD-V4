'use strict';
const app = require('../../server');
module.exports = (req, res) => { req.url = '/api/auth/reset-password'; return app(req, res); };
