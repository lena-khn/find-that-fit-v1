const { Buffer } = require('buffer');

const root = typeof globalThis !== 'undefined' ? globalThis : global;
if (!root.Buffer) root.Buffer = Buffer;

module.exports = require('jpeg-js');
