// Leaves out comments and indentation when the page is built (they cost parse time on a phone); strings, templates and regular expressions stay untouched.
// node tools/strip.mjs checks the result against the comment positions a real JavaScript parser finds.
export function strip(s) {
  const n = s.length, out = []; let i = 0, from = 0, prev = '', word = ''; const tpl = [];            // tpl: brace depth of every open ${ … }
  const RE = /[({[,;=:?!&|+\-*%~^<>]/, KW = /^(return|typeof|case|in|of|delete|void|throw|new|do|else|yield|await)$/;
  const cut = (a, b) => { out.push(s.slice(from, a)); from = b; };
  const str = q => { for (i++; i < n && s[i] !== q; i++) if (s[i] === '\\') i++; i++; }, template = () => { for (i++; i < n; i++) { if (s[i] === '\\') { i++; continue; } if (s[i] === '`') { i++; return; } if (s[i] === '$' && s[i + 1] === '{') { i += 2; tpl.push(0); return 1; } } };
  while (i < n) {
    const c = s[i];
    if (c === '\n') { let j = i + 1; while (s[j] === ' ' || s[j] === '\t' || s[j] === '\n' || s[j] === '\r') j++; if (j > i + 1) cut(i + 1, j); i = j; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && s[i + 1] === '/') { let j = s.indexOf('\n', i); if (j < 0) j = n; let a = i; while (a > from && (s[a - 1] === ' ' || s[a - 1] === '\t')) a--; cut(a, j); i = j; continue; }
    if (c === '/' && s[i + 1] === '*') { const j = s.indexOf('*/', i) + 2, nl = s.slice(i, j).includes('\n'); cut(i, j); out.push(nl ? '\n' : ' '); i = j; continue; }
    if (c === "'" || c === '"') { str(c); prev = 'a'; word = ''; continue; }
    if (c === '`') { prev = template() ? '{' : 'a'; word = ''; continue; }
    if (c === '/' && (!prev || RE.test(prev) || prev === 'a' && KW.test(word) || prev === '}' )) { let k = 0; for (i++; i < n && (s[i] !== '/' || k); i++) { if (s[i] === '\\') i++; else if (s[i] === '[') k = 1; else if (s[i] === ']') k = 0; } i++; while (/[a-z]/.test(s[i])) i++; prev = 'a'; word = ''; continue; }
    if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(s[j])) j++; word = s.slice(i, j); if (s[i - 1] === '.') word = ''; prev = 'a'; i = j; continue; }
    if (tpl.length) { if (c === '{') tpl[tpl.length - 1]++; else if (c === '}') { if (!tpl[tpl.length - 1]) { tpl.pop(); prev = template() ? '{' : 'a'; word = ''; continue; } tpl[tpl.length - 1]--; } }
    prev = c; word = ''; i++;
  }
  cut(n, n); return out.join('');
}
if (process.argv[1] && process.argv[1].endsWith('strip.mjs')) {
  const { FILES } = await import('../build.mjs?check'), fs = await import('fs'), path = await import('path'), { createRequire } = await import('module'), { ROOT } = await import('./load.mjs'); let acorn;
  try { acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { console.log('run with: node --expose-internals tools/strip.mjs'); process.exit(1); }
  let bad = 0, a = 0, b = 0; const toks = s => { const o = [], T = acorn.tokenizer(s, { ecmaVersion: 'latest' }); try { for (const t of T) o.push(t.type.label + '|' + (t.value && t.value.pattern !== undefined ? t.value.pattern + '/' + t.value.flags : t.value)); } catch (e) { o.push('ERR ' + e.message); } return o; };
  for (const f of FILES) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'), t = strip(s), A = toks(s), B = toks(t), k = A.findIndex((v, i) => v !== B[i]); a += s.length; b += t.length; if (k >= 0 || A.length !== B.length) { bad++; console.log('DIFFERENT', f, 'token', k, String(A[k]).slice(0, 80), '→', String(B[k]).slice(0, 80)); } }
  console.log(`${FILES.length} files, ${(a / 1024).toFixed(0)} → ${(b / 1024).toFixed(0)} KB, ${bad ? bad + ' DIFFERENT' : 'the same tokens in every file'}`); process.exit(bad ? 1 : 0);
}
