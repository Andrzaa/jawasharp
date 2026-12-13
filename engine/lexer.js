// lexer.js
const KEYWORDS = {
  'gawe': 'VAR', 'nampilno': 'PRINT', 'yen': 'IF', 'liyane': 'ELSE',
  'selagi': 'WHILE', 'mutere': 'FOR', 'kanggo': 'FORIN', 'ing': 'IN',
  'fungsi': 'FUNCTION', 'balekno': 'RETURN', 'jancok': 'BOOM', 'wara': 'ALERT',
  'bener': 'TRUE', 'salah': 'FALSE', 'tumpuk': 'ARRAY',
  'wayah': 'BREAK', 'terus': 'CONTINUE',
  'lan': 'AND', 'utawa': 'OR', 'dudu': 'NOT'
};

class Lexer {
  constructor(src) { this.src = src; this.pos = 0; this.tokens = []; }

  tokenize() {
    while (this.pos < this.src.length) {
      const ch = this.src[this.pos];
      
      // Spasi / Enter
      if (/\s/.test(ch)) { this.pos++; continue; }
      
      // Komentar
      if (ch === '/' && this.src[this.pos + 1] === '/') {
        while (this.pos < this.src.length && this.src[this.pos] !== '\n') this.pos++;
        continue;
      }
      
      // Angka
      if (/[0-9]/.test(ch)) {
        let num = '';
        while (/[0-9.]/.test(this.src[this.pos])) num += this.src[this.pos++];
        this.tokens.push({ type: 'NUMBER', value: parseFloat(num) });
        continue;
      }
      
      // String
      if (ch === '"') {
        this.pos++;
        let str = '';
        while (this.src[this.pos] !== '"') str += this.src[this.pos++];
        this.pos++; 
        this.tokens.push({ type: 'STRING', value: str });
        continue;
      }
      
      // Huruf (Keyword / Variabel)
      if (/[a-zA-Z_]/.test(ch)) {
        let id = '';
        while (/[a-zA-Z0-9_]/.test(this.src[this.pos])) id += this.src[this.pos++];
        this.tokens.push({ type: KEYWORDS[id] || 'IDENT', value: id });
        continue;
      }
      
      // Operator 2 Karakter
      const two = this.src.substr(this.pos, 2);
      if (['==', '!=', '<=', '>='].includes(two)) {
        this.tokens.push({ type: 'OP', value: two });
        this.pos += 2;
        continue;
      }
      
      // Operator 1 Karakter (Termasuk kurung siku array)
      if ('+-*/=<>(){},;[]'.includes(ch)) {
        this.tokens.push({ type: 'OP', value: ch });
        this.pos++;
        continue;
      }
      
      throw new Error(`Karakter '${ch}' ora dikenal nang posisi ${this.pos}`);
    }
    this.tokens.push({ type: 'EOF', value: null });
    return this.tokens;
  }
}
module.exports = { Lexer };