// PineLite — a deliberately small, safe subset of Pine Script used by the
// Pine Lab. It supports series arithmetic, ta.* indicators, inputs, plot,
// hline and plotshape. It is not a Pine interpreter and never executes
// arbitrary JavaScript.
//
// Supported examples:
//   //@version=6
//   indicator("EMA trend", overlay=true)
//   fast = ta.ema(close, 21)
//   slow = ta.ema(close, 55)
//   plot(fast, title="Fast", color=#d4af37)
//   plot(slow, title="Slow", color=#1e90ff)
//   plotshape(ta.crossover(fast, slow), title="Buy", color=#0ecb81)
//
// Also: ta.sma, ta.rsi, ta.atr, ta.crossover, ta.crossunder, ta.highest,
// ta.lowest, math.abs/round/sqrt/min/max/pow, nz, input.int/float/bool/source,
// and close[1] history references.

const RESERVED = new Set([
  'this', 'window', 'globalThis', 'document', 'eval', 'Function', 'fetch',
  'import', 'process', 'require', 'module', 'constructor', '__proto__',
]);

function tokenize(source) {
  const tokens = [];
  const re = /\s*(?:([0-9]*\.?[0-9]+)|("(?:[^"\\]|\\.)*")|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)?)|(>=|<=|==|!=|>|<|\+|-|\*|\/|%|\?|:|\(|\)|\[|\]|,))/g;
  let last = 0;
  let match;
  while ((match = re.exec(source))) {
    if (match.index !== last) throw new Error(`Unexpected character near "${source.slice(last, match.index + 1).trim()}"`);
    last = re.lastIndex;
    if (match[1] != null) tokens.push({ type: 'number', value: Number(match[1]) });
    else if (match[2] != null) tokens.push({ type: 'string', value: match[2].slice(1, -1) });
    else if (match[3] != null) tokens.push({ type: 'name', value: match[3] });
    else tokens.push({ type: 'op', value: match[4] });
  }
  if (source.slice(last).trim()) throw new Error(`Unexpected character near "${source.slice(last).trim()}"`);
  return tokens;
}

function seriesLength(values, fallback = 0) {
  return Array.isArray(values) ? values.length : fallback;
}

function isSeries(value) {
  return Array.isArray(value);
}

function toSeries(value, length) {
  if (Array.isArray(value)) return value;
  return Array.from({ length }, () => value);
}

function lastNumber(value, fallback = null) {
  if (Array.isArray(value)) {
    for (let i = value.length - 1; i >= 0; i -= 1) {
      if (Number.isFinite(value[i])) return value[i];
    }
    return fallback;
  }
  return Number.isFinite(value) ? value : fallback;
}

function mapBinary(a, b, fn, length) {
  if (isSeries(a) || isSeries(b)) {
    const n = Math.max(seriesLength(a, length), seriesLength(b, length), length);
    const out = Array.from({ length: n }, () => null);
    for (let i = 0; i < n; i += 1) {
      const av = isSeries(a) ? a[i] : a;
      const bv = isSeries(b) ? b[i] : b;
      out[i] = av == null || bv == null ? null : fn(av, bv);
    }
    return out;
  }
  if (a == null || b == null) return null;
  return fn(a, b);
}

function mapUnary(a, fn, length) {
  if (isSeries(a)) {
    return a.map((value) => value == null ? null : fn(value));
  }
  return a == null ? null : fn(a);
}

function nz(value, fallback = 0) {
  if (isSeries(value)) return value.map((item) => item == null ? fallback : item);
  return value == null ? fallback : value;
}

function shiftSeries(value, shift, length) {
  if (!isSeries(value)) return value;
  return Array.from({ length: value.length }, (_, i) => i - shift >= 0 ? value[i - shift] : null);
}

