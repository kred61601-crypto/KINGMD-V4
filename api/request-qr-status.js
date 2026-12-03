'use strict';
const dispatch = require('../lib/vercel-dispatch');
module.exports = (req, res) => dispatch(req, res, '/request-qr-status');
