'use strict';
const app = require('../../server');
module.exports = (req, res) => { req.url = '/api/auth/login'; return app(req, res); };