function sma(src, length) {
  const values = toSeries(src, length);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  const out = Array.from({ length: values.length }, () => null);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (Number.isFinite(value)) { sum += value; count += 1; }
    if (i >= n) {
      const old = values[i - n];
      if (Number.isFinite(old)) { sum -= old; count -= 1; }
    }
    if (i >= n - 1 && count === n) out[i] = sum / n;
  }
  return out;
}

function ema(src, length) {
  const values = toSeries(src, length);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  const alpha = 2 / (n + 1);
  const out = Array.from({ length: values.length }, () => null);
  let prev = null;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (!Number.isFinite(value)) continue;
    if (i === n - 1) {
      const seed = values.slice(0, n);
      if (seed.every(Number.isFinite)) {
        prev = seed.reduce((a, b) => a + b, 0) / n;
        out[i] = prev;
      }
    } else if (prev != null) {
      prev = value * alpha + prev * (1 - alpha);
      out[i] = prev;
    }
  }
  return out;
}

function rma(src, length) {
  const values = toSeries(src, length);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  const out = Array.from({ length: values.length }, () => null);
  let prev = null;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (!Number.isFinite(value)) continue;
    if (i === n - 1) {
      const seed = values.slice(0, n);
      if (seed.every(Number.isFinite)) {
        prev = seed.reduce((a, b) => a + b, 0) / n;
        out[i] = prev;
      }
    } else if (prev != null) {
      prev = (prev * (n - 1) + value) / n;
      out[i] = prev;
    }
  }
  return out;
}

function rsi(src, length) {
  const values = toSeries(src);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  const out = Array.from({ length: values.length }, () => null);
  if (values.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i += 1) {
    if (!Number.isFinite(values[i]) || !Number.isFinite(values[i - 1])) return out;
    const diff = values[i] - values[i - 1];
    gain += Math.max(diff, 0);
    loss += Math.max(-diff, 0);
  }
  let avgGain = gain / n;
  let avgLoss = loss / n;
  const valueAt = (i) => avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out[n] = valueAt(n);
  for (let i = n + 1; i < values.length; i += 1) {
    if (!Number.isFinite(values[i]) || !Number.isFinite(values[i - 1])) continue;
    const diff = values[i] - values[i - 1];
    avgGain = (avgGain * (n - 1) + Math.max(diff, 0)) / n;
    avgLoss = (avgLoss * (n - 1) + Math.max(-diff, 0)) / n;
    out[i] = valueAt(i);
  }
  return out;
}

function atr(length, context) {
  const { high, low, close } = context;
  const tr = Array.from({ length: context.length }, (_, i) => {
    if (i === 0) return Math.abs(high[i] - low[i]);
    return Math.max(
      Math.abs(high[i] - low[i]),
      Math.abs(high[i] - close[i - 1]),
      Math.abs(low[i] - close[i - 1]),
    );
  });
  return rma(tr, length);
}

function highest(src, length) {
  const values = toSeries(src);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  return values.map((_, i) => {
    if (i < n - 1) return null;
    const window = values.slice(i - n + 1, i + 1);
    return window.every(Number.isFinite) ? Math.max(...window) : null;
  });
}

function lowest(src, length) {
  const values = toSeries(src);
  const n = Math.max(1, Math.round(lastNumber(length, 1) || 1));
  return values.map((_, i) => {
    if (i < n - 1) return null;
    const window = values.slice(i - n + 1, i + 1);
    return window.every(Number.isFinite) ? Math.min(...window) : null;
  });
}

function crossover(a, b, context) {
  const length = context.length;
  return Array.from({ length }, (_, i) => {
    if (i === 0) return false;
    const a0 = isSeries(a) ? a[i - 1] : a;
    const b0 = isSeries(b) ? b[i - 1] : b;
    const a1 = isSeries(a) ? a[i] : a;
    const b1 = isSeries(b) ? b[i] : b;
    return a0 != null && b0 != null && a1 != null && b1 != null && a0 <= b0 && a1 > b1;
  });
}

