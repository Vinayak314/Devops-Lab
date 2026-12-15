/* DevOps Lab — core: content registry, parsers, checkers, helpers. */
(function () {
  'use strict';

  const LAB = (window.LAB = { modules: [], exercises: {}, lessons: [] });

  /* ---------- text helpers for content authors ---------- */

  // Remove the common indentation from a template string so content files can stay indented.
  LAB.T = function (s) {
    s = String(s).replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '');
    const lines = s.split('\n');
    const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length);
    const ind = indents.length ? Math.min(...indents) : 0;
    return lines.map((l) => l.slice(ind)).join('\n') + '\n';
  };

  LAB.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // A highlighted code block for theory text.
  LAB.C = function (lang, s) {
    const body = LAB.T(s).replace(/\n$/, '');
    return `<pre class="code" data-lang="${lang}"><code>${LAB.highlight(lang, body)}</code></pre>`;
  };

  /* ---------- tiny syntax highlighter (theory blocks only) ---------- */

  LAB.highlight = function (lang, code) {
    const esc = LAB.esc;
    const lines = code.split('\n');
    if (lang === 'yaml' || lang === 'json') {
      return lines
        .map((line) => {
          // split off a comment (# preceded by start or whitespace, not inside quotes — good enough)
          let com = '';
          const m = line.match(/(^|\s)(#.*)$/);
          if (m && !/["'][^"']*#/.test(line.slice(0, m.index + m[1].length + 1))) {
            com = m[2];
            line = line.slice(0, line.length - com.length);
          }
          let out = esc(line).replace(
            /^(\s*(?:-\s+)?)([\w.\-\/"'$<{}]+?)(:)(?=\s|$)/,
            (all, pre, key, colon) => `${pre}<span class="hl-key">${key}</span>${colon}`
          );
          out = out.replace(/(&quot;[^&]*?&quot;|'[^']*')/g, '<span class="hl-str">$1</span>');
          out = out.replace(/(:\s+|-\s+)(-?\d+(?:\.\d+)?|true|false|null)(\s*)$/g, '$1<span class="hl-num">$2</span>$3');
          return out + (com ? `<span class="hl-com">${esc(com)}</span>` : '');
        })
        .join('\n');
    }
    if (lang === 'dockerfile') {
      return lines
        .map((line) => {
          if (/^\s*#/.test(line)) return `<span class="hl-com">${esc(line)}</span>`;
          return esc(line).replace(/^(\s*)([A-Za-z]+)(\s|$)/, (a, s, kw, e) =>
            /^(FROM|RUN|CMD|COPY|ADD|WORKDIR|ENV|ARG|EXPOSE|USER|ENTRYPOINT|LABEL|VOLUME|HEALTHCHECK|SHELL|STOPSIGNAL|ONBUILD)$/i.test(kw)
              ? `${s}<span class="hl-kw">${kw}</span>${e}`
              : a
          );
        })
        .join('\n');
    }
    if (lang === 'bash' || lang === 'shell' || lang === 'text') {
      return lines
        .map((line) => {
          if (/^\s*#/.test(line)) return `<span class="hl-com">${esc(line)}</span>`;
          if (lang === 'bash' && /^\$ /.test(line)) return `<span class="hl-num">$</span>${esc(line.slice(1))}`;
          return esc(line);
        })
        .join('\n');
    }
    return esc(code);
  };

  /* ---------- registry ---------- */

  LAB.addModule = function (mod) {
    mod.index = LAB.modules.length + 1;
    LAB.modules.push(mod);
    mod.lessons.forEach((lesson) => {
      lesson.module = mod;
      LAB.lessons.push(lesson);
      (lesson.exercises || []).forEach((ex) => {
        if (LAB.exercises[ex.id]) console.error('Duplicate exercise id', ex.id);
        ex.lesson = lesson;
        LAB.exercises[ex.id] = ex;
        if (ex.kind === 'code') prepareCodeExercise(ex);
      });
    });
  };

  function prepareCodeExercise(ex) {
    ex.checks = ex.checks || [];
    if (ex.starter !== undefined) ex.starter = LAB.T(ex.starter);
    if (ex.solution !== undefined) ex.solution = LAB.T(ex.solution);
    if (ex.expect !== undefined) {
      ex.checks.unshift({
        label: 'The YAML parses to exactly the expected data',
        test: (c) => {
          const got = ex.multiDoc ? c.docs : c.obj;
          const d = LAB.diff(ex.expect, got);
          return d === null ? true : d;
        },
      });
    }
  }

  /* ---------- parsers ---------- */

  LAB.parseYaml = function (text) {
    try {
      const docs = window.jsyaml.loadAll(text).filter((d) => d !== null && d !== undefined);
      return { ok: true, docs };
    } catch (e) {
      return {
        ok: false,
        line: e.mark ? e.mark.line + 1 : null,
        column: e.mark ? e.mark.column + 1 : null,
        message: e.reason || e.message,
        full: e.message,
      };
    }
  };

  // Turns a Dockerfile into [{cmd, args, line}]. Handles comments and "\" line continuations.
  LAB.parseDockerfile = function (text) {
    const lines = text.split(/\r?\n/);
    const out = [];
    let buf = '';
    let start = 0;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!buf) {
        if (!l.trim() || /^\s*#/.test(l)) continue;
        start = i + 1;
      } else if (/^\s*#/.test(l)) {
        continue; // comment line inside a continuation
      }
      if (/\\\s*$/.test(l)) {
        buf += l.replace(/\\\s*$/, ' ');
        continue;
      }
      buf += l;
      push();
    }
    if (buf) push();
    function push() {
      const m = buf.trim().match(/^([A-Za-z]+)\s*([\s\S]*)$/);
      if (m) out.push({ cmd: m[1].toUpperCase(), args: m[2].replace(/\s+/g, ' ').trim(), line: start });
      buf = '';
    }
    return out;
  };

  /* ---------- a tiny ShellCheck-style linter for bash scripts ---------- */

  // Returns [{line, level: 'warn'|'info', kind, msg}]
  LAB.bashLint = function (text) {
    const out = [];
    const lines = text.split(/\r?\n/);
    const first = lines.findIndex((l) => l.trim());
    if (first < 0) return out;
    const shebang = /^#!\s*\/(usr\/)?bin\/(env\s+)?(ba)?sh\b/.test(lines[first]);
    if (!shebang) out.push({ line: first + 1, level: 'warn', kind: 'shebang', msg: 'First line should be a shebang, e.g. #!/usr/bin/env bash' });
    const strict = /^\s*set\s+-[a-z]*e[a-z]*(\s+-[a-z]*)*(\s+-o\s+pipefail)?/m.test(text);
    if (!strict) out.push({ line: null, level: 'info', kind: 'strict', msg: 'No `set -euo pipefail`, so the script keeps going after errors.' });

    lines.forEach((raw, i) => {
      const n = i + 1;
      if (i === first && shebang) return;
      if (/^\s*#/.test(raw)) return;
      if (/^\s*[A-Za-z_]\w*\s+=\s*\S/.test(raw) && !/^\s*(if|while|until|elif|\[|\[\[|test|echo|printf|local|export|declare)\b/.test(raw))
        out.push({ line: n, level: 'warn', kind: 'assign', msg: 'No spaces around = in an assignment: NAME="value"' });
      if (/`/.test(raw)) out.push({ line: n, level: 'info', kind: 'backtick', msg: 'Use $(...) instead of backticks.' });
      if (/(^|[\s;!])\[\s/.test(raw) && !/\[\[/.test(raw)) out.push({ line: n, level: 'info', kind: 'bracket', msg: 'In bash, prefer [[ ... ]] over [ ... ].' });
      if (/^\s*cd\s+/.test(raw) && !/\|\|/.test(raw) && !strict) out.push({ line: n, level: 'warn', kind: 'cd', msg: 'cd can fail. Use `cd dir || exit 1` (or set -e).' });

      // scan for unquoted expansions
      let sq = false, dq = false, br = 0, ar = 0;
      for (let j = 0; j < raw.length; j++) {
        const c = raw[j];
        if (sq) {
          if (c === "'") sq = false;
          continue;
        }
        if (c === '\\') {
          j++;
          continue;
        }
        if (!dq && c === "'") {
          sq = true;
          continue;
        }
        if (c === '"') {
          dq = !dq;
          continue;
        }
        if (dq) continue;
        if (c === '#' && (j === 0 || /\s/.test(raw[j - 1]))) break;
        if (raw.startsWith('[[', j)) { br++; j++; continue; }
        if (raw.startsWith(']]', j)) { br = Math.max(0, br - 1); j++; continue; }
        if (raw.startsWith('$((', j) || raw.startsWith('((', j)) { ar++; j += raw[j] === '$' ? 2 : 1; continue; }
        if (raw.startsWith('))', j) && ar) { ar--; j++; continue; }
        if (c === '$' && !br && !ar) {
          const m = raw.slice(j).match(/^\$(\{[^}]*\}|[A-Za-z_]\w*|[0-9@*])/);
          if (!m) continue;
          const before = raw.slice(0, j);
          const isAssign = /(^|[\s;])(?:local\s+|export\s+|readonly\s+|declare\s+(?:-\S+\s+)*)?[A-Za-z_]\w*=$/.test(before);
          const inCase = /^\s*case\s+$/.test(before);
          if (!isAssign && !inCase)
            out.push({ line: n, level: 'warn', kind: 'unquoted', msg: `Unquoted ${m[0]}: wrap it in double quotes ("${m[0]}") to prevent word splitting and globbing.` });
          j += m[0].length - 1;
        }
      }
    });
    return out;
  };

  /* ---------- deep diff with friendly messages ---------- */

  function typeOf(v) {
    if (v === null) return 'null';
    if (v === undefined) return 'missing';
    if (Array.isArray(v)) return 'list';
    if (v instanceof Date) return 'date';
    return typeof v === 'object' ? 'map' : typeof v;
  }
  const TYPE_NAMES = {
    string: 'string (text)', number: 'number', boolean: 'boolean', null: 'null (empty)',
    list: 'list', map: 'map (key/value pairs)', missing: 'nothing (missing)', date: 'date',
  };
  function show(v) {
    if (v === undefined) return '';
    if (v instanceof Date) return v.toISOString();
    const s = JSON.stringify(v);
    return s.length > 60 ? s.slice(0, 57) + '…' : s;
  }

  LAB.diff = function diff(exp, got, path) {
    const where = path ? `At \`${path}\`` : 'At the top level';
    const te = typeOf(exp), tg = typeOf(got);
    if (te !== tg) {
      const ev = te === 'list' || te === 'map' ? '' : ' ' + show(exp);
      const gv = tg === 'list' || tg === 'map' || tg === 'missing' ? '' : ' ' + show(got);
      let tip = '';
      if (te === 'string' && (tg === 'number' || tg === 'boolean')) tip = ' Tip: wrap it in quotes to keep it as text.';
      if (te === 'number' && tg === 'string') tip = ' Tip: remove the quotes so YAML reads it as a number.';
      if (te === 'boolean' && tg === 'string') tip = ' Tip: write true/false without quotes.';
      if (te === 'list' && tg === 'map') tip = ' Tip: list items start with "- ".';
      if (te === 'map' && tg === 'string') tip = ' Tip: check indentation and that there is a space after each colon.';
      return `${where}: expected ${TYPE_NAMES[te]}${ev}, but got ${TYPE_NAMES[tg] || tg}${gv}.${tip}`;
    }
    if (te === 'list') {
      if (exp.length !== got.length) return `${where}: expected a list of ${exp.length} item(s), but got ${got.length}.`;
      for (let i = 0; i < exp.length; i++) {
        const d = diff(exp[i], got[i], `${path || ''}[${i}]`);
        if (d) return d;
      }
      return null;
    }
    if (te === 'map') {
      const p = (k) => (path ? `${path}.${k}` : k);
      for (const k of Object.keys(exp)) {
        if (!(k in got)) {
          const near = Object.keys(got).find((g) => g.toLowerCase().replace(/[-_ ]/g, '') === k.toLowerCase().replace(/[-_ ]/g, ''));
          return `Missing key \`${p(k)}\`.` + (near ? ` (Found \`${near}\` — keys are exact, check spelling/case.)` : '');
        }
      }
      for (const k of Object.keys(got)) {
        if (!(k in exp)) return `Unexpected extra key \`${p(k)}\`. Check its indentation — it may be nested under the wrong parent.`;
      }
      for (const k of Object.keys(exp)) {
        const d = diff(exp[k], got[k], p(k));
        if (d) return d;
      }
      return null;
    }
    if (te === 'date') return exp.getTime() === got.getTime() ? null : `${where}: expected ${show(exp)}, got ${show(got)}.`;
    if (exp !== got) {
      if (te === 'string' && exp.replace(/\s+$/, '') === got.replace(/\s+$/, ''))
        return `${where}: the text matches except for trailing newlines/spaces. Check | vs |- (or > vs >-).`;
      return `${where}: expected ${show(exp)}, but got ${show(got)}.`;
    }
    return null;
  };

  /* ---------- running checks ---------- */

  LAB.buildCtx = function (ex, text) {
    const ctx = { text, ex };
    if (ex.lang === 'dockerfile') {
      ctx.ok = true;
      ctx.ins = LAB.parseDockerfile(text);
    } else if (ex.lang === 'bash') {
      ctx.ok = true;
      ctx.lint = LAB.bashLint(text);
      // code without full-line comments (shebang kept out too)
      ctx.code = text
        .split(/\r?\n/)
        .filter((l) => !/^\s*#/.test(l))
        .join('\n');
    } else {
      const r = LAB.parseYaml(text);
      ctx.ok = r.ok;
      ctx.parseError = r.ok ? null : r;
      ctx.docs = r.docs || [];
      ctx.obj = ctx.docs[0];
    }
    return ctx;
  };

  LAB.runChecks = function (ex, text) {
    const ctx = LAB.buildCtx(ex, text);
    if (!ctx.ok) {
      return {
        ctx,
        passed: false,
        results: ex.checks.map((c) => ({ label: c.label, pass: false, msg: 'Fix the syntax error first.' })),
      };
    }
    const results = ex.checks.map((c) => {
      let r;
      try {
        r = c.test(ctx, LAB.H);
      } catch (e) {
        r = false;
      }
      const pass = r === true;
      return { label: c.label, pass, msg: pass ? '' : typeof r === 'string' ? r : c.why || '' };
    });
    return { ctx, results, passed: results.length > 0 && results.every((r) => r.pass) };
  };

  // Command exercises: normalise whitespace, then test the accepted patterns.
  LAB.checkCommand = function (ex, input) {
    const cmd = String(input).trim().replace(/\s+/g, ' ').replace(/^\$\s*/, '');
    if (!cmd) return { pass: false, msg: 'Type a command first.' };
    for (const m of ex.mistakes || []) {
      if (m.re.test(cmd)) return { pass: false, msg: m.msg };
    }
    if ((ex.accept || []).some((re) => re.test(cmd))) return { pass: true, msg: '' };
    return { pass: false, msg: ex.fail || 'Not quite. Read the task again, or open the hint.' };
  };

  /* ---------- helpers used by checks and previews ---------- */

  const H = (LAB.H = {
    get(o, path) {
      return String(path)
        .split('.')
        .reduce((a, k) => (a == null ? undefined : a[k]), o);
    },
    arr(v) {
      return v == null ? [] : Array.isArray(v) ? v : [v];
    },
    isMap(v) {
      return v !== null && typeof v === 'object' && !Array.isArray(v);
    },

    /* images */
    imageOf(fromArgs) {
      // "--platform=x node:22 AS build" → "node:22"
      return String(fromArgs || '')
        .split(/\s+/)
        .filter((p) => !p.startsWith('--'))[0] || '';
    },
    pinned(img) {
      img = H.imageOf(img);
      if (!img) return false;
      if (img.includes('@sha256:')) return true;
      const last = img.split('/').pop();
      const i = last.indexOf(':');
      if (i < 0) return false;
      const tag = last.slice(i + 1);
      return !!tag && tag !== 'latest';
    },

    /* Dockerfile */
    ins(ctx, cmd) {
      return ctx.ins.filter((i) => i.cmd === cmd);
    },
    has(ctx, cmd, re) {
      return ctx.ins.some((i) => i.cmd === cmd && (!re || re.test(i.args)));
    },
    idx(ctx, cmd, re) {
      return ctx.ins.findIndex((i) => i.cmd === cmd && (!re || re.test(i.args)));
    },
    lastIdx(ctx, cmd, re) {
      let r = -1;
      ctx.ins.forEach((i, n) => {
        if (i.cmd === cmd && (!re || re.test(i.args))) r = n;
      });
      return r;
    },
    stages(ctx) {
      // split instructions by FROM
      const st = [];
      ctx.ins.forEach((i) => {
        if (i.cmd === 'FROM') {
          const m = i.args.match(/\s+AS\s+(\S+)/i);
          st.push({ from: i, image: H.imageOf(i.args), name: m ? m[1] : null, ins: [] });
        } else if (st.length) st[st.length - 1].ins.push(i);
      });
      return st;
    },
    execForm(args) {
      try {
        const a = JSON.parse(args);
        return Array.isArray(a) && a.length > 0 && a.every((x) => typeof x === 'string');
      } catch (e) {
        return false;
      }
    },

    /* Bash */
    shebangStrict(ctx) {
      const first = ctx.text.split(/\r?\n/).find((l) => l.trim()) || '';
      if (!/^#!\s*(\/usr\/bin\/env\s+bash|\/bin\/bash|\/usr\/bin\/bash)\s*$/.test(first)) return 'Line 1 must be #!/usr/bin/env bash (or #!/bin/bash).';
      return /^\s*set\s+-(?=[a-z]*e)(?=[a-z]*u)[a-z]*o\s+pipefail\s*$/m.test(ctx.code) || /^\s*set\s+-euo\s+pipefail/m.test(ctx.code) || 'Add `set -euo pipefail` right after the shebang.';
    },
    quotedOk(ctx) {
      const bad = (ctx.lint || []).filter((l) => l.kind === 'unquoted' || l.kind === 'assign');
      return bad.length ? bad.map((b) => `Line ${b.line}: ${b.msg}`).slice(0, 3).join(' ') : true;
    },
    sh(ctx, re) {
      return re.test(ctx.code);
    },

    /* Compose */
    services(ctx) {
      return (ctx.obj && H.isMap(ctx.obj.services) && ctx.obj.services) || {};
    },
    svc(ctx, name) {
      return H.services(ctx)[name];
    },
    ports(svc) {
      return H.arr(svc && svc.ports).map((p) =>
        H.isMap(p) ? `${p.host_ip ? p.host_ip + ':' : ''}${p.published != null ? p.published + ':' : ''}${p.target}` : String(p)
      );
    },
    env(svc) {
      const e = svc && svc.environment;
      if (!e) return {};
      if (Array.isArray(e))
        return Object.fromEntries(
          e.map((x) => {
            const s = String(x);
            const i = s.indexOf('=');
            return i < 0 ? [s, null] : [s.slice(0, i), s.slice(i + 1)];
          })
        );
      return e;
    },
    dependsOn(svc) {
      const d = svc && svc.depends_on;
      if (!d) return {};
      if (Array.isArray(d)) return Object.fromEntries(d.map((n) => [n, { condition: 'service_started' }]));
      return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v || { condition: 'service_started' }]));
    },
    volumeMounts(svc) {
      return H.arr(svc && svc.volumes).map((v) => (H.isMap(v) ? `${v.source || ''}:${v.target || ''}` : String(v)));
    },

    /* GitHub Actions */
    on(wf) {
      if (!wf) return {};
      let o = wf.on;
      if (o === undefined && wf.true !== undefined) o = wf.true; // YAML 1.1 parsers turn `on` into true
      if (typeof o === 'string') return { [o]: {} };
      if (Array.isArray(o)) return Object.fromEntries(o.map((e) => [e, {}]));
      if (!H.isMap(o)) return {};
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v || {}]));
    },
    jobs(wf) {
      return (wf && H.isMap(wf.jobs) && wf.jobs) || {};
    },
    steps(job) {
      return H.arr(job && job.steps).filter(Boolean);
    },
    uses(job, prefix) {
      return H.steps(job).find((s) => typeof s.uses === 'string' && s.uses.startsWith(prefix));
    },
    usesIdx(job, prefix) {
      return H.steps(job).findIndex((s) => typeof s.uses === 'string' && s.uses.startsWith(prefix));
    },
    runIdx(job, re) {
      return H.steps(job).findIndex((s) => typeof s.run === 'string' && re.test(s.run));
    },
    run(job, re) {
      return H.runIdx(job, re) >= 0;
    },
    needs(job) {
      return H.arr(job && job.needs);
    },
    anyJob(wf, pred) {
      return Object.entries(H.jobs(wf)).find(([n, j]) => pred(j, n));
    },
    globToRe(g) {
      const s = String(g)
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*\*/g, '\u0000')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '.')
        .replace(/\u0000/g, '.*');
      return new RegExp('^' + s + '$');
    },
    globMatch(list, value) {
      return H.arr(list).some((g) => H.globToRe(g).test(value));
    },

    /* Kubernetes */
    kind(ctx, k) {
      return ctx.docs.filter((d) => d && d.kind === k);
    },
    one(ctx, k) {
      return H.kind(ctx, k)[0];
    },
    podSpec(obj) {
      if (!obj) return undefined;
      if (obj.kind === 'Pod') return obj.spec;
      if (obj.kind === 'CronJob') return H.get(obj, 'spec.jobTemplate.spec.template.spec');
      return H.get(obj, 'spec.template.spec');
    },
    containers(obj) {
      return H.arr(H.get(H.podSpec(obj) || {}, 'containers'));
    },
    podLabels(obj) {
      if (!obj) return {};
      if (obj.kind === 'Pod') return H.get(obj, 'metadata.labels') || {};
      return H.get(obj, 'spec.template.metadata.labels') || {};
    },
    selects(selector, labels) {
      if (!H.isMap(selector) || !Object.keys(selector).length) return false;
      return Object.entries(selector).every(([k, v]) => labels && String(labels[k]) === String(v));
    },
  });

  /* ---------- progress storage (wrapped: storage may be blocked) ---------- */

  // Own key: every repo on one github.io account shares the same localStorage origin.
  const KEY = 'devopslab-share.v1';
  const blank = () => ({ done: {}, drafts: {}, attempts: {}, solvedOn: {}, name: '' });
  let state = blank();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = Object.assign(state, JSON.parse(raw));
  } catch (e) {
    /* private mode etc. */
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  }
  LAB.store = {
    isDone: (id) => !!state.done[id],
    setDone(id) {
      if (!state.done[id]) {
        state.done[id] = Date.now();
        state.solvedOn[id] = state.attempts[id] || 1;
        save();
      }
    },
    attempts: (id) => state.attempts[id] || 0,
    solvedOn: (id) => state.solvedOn[id],
    // One attempt = one deliberate submission: a quiz pick, a Run, or a Check.
    addAttempt(id) {
      state.attempts[id] = (state.attempts[id] || 0) + 1;
      save();
    },
    draft: (id) => state.drafts[id],
    setDraft(id, text) {
      state.drafts[id] = text;
      save();
    },
    clearDraft(id) {
      delete state.drafts[id];
      save();
    },
    reset() {
      const theme = state.theme;
      state = Object.assign(blank(), { theme });
      save();
    },
    get name() {
      return state.name || '';
    },
    set name(n) {
      state.name = String(n || '').slice(0, 80);
      save();
    },
    get theme() {
      return state.theme;
    },
    set theme(t) {
      state.theme = t;
      save();
    },
    /* progress.json: a readable report plus everything needed to restore it */
    exportData() {
      const exercises = {};
      let solved = 0,
        attempts = 0;
      LAB.lessons.forEach((l) =>
        (l.exercises || []).forEach((ex) => {
          const a = state.attempts[ex.id] || 0;
          const d = state.done[ex.id];
          attempts += a;
          if (d) solved++;
          exercises[ex.id] = {
            module: l.module.title,
            lesson: l.title,
            title: LAB.exTitle(ex),
            kind: ex.kind,
            attempts: a,
            solved: !!d,
            solvedAt: d ? new Date(d).toISOString() : null,
            solvedOnAttempt: d ? state.solvedOn[ex.id] || null : null,
          };
        })
      );
      const drafts = {};
      Object.keys(state.drafts).forEach((k) => {
        if (LAB.exercises[k]) drafts[k] = state.drafts[k];
      });
      return {
        app: 'devops-lab-share',
        format: 1,
        learner: state.name || '',
        exportedAt: new Date().toISOString(),
        summary: { solved, total: Object.keys(exercises).length, attempts },
        exercises,
        drafts,
      };
    },
    // Throws with a readable message if the file isn't a progress export.
    importData(data) {
      LAB.validateExport(data);
      const next = Object.assign(blank(), { theme: state.theme, name: data.learner || '' });
      Object.entries(data.exercises).forEach(([id, e]) => {
        if (!LAB.exercises[id] || !e) return;
        const a = Math.max(0, Math.floor(Number(e.attempts) || 0));
        if (a) next.attempts[id] = a;
        if (e.solved) {
          const t = Date.parse(e.solvedAt);
          next.done[id] = isNaN(t) ? Date.now() : t;
          next.solvedOn[id] = Math.floor(Number(e.solvedOnAttempt)) || a || 1;
        }
      });
      Object.entries(data.drafts || {}).forEach(([id, text]) => {
        if (LAB.exercises[id] && typeof text === 'string') next.drafts[id] = text;
      });
      state = next;
      save();
    },
  };
  LAB.validateExport = function (data) {
    if (!data || typeof data !== 'object' || data.app !== 'devops-lab-share' || !data.exercises || typeof data.exercises !== 'object')
      throw new Error("This isn't a DevOps Lab progress file (progress.json).");
    if (data.format > 1) throw new Error('This file was made by a newer version of the lab.');
    return data;
  };
  LAB.exTitle = (ex) => ex.title || (ex.kind === 'quiz' ? 'Check your understanding' : ex.id);

  /* ---------- self test: every solution must pass, every starter must not ---------- */

  LAB.selfTest = function () {
    const problems = [];
    let n = 0;
    Object.values(LAB.exercises).forEach((ex) => {
      n++;
      if (ex.kind === 'code') {
        const s = LAB.runChecks(ex, ex.solution);
        if (!s.passed)
          problems.push({ id: ex.id, issue: 'solution fails', details: s.ctx.parseError || s.results.filter((r) => !r.pass) });
        if (ex.starter !== undefined && LAB.runChecks(ex, ex.starter).passed) problems.push({ id: ex.id, issue: 'starter already passes' });
      } else if (ex.kind === 'command') {
        H.arr(ex.solution).forEach((sol) => {
          const r = LAB.checkCommand(ex, sol);
          if (!r.pass) problems.push({ id: ex.id, issue: 'solution rejected', sol, msg: r.msg });
        });
        (ex.wrongExamples || []).forEach((w) => {
          if (LAB.checkCommand(ex, w).pass) problems.push({ id: ex.id, issue: 'wrong example accepted', w });
        });
      } else if (ex.kind === 'quiz') {
        if (!(ex.answer >= 0 && ex.answer < ex.options.length)) problems.push({ id: ex.id, issue: 'bad answer index' });
      }
    });
    return { exercises: n, problems };
  };
})();
