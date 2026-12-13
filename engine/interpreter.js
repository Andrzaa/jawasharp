// interpreter.js
class ReturnSignal { constructor(v) { this.value = v; } }
class BoomSignal   { constructor(v) { this.value = v; } }
class BreakSignal  {}
class ContinueSignal {}

const WARNA = { reset: "\x1b[0m", abang: "\x1b[31m", ijo: "\x1b[32m", kuning: "\x1b[33m", biru: "\x1b[34m", ungu: "\x1b[35m", cyan: "\x1b[36m", putih: "\x1b[37m" };

class Interpreter {
  constructor() {
    this.globals = {
      'warna': (teks, warna) => { const kode = WARNA[warna] || WARNA.putih; return `${kode}${teks}${WARNA.reset}`; },
      'takon': (pertanyaan) => {
        const readline = require('readline');
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        return new Promise((resolve) => { rl.question(pertanyaan, (jawaban) => { rl.close(); resolve(jawaban); }); });
      },
      'dowo': (arr) => arr.length,
      'tambah': (arr, item) => { arr.push(item); return arr; },
      'ganjil': (n) => n % 2 !== 0,
      'genep': (n) => n % 2 === 0,
    };
  }

  async run(ast) { await this.execBlock(ast.body, this.globals); }
  async execBlock(body, scope) { for (const stmt of body) await this.exec(stmt, scope); }

  async exec(node, scope) {
    switch (node.type) {
      case 'VarDecl': scope[node.name] = await this.eval(node.value, scope); return;
      case 'Print': {
        const val = await this.eval(node.value, scope); let out = val;
        if (typeof val === 'number') out = `${WARNA.kuning}${val}${WARNA.reset}`;
        else if (typeof val === 'string') out = `${WARNA.ijo}${val}${WARNA.reset}`;
        else if (typeof val === 'boolean') out = `${WARNA.biru}${val}${WARNA.reset}`;
        console.log(out); return;
      }
      case 'Alert': { const val = await this.eval(node.value, scope); console.log(`${WARNA.cyan}📢 WARA: ${val}${WARNA.reset}`); return; }
      case 'For': {
        const local = Object.create(scope); await this.exec(node.init, local);
        while (this.truthy(await this.eval(node.cond, local))) {
          try { await this.execBlock(node.body, local); } 
          catch (e) { if (e instanceof BreakSignal) break; if (e instanceof ContinueSignal) { } else throw e; }
          await this.eval(node.step, local);
        }
        return;
      }
      case 'ForIn': {
        const arr = scope[node.array] || await this.eval({type: 'Ident', name: node.array}, scope);
        for (const item of arr) {
          const local = Object.create(scope); local[node.iterator] = item;
          try { await this.execBlock(node.body, local); } 
          catch (e) { if (e instanceof BreakSignal) break; if (e instanceof ContinueSignal) continue; throw e; }
        }
        return;
      }
      case 'Break': throw new BreakSignal();
      case 'Continue': throw new ContinueSignal();
      case 'If':
        if (this.truthy(await this.eval(node.cond, scope))) await this.execBlock(node.body, scope);
        else if (node.elseBody) await this.execBlock(node.elseBody, scope);
        return;
      case 'While':
        while (this.truthy(await this.eval(node.cond, scope))) {
          try { await this.execBlock(node.body, scope); } 
          catch (e) { if (e instanceof BreakSignal) break; if (e instanceof ContinueSignal) continue; throw e; }
        }
        return;
      case 'FuncDecl': {
        const params = node.params, body = node.body, self = this;
        scope[node.name] = async function (...args) {
          const local = Object.create(scope); params.forEach((p, i) => local[p] = args[i]);
          try { await self.execBlock(body, local); } catch (e) { if (e instanceof ReturnSignal) return e.value; throw e; }
        };
        return;
      }
      case 'Return': throw new ReturnSignal(await this.eval(node.value, scope));
      case 'Boom': throw new BoomSignal(await this.eval(node.value, scope));
      case 'ExprStmt': await this.eval(node.expr, scope); return;
    }
    throw new Error(`Statement ora dikenal: ${node.type}`);
  }

  async eval(node, scope) {
    switch (node.type) {
      case 'Number': case 'String': case 'Bool': return node.value;
      case 'Ident': if (node.name in scope) return scope[node.name]; throw new Error(`Variabel '${node.name}' ora ono, jancok!`);
      case 'Assign': { const v = await this.eval(node.value, scope); scope[node.name] = v; return v; }
      case 'Unary': { const r = await this.eval(node.right, scope); return !r; }
      case 'Binary': {
        const l = await this.eval(node.left, scope), r = await this.eval(node.right, scope);
        switch (node.op) {
          case '+': return l + r; case '-': return l - r; case '*': return l * r; case '/': return l / r;
          case '==': return l === r; case '!=': return l !== r; case '<': return l < r; case '>': return l > r;
          case '<=': return l <= r; case '>=': return l >= r; case 'lan': return l && r; case 'utawa': return l || r;
        }
      }
      case 'Array': { const arr = []; for (const el of node.elements) arr.push(await this.eval(el, scope)); return arr; }
      case 'Call': {
        const fn = scope[node.name];
        if (typeof fn !== 'function') throw new Error(`'${node.name}' dudu fungsi, jancok!`);
        const args = await Promise.all(node.args.map(a => this.eval(a, scope)));
        return await fn(...args);
      }
    }
    throw new Error(`Ekspresi ora dikenal: ${node.type}`);
  }
  truthy(v) { return !!(v && v !== 0 && v !== ''); }
}
module.exports = { Interpreter };