function crossunder(a, b, context) {
  const length = context.length;
  return Array.from({ length }, (_, i) => {
    if (i === 0) return false;
    const a0 = isSeries(a) ? a[i - 1] : a;
    const b0 = isSeries(b) ? b[i - 1] : b;
    const a1 = isSeries(a) ? a[i] : a;
    const b1 = isSeries(b) ? b[i] : b;
    return a0 != null && b0 != null && a1 != null && b1 != null && a0 >= b0 && a1 < b1;
  });
}

class Parser {
  constructor(tokens, scope, context) {
    this.tokens = tokens;
    this.pos = 0;
    this.scope = scope;
    this.context = context;
  }

  peek() { return this.tokens[this.pos]; }
  next() { return this.tokens[this.pos++]; }
  match(value) {
    const token = this.peek();
    if (token && token.value === value) { this.pos += 1; return true; }
    return false;
  }
  expect(value) {
    const token = this.next();
    if (!token || token.value !== value) throw new Error(`Expected "${value}"`);
    return token;
  }

  parse() {
    const value = this.parseTernary();
    if (this.peek()) throw new Error(`Unexpected token "${this.peek().value}"`);
    return value;
  }

  parseTernary() {
    const condition = this.parseOr();
    if (this.match('?')) {
      const yes = this.parseTernary();
      this.expect(':');
      const no = this.parseTernary();
      return mapTernary(condition, yes, no, this.context.length);
    }
    return condition;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.peek()?.value === 'or') {
      this.next();
      const right = this.parseAnd();
      left = mapBinary(left, right, (a, b) => Boolean(a) || Boolean(b), this.context.length);
    }
    return left;
  }

  parseAnd() {
    let left = this.parseComparison();
    while (this.peek()?.value === 'and') {
      this.next();
      const right = this.parseComparison();
      left = mapBinary(left, right, (a, b) => Boolean(a) && Boolean(b), this.context.length);
    }
    return left;
  }

  parseComparison() {
    let left = this.parseAdd();
    while (['>', '<', '>=', '<=', '==', '!='].includes(this.peek()?.value)) {
      const op = this.next().value;
      const right = this.parseAdd();
      const fn = {
        '>': (a, b) => a > b, '<': (a, b) => a < b, '>=': (a, b) => a >= b,
        '<=': (a, b) => a <= b, '==': (a, b) => a === b, '!=': (a, b) => a !== b,
      }[op];
      left = mapBinary(left, right, fn, this.context.length);
    }
    return left;
  }

  parseAdd() {
    let left = this.parseMul();
    while (['+', '-'].includes(this.peek()?.value)) {
      const op = this.next().value;
      const right = this.parseMul();
      left = mapBinary(left, right, op === '+' ? (a, b) => a + b : (a, b) => a - b, this.context.length);
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (['*', '/', '%'].includes(this.peek()?.value)) {
      const op = this.next().value;
      const right = this.parseUnary();
      const fn = op === '*' ? (a, b) => a * b : op === '/' ? (a, b) => b === 0 ? null : a / b : (a, b) => b === 0 ? null : a % b;
      left = mapBinary(left, right, fn, this.context.length);
    }
    return left;
  }

  parseUnary() {
    if (this.match('-')) return mapUnary(this.parseUnary(), (v) => -v, this.context.length);
    if (this.match('+')) return this.parseUnary();
    if (this.peek()?.value === 'not') { this.next(); return mapUnary(this.parseUnary(), (v) => !v, this.context.length); }
    return this.parsePostfix();
  }

  parsePostfix() {
    let value = this.parsePrimary();
    while (this.match('[')) {
      const shift = this.next();
      if (!shift || shift.type !== 'number') throw new Error('History reference needs a number, e.g. close[1]');
      this.expect(']');
      value = shiftSeries(value, shift.value, this.context.length);
    }
    return value;
  }

  parsePrimary() {
    const token = this.next();
    if (!token) throw new Error('Unexpected end of expression');
    if (token.type === 'number' || token.type === 'string') return token.value;
    if (token.value === '(') {
      const value = this.parseTernary();
      this.expect(')');
      return value;
    }
    if (token.type === 'name') {
      if (RESERVED.has(token.value)) throw new Error(`Identifier "${token.value}" is not allowed`);
      if (token.value === 'true') return true;
      if (token.value === 'false') return false;
      if (token.value === 'na') return null;
      if (this.match('(')) {
        const args = [];
        if (!this.match(')')) {
          do { args.push(this.parseTernary()); } while (this.match(','));
          this.expect(')');
        }
        return this.call(token.value, args);
      }
      if (Object.prototype.hasOwnProperty.call(this.scope, token.value)) return this.scope[token.value];
      throw new Error(`Unknown identifier "${token.value}"`);
    }
    throw new Error(`Unexpected token "${token.value}"`);
  }

  call(name, args) {
    const length = this.context.length;
    switch (name) {
      case 'ta.sma': return sma(args[0], args[1]);
      case 'ta.ema': return ema(args[0], args[1]);
      case 'ta.rsi': return rsi(args[0], args[1]);
      case 'ta.atr': return atr(args[0], this.context);
      case 'ta.crossover': return crossover(args[0], args[1], this.context);
      case 'ta.crossunder': return crossunder(args[0], args[1], this.context);
      case 'ta.highest': return highest(args[0], args[1]);
      case 'ta.lowest': return lowest(args[0], args[1]);
      case 'math.abs': return mapUnary(args[0], Math.abs, length);
      case 'math.round': return mapUnary(args[0], Math.round, length);
      case 'math.sqrt': return mapUnary(args[0], (v) => v < 0 ? null : Math.sqrt(v), length);
      case 'math.max': return mapBinary(args[0], args[1], Math.max, length);
      case 'math.min': return mapBinary(args[0], args[1], Math.min, length);
      case 'math.pow': return mapBinary(args[0], args[1], Math.pow, length);
      case 'nz': return nz(args[0], args[1] ?? 0);
      case 'input.int':
      case 'input.float': return args[0];
      case 'input.bool': return args[0];
      case 'input.source': return args[0];
      default: throw new Error(`Unsupported function "${name}"`);
    }
  }
}

