// parser.js
class Parser {
  constructor(tokens) { this.tokens = tokens; this.pos = 0; }

  peek() { return this.tokens[this.pos]; }
  next() { return this.tokens[this.pos++]; }

  expect(type, value) {
    const t = this.next();
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw new Error(`Ngarep ${type}${value ? ' "'+value+'"' : ''}, tapi entuk ${t.type} "${t.value}"`);
    }
    return t;
  }

  parse() {
    const body = [];
    while (this.peek().type !== 'EOF') body.push(this.statement());
    return { type: 'Program', body };
  }

  statement() {
    const t = this.peek();

    if (t.type === 'VAR') {
      this.next(); const name = this.expect('IDENT').value; this.expect('OP', '=');
      const value = this.expression(); this.expect('OP', ';');
      return { type: 'VarDecl', name, value };
    }

    if (t.type === 'PRINT' || t.type === 'ALERT') {
      const isAlert = t.type === 'ALERT'; this.next(); this.expect('OP', '(');
      const value = this.expression(); this.expect('OP', ')'); this.expect('OP', ';');
      return { type: isAlert ? 'Alert' : 'Print', value };
    }

    if (t.type === 'IF') {
      this.next(); this.expect('OP', '('); const cond = this.expression(); this.expect('OP', ')');
      const body = this.block(); let elseBody = null;
      if (this.peek().type === 'ELSE') { this.next(); elseBody = this.block(); }
      return { type: 'If', cond, body, elseBody };
    }

    if (t.type === 'WHILE') {
      this.next(); this.expect('OP', '('); const cond = this.expression(); this.expect('OP', ')');
      const body = this.block(); return { type: 'While', cond, body };
    }

    if (t.type === 'FOR') {
      this.next(); this.expect('OP', '(');
      const init = this.statement();
      const cond = this.expression(); this.expect('OP', ';');
      const step = this.expression(); this.expect('OP', ')');
      const body = this.block(); return { type: 'For', init, cond, step, body };
    }

    if (t.type === 'FORIN') {
      this.next(); this.expect('OP', '(');
      const iterator = this.expect('IDENT').value; this.expect('IN');
      const array = this.expect('IDENT').value; this.expect('OP', ')');
      const body = this.block(); return { type: 'ForIn', iterator, array, body };
    }

    if (t.type === 'BREAK') { this.next(); this.expect('OP', ';'); return { type: 'Break' }; }
    if (t.type === 'CONTINUE') { this.next(); this.expect('OP', ';'); return { type: 'Continue' }; }

    if (t.type === 'FUNCTION') {
      this.next(); const name = this.expect('IDENT').value; this.expect('OP', '(');
      const params = [];
      while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
        params.push(this.expect('IDENT').value);
        if (this.peek().type === 'OP' && this.peek().value === ',') this.next();
      }
      this.expect('OP', ')'); const body = this.block();
      return { type: 'FuncDecl', name, params, body };
    }

    if (t.type === 'RETURN') {
      this.next(); const value = this.expression(); this.expect('OP', ';');
      return { type: 'Return', value };
    }

    if (t.type === 'BOOM') {
      this.next(); const value = this.expression(); this.expect('OP', ';');
      return { type: 'Boom', value };
    }

    const expr = this.expression(); this.expect('OP', ';');
    return { type: 'ExprStmt', expr };
  }

  block() {
    this.expect('OP', '{'); const body = [];
    while (!(this.peek().type === 'OP' && this.peek().value === '}')) { body.push(this.statement()); }
    this.expect('OP', '}'); return body;
  }

  expression() {
    let left = this.term();
    while (this.peek().type === 'OP' && ['+', '-', '==', '!=', '<', '>', '<=', '>='].includes(this.peek().value) ||
           this.peek().type === 'AND' || this.peek().type === 'OR') {
      const op = this.next().value; const right = this.term();
      left = { type: 'Binary', op, left, right };
    }
    return left;
  }

  term() {
    let left = this.factor();
    while (this.peek().type === 'OP' && ['*', '/'].includes(this.peek().value)) {
      const op = this.next().value; const right = this.factor();
      left = { type: 'Binary', op, left, right };
    }
    return left;
  }

  factor() {
    const t = this.peek();
    if (t.type === 'NUMBER') { this.next(); return { type: 'Number', value: t.value }; }
    if (t.type === 'STRING') { this.next(); return { type: 'String', value: t.value }; }
    if (t.type === 'TRUE')   { this.next(); return { type: 'Bool',   value: true }; }
    if (t.type === 'FALSE')  { this.next(); return { type: 'Bool',   value: false }; }

    if (t.type === 'ARRAY') {
      this.next(); this.expect('OP', '[');
      const elements = [];
      while (!(this.peek().type === 'OP' && this.peek().value === ']')) {
        elements.push(this.expression());
        if (this.peek().type === 'OP' && this.peek().value === ',') this.next();
      }
      this.expect('OP', ']'); return { type: 'Array', elements };
    }

    if (t.type === 'NOT') {
      this.next(); const right = this.factor(); return { type: 'Unary', op: 'dudu', right };
    }

    if (t.type === 'IDENT') {
      this.next();
      if (this.peek().type === 'OP' && this.peek().value === '(') {
        this.next(); const args = [];
        while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
          args.push(this.expression());
          if (this.peek().type === 'OP' && this.peek().value === ',') this.next();
        }
        this.expect('OP', ')'); return { type: 'Call', name: t.value, args };
      }
      if (this.peek().type === 'OP' && this.peek().value === '=') {
        this.next(); const value = this.expression(); return { type: 'Assign', name: t.value, value };
      }
      return { type: 'Ident', name: t.value };
    }

    if (t.type === 'OP' && t.value === '(') {
      this.next(); const expr = this.expression(); this.expect('OP', ')'); return expr;
    }
    throw new Error(`Ekspresi ora valid: ${JSON.stringify(t)}`);
  }
}
module.exports = { Parser };