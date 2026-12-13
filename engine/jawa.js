#!/usr/bin/env node
// jawa.js
const fs = require('fs'), path = require('path');
const { Lexer } = require('./lexer');
const { Parser } = require('./parser');
const { Interpreter } = require('./interpreter');

const file = process.argv[2];
if (!file) { console.error('Usage: node jawa.js <file>.jwn'); process.exit(1); }
if (path.extname(file) !== '.jwn') { console.error(`❌ File kudu ekstensi .jwn, jancok!`); process.exit(1); }
if (!fs.existsSync(file)) { console.error(`❌ File '${file}' ora ono!`); process.exit(1); }

const source = fs.readFileSync(file, 'utf8');

(async () => {
  try {
    const tokens = new Lexer(source).tokenize();
    const ast    = new Parser(tokens).parse();
    await new Interpreter().run(ast);
  } catch (e) {
    const MERAH = "\x1b[31m", RESET = "\x1b[0m";
    if (e.constructor.name === 'BoomSignal') console.error(`${MERAH}💥 JANCOK! ${e.value}${RESET}`);
    else console.error(`${MERAH}❌ Error: ${e.message}${RESET}`);
    process.exit(1);
  }
})();