function mapTernary(condition, yes, no, length) {
  const series = isSeries(condition) || isSeries(yes) || isSeries(no);
  if (!series) return condition ? yes : no;
  return Array.from({ length }, (_, i) => {
    const c = isSeries(condition) ? condition[i] : condition;
    const y = isSeries(yes) ? yes[i] : yes;
    const n = isSeries(no) ? no[i] : no;
    return c ? y : n;
  });
}

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quote = false;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && text[i - 1] !== '\\') quote = !quote;
    if (quote) continue;
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts;
}

function option(args, key) {
  const pattern = new RegExp(`${key}\\s*=\\s*("([^"]*)"|#[0-9a-fA-F]{3,8}|[A-Za-z0-9_.-]+)`);
  for (const arg of args) {
    const match = arg.match(pattern);
    if (match) return match[2] ?? match[1];
  }
  return null;
}

function colorOf(args) {
  for (const arg of args) {
    const match = arg.match(/#[0-9a-fA-F]{3,8}/);
    if (match) return match[0];
  }
  return null;
}

function compileExpression(source, scope, context) {
  const parser = new Parser(tokenize(source), scope, context);
  return parser.parse();
}

export function evaluatePine(source, candles) {
  if (!Array.isArray(candles) || !candles.length) throw new Error('No candles loaded yet.');
  const length = candles.length;
  const context = {
    length,
    open: candles.map((c) => Number(c.open)),
    high: candles.map((c) => Number(c.high)),
    low: candles.map((c) => Number(c.low)),
    close: candles.map((c) => Number(c.close)),
    volume: candles.map((c) => Number(c.volume)),
  };
  const scope = {
    open: context.open,
    high: context.high,
    low: context.low,
    close: context.close,
    volume: context.volume,
    bar_index: Array.from({ length }, (_, i) => i),
    time: candles.map((c) => c.time),
  };
  const variables = {};
  const plots = [];
  const hlines = [];
  const shapes = [];
  let title = 'Untitled script';
  let overlay = true;

  const lines = String(source || '').split(/\r?\n/);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const raw = lines[lineIndex];
    const line = raw.replace(/\/\/.*$/, '').trim();
    if (!line || line.startsWith('//@')) continue;
    try {
      const indicatorMatch = line.match(/^indicator\s*\((.*)\)$/);
      if (indicatorMatch) {
        const args = splitTopLevel(indicatorMatch[1]);
        title = option(args, 'title') || (args[0]?.match(/"([^"]*)"/)?.[1]) || 'Untitled script';
        const overlayValue = option(args, 'overlay');
        overlay = overlayValue === null ? true : overlayValue === 'true';
        continue;
      }
      if (/^strategy\s*\(/.test(line)) {
        const args = splitTopLevel(line.replace(/^strategy\s*\(|\)$/g, ''));
        title = option(args, 'title') || title;
        const overlayValue = option(args, 'overlay');
        overlay = overlayValue === null ? true : overlayValue === 'true';
        continue;
      }
      if (/^strategy\.(entry|exit|close)/.test(line)) {
        throw new Error('strategy.* orders are outside the PineLite subset — use plotshape for signals');
      }
      const plotMatch = line.match(/^plot\s*\((.*)\)$/);
      if (plotMatch) {
        const args = splitTopLevel(plotMatch[1]);
        const values = compileExpression(args[0], { ...scope, ...variables }, context);
        plots.push({
          title: option(args, 'title') || `Plot ${plots.length + 1}`,
          color: colorOf(args) || ['#d4af37', '#1e90ff', '#0ecb81', '#f6465d', '#f0b90b'][plots.length % 5],
          width: Number(option(args, 'linewidth')) || 1.6,
          values,
        });
        continue;
      }
      const hlineMatch = line.match(/^hline\s*\((.*)\)$/);
      if (hlineMatch) {
        const args = splitTopLevel(hlineMatch[1]);
        const value = compileExpression(args[0], { ...scope, ...variables }, context);
        hlines.push({ value: lastNumber(value, 0), color: colorOf(args) || '#5e6673' });
        continue;
      }
      const shapeMatch = line.match(/^plotshape\s*\((.*)\)$/);
      if (shapeMatch) {
        const args = splitTopLevel(shapeMatch[1]);
        const values = compileExpression(args[0], { ...scope, ...variables }, context);
        shapes.push({
          title: option(args, 'title') || `Signal ${shapes.length + 1}`,
          color: colorOf(args) || '#0ecb81',
          values,
        });
        continue;
      }
      if (/^(var|varip)\s+/.test(line)) {
        // The subset has no mutable state; allow a declaration shape but treat
        // it as a normal assignment after the keyword.
        const assignment = line.replace(/^(var|varip)\s+/, '');
        const match = assignment.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
        if (!match) throw new Error('Unsupported var declaration');
        variables[match[1]] = compileExpression(match[2], { ...scope, ...variables }, context);
        continue;
      }
      const assignment = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
      if (assignment) {
        variables[assignment[1]] = compileExpression(assignment[2], { ...scope, ...variables }, context);
        continue;
      }
      throw new Error('Unsupported statement');
    } catch (err) {
      const error = new Error(`Line ${lineIndex + 1}: ${err.message}`);
      error.line = lineIndex + 1;
      throw error;
    }
  }

  if (!plots.length && !shapes.length && !hlines.length) {
    throw new Error('Script has no plot, hline or plotshape output.');
  }

  return { title, overlay, plots, hlines, shapes, variables, length };
}

export function seriesAt(values, index) {
  if (!Array.isArray(values)) return values;
  const value = values[index];
  return Number.isFinite(value) ? value : null;
}
