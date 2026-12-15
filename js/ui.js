/* DevOps Lab — UI: routing, sidebar, lessons, exercises, editor, previews, playground. */
(function () {
  'use strict';
  const { esc, H, store } = LAB;
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  const LANG_LABEL = { yaml: 'YAML', dockerfile: 'Dockerfile', compose: 'Compose', workflow: 'Workflow', k8s: 'Kubernetes', bash: 'Bash script' };

  /* ================= theme ================= */
  function applyTheme() {
    const t = store.theme;
    if (t) document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }
  $('#themeBtn').addEventListener('click', () => {
    const dark =
      store.theme === 'dark' || (!store.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    store.theme = dark ? 'light' : 'dark';
    applyTheme();
  });
  applyTheme();

  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  /* ================= progress ================= */
  const allEx = () => Object.values(LAB.exercises);
  const lessonCount = (lesson) => {
    const ex = lesson.exercises || [];
    return { done: ex.filter((e) => store.isDone(e.id)).length, total: ex.length };
  };
  const moduleCount = (mod) =>
    mod.lessons.reduce(
      (a, l) => {
        const c = lessonCount(l);
        return { done: a.done + c.done, total: a.total + c.total };
      },
      { done: 0, total: 0 }
    );
  function updateProgress() {
    const ex = allEx();
    const done = ex.filter((e) => store.isDone(e.id)).length;
    const pct = ex.length ? Math.round((done / ex.length) * 100) : 0;
    $('#overallBar').style.width = pct + '%';
    $('#overallText').textContent = `${done}/${ex.length} · ${pct}%`;
    renderSidebar();
  }
  function markDone(ex, card) {
    const wasDone = store.isDone(ex.id);
    store.setDone(ex.id);
    if (card) {
      card.classList.add('solved');
      const b = $('.status', card);
      if (b) {
        b.textContent = 'Solved';
        b.classList.add('ok');
      }
    }
    if (!wasDone) updateProgress();
  }

  /* ================= sidebar ================= */
  function currentRoute() {
    const h = location.hash.replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    if (parts[0] === 'm' && parts.length >= 3) return { page: 'lesson', mod: parts[1], lesson: parts[2] };
    if (parts[0] === 'playground') return { page: 'playground' };
    if (parts[0] === 'progress') return { page: 'progress' };
    return { page: 'home' };
  }
  const lessonHref = (l) => `#/m/${l.module.id}/${l.id}`;

  function renderSidebar() {
    const r = currentRoute();
    const side = $('#sidebar');
    let html = `<a class="side-home ${r.page === 'home' ? 'active' : ''}" href="#/">Home</a>
      <a class="side-home ${r.page === 'playground' ? 'active' : ''}" href="#/playground">Playground</a>
      <a class="side-home ${r.page === 'progress' ? 'active' : ''}" href="#/progress">My progress</a>`;
    LAB.modules.forEach((m) => {
      const mc = moduleCount(m);
      html += `<div class="side-module"><div class="side-module-title"><span>${m.index}. ${esc(m.title)}</span><span class="side-count ${
        mc.done === mc.total && mc.total ? 'done' : ''
      }">${mc.done}/${mc.total}</span></div>`;
      m.lessons.forEach((l, i) => {
        const c = lessonCount(l);
        const active = r.page === 'lesson' && r.mod === m.id && r.lesson === l.id;
        html += `<a class="side-link ${active ? 'active' : ''}" href="${lessonHref(l)}"><span>${m.index}.${i + 1} ${esc(
          l.title
        )}</span><span class="side-count ${c.done === c.total && c.total ? 'done' : ''}">${
          c.done === c.total && c.total ? '✓' : `${c.done}/${c.total}`
        }</span></a>`;
      });
      html += `</div>`;
    });
    const scroll = side.scrollTop;
    side.innerHTML = html;
    side.scrollTop = scroll;
  }
  $('#sidebar').addEventListener('click', (e) => {
    if (e.target.closest('a')) $('#sidebar').classList.remove('open');
  });

  /* ================= router ================= */
  function route() {
    const r = currentRoute();
    const main = $('#content');
    main.innerHTML = '';
    if (r.page === 'lesson') {
      const mod = LAB.modules.find((m) => m.id === r.mod);
      const lesson = mod && mod.lessons.find((l) => l.id === r.lesson);
      if (lesson) renderLesson(main, lesson);
      else renderHome(main);
    } else if (r.page === 'playground') renderPlayground(main);
    else if (r.page === 'progress') renderProgress(main);
    else renderHome(main);
    renderSidebar();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  /* ================= home ================= */
  function renderHome(main) {
    const first = LAB.lessons[0];
    main.appendChild(
      el(`<section class="hero">
        <h1>DevOps Lab</h1>
        <p>A hands-on course that runs entirely in your browser, offline. It takes you from your first terminal commands to Bash scripts, YAML and GitHub Actions pipelines.</p>
        <p>Every lesson has short theory, then exercises that are checked instantly: quizzes, terminal commands, and real config files that you write in an editor.</p>
        <div class="btn-row" style="margin-top:14px">
          <a class="btn primary" href="${lessonHref(first)}">Start at lesson 1.1</a>
          <a class="btn" href="#/playground">Open the playground</a>
        </div>
      </section>`)
    );
    const grid = el(`<div class="module-grid"></div>`);
    LAB.modules.forEach((m) => {
      const mc = moduleCount(m);
      const pct = mc.total ? Math.round((mc.done / mc.total) * 100) : 0;
      grid.appendChild(
        el(`<a class="module-card" href="${lessonHref(m.lessons[0])}">
          <span class="num">Module ${m.index}</span>
          <h3>${esc(m.title)}</h3>
          <p>${esc(m.blurb)}</p>
          <span class="side-count">${m.lessons.length} lessons · ${mc.done}/${mc.total} exercises</span>
          <div class="bar"><span style="width:${pct}%"></span></div>
        </a>`)
      );
    });
    main.appendChild(grid);
    main.appendChild(
      el(`<section class="howto">
        <h2>How to use this lab</h2>
        <ul>
          <li>Go in order. Each module assumes the one before it. The shell comes first because every tool is driven from it (and pipeline <code>run:</code> steps are shell scripts), then YAML, because every config file after that is written in it.</li>
          <li>In the editor: <kbd>Tab</kbd> inserts 2 spaces (YAML forbids tab characters), <kbd>Enter</kbd> keeps your indentation, and <kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs the checks. Press <kbd>Esc</kbd> before <kbd>Tab</kbd> to move focus out of the editor.</li>
          <li>Each check that fails tells you <em>why</em>. Try hints before looking at the solution.</li>
          <li>The previews next to the editor show what a tool would "see": a script lint, parsed JSON, or a pipeline graph with an event simulator.</li>
          <li>Your progress and drafts are saved in this browser only. To hand in your work or move to another computer, open <a href="#/progress">My progress</a> and export <code>progress.json</code>.</li>
        </ul>
        <p class="btn-row"><a class="btn" href="#/progress">My progress</a><button class="btn" id="resetAll">Reset all progress</button></p>
      </section>`)
    );
    $('#resetAll').addEventListener('click', () => {
      if (confirm('Erase all progress and saved drafts in this browser?')) {
        store.reset();
        updateProgress();
        route();
      }
    });
  }

  /* ================= lesson ================= */
  function renderLesson(main, lesson) {
    const mod = lesson.module;
    const li = mod.lessons.indexOf(lesson);
    const wrap = el(`<article class="lesson"></article>`);
    wrap.appendChild(
      el(`<div class="crumbs"><a href="#/">Home</a> / Module ${mod.index}: ${esc(mod.title)} / Lesson ${mod.index}.${li + 1}</div>`)
    );
    wrap.appendChild(el(`<h1>${esc(lesson.title)}</h1>`));
    const th = document.createElement('div');
    th.className = 'theory';
    th.innerHTML = lesson.theory;
    wrap.appendChild(th);

    if ((lesson.exercises || []).length) {
      wrap.appendChild(el(`<h2 class="practice-title">Practice</h2>`));
      lesson.exercises.forEach((ex, i) => wrap.appendChild(renderExercise(ex, i + 1)));
    }

    const gi = LAB.lessons.indexOf(lesson);
    const prev = LAB.lessons[gi - 1];
    const next = LAB.lessons[gi + 1];
    const pager = el(`<nav class="pager"></nav>`);
    pager.appendChild(prev ? el(`<a href="${lessonHref(prev)}"><small>← Previous</small>${esc(prev.title)}</a>`) : el('<span></span>'));
    pager.appendChild(next ? el(`<a class="next" href="${lessonHref(next)}"><small>Next →</small>${esc(next.title)}</a>`) : el('<span></span>'));
    wrap.appendChild(pager);
    main.appendChild(wrap);
  }

  function renderExercise(ex, n) {
    if (ex.kind === 'quiz') return renderQuiz(ex, n);
    if (ex.kind === 'command') return renderCommand(ex, n);
    return renderCode(ex, n);
  }

  function cardShell(ex, n, badge, title) {
    const done = store.isDone(ex.id);
    return el(`<section class="ex ${done ? 'solved' : ''}" id="ex-${ex.id}">
      <div class="ex-head">
        <span class="badge">${esc(badge)}</span>
        <h3>${n}. ${esc(title)}</h3>
        <span class="attempts">${attemptsLabel(ex.id)}</span>
        <span class="badge status ${done ? 'ok' : ''}">${done ? 'Solved' : 'To do'}</span>
      </div>
      <div class="ex-body"></div>
    </section>`);
  }

  function attemptsLabel(id) {
    const n = store.attempts(id);
    return n ? `${n} attempt${n === 1 ? '' : 's'}` : '';
  }
  function countAttempt(ex, card) {
    store.addAttempt(ex.id);
    const a = $('.attempts', card);
    if (a) a.textContent = attemptsLabel(ex.id);
  }

  /* ---------- quiz ---------- */
  function renderQuiz(ex, n) {
    const card = cardShell(ex, n, 'Quiz', ex.title || 'Check your understanding');
    const body = $('.ex-body', card);
    body.innerHTML = `<p class="quiz-q">${ex.q}</p><div class="options"></div><div class="explain" hidden></div>`;
    const opts = $('.options', body);
    const explain = $('.explain', body);
    ex.options.forEach((o, i) => {
      const b = el(`<button class="option"></button>`);
      b.innerHTML = o;
      b.addEventListener('click', () => {
        countAttempt(ex, card);
        if (i === ex.answer) {
          b.classList.add('right');
          [...opts.children].forEach((c) => (c.disabled = true));
          explain.innerHTML = `<strong style="color:var(--ok)">Correct.</strong> ${ex.explain || ''}`;
          explain.hidden = false;
          markDone(ex, card);
        } else {
          b.classList.add('wrong');
          b.disabled = true;
          explain.innerHTML = `<strong style="color:var(--bad)">Not that one.</strong> ${(ex.wrongWhy && ex.wrongWhy[i]) || 'Try another option.'}`;
          explain.hidden = false;
        }
      });
      opts.appendChild(b);
    });
    if (store.isDone(ex.id)) {
      opts.children[ex.answer].classList.add('right');
      [...opts.children].forEach((c) => (c.disabled = true));
      explain.innerHTML = ex.explain || '';
      explain.hidden = !ex.explain;
    }
    return card;
  }

  /* ---------- command ---------- */
  function renderCommand(ex, n) {
    const card = cardShell(ex, n, 'Terminal', ex.title);
    const body = $('.ex-body', card);
    body.innerHTML = `
      ${ex.scenario ? `<p class="scenario">${ex.scenario}</p>` : ''}
      <p><strong>Task:</strong> ${ex.task}</p>
      <div class="term"><span class="prompt">${esc(ex.prompt || '$')}</span><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Command"></div>
      <div class="btn-row" style="margin-top:8px">
        <button class="btn primary run">Run</button>
        <button class="btn hint">Hint</button>
        <button class="btn sol">Show answer</button>
      </div>
      <div class="feedback" hidden></div>
      <div class="term-out" hidden></div>`;
    const input = $('input', body);
    const fb = $('.feedback', body);
    const out = $('.term-out', body);
    const run = () => {
      if (!input.value.trim()) return;
      countAttempt(ex, card);
      const r = LAB.checkCommand(ex, input.value);
      fb.hidden = false;
      fb.className = 'feedback ' + (r.pass ? 'ok' : 'bad');
      fb.innerHTML = r.pass ? `✓ Correct. ${ex.explain || ''}` : '✗ ' + r.msg;
      if (r.pass) {
        if (ex.output) {
          out.hidden = false;
          out.textContent = LAB.T(ex.output).replace(/\n$/, '');
        }
        markDone(ex, card);
      } else out.hidden = true;
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') run();
    });
    $('.run', body).addEventListener('click', run);
    $('.hint', body).addEventListener('click', () => {
      fb.hidden = false;
      fb.className = 'feedback';
      fb.innerHTML = `💡 ${ex.hint}`;
    });
    $('.sol', body).addEventListener('click', () => {
      fb.hidden = false;
      fb.className = 'feedback';
      fb.innerHTML = `Answer: <code>${esc(H.arr(ex.solution)[0])}</code>`;
    });
    return card;
  }

  /* ---------- code exercise ---------- */
  function renderCode(ex, n) {
    const lang = ex.lang || 'yaml';
    const card = cardShell(ex, n, LANG_LABEL[ex.badge || ex.preview] || LANG_LABEL[lang] || lang, ex.title);
    const body = $('.ex-body', card);
    body.innerHTML = `
      ${ex.scenario ? `<p class="scenario">${ex.scenario}</p>` : ''}
      ${ex.tasks ? `<ul class="tasks">${ex.tasks.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}
      <div class="workbench">
        <div class="editor-wrap"></div>
        <div class="results">
          <div class="verdict" hidden></div>
          <div class="panel"><div class="panel-title"><span>Checks</span><span class="check-sum"></span></div><div class="panel-body"><ul class="checks"></ul></div></div>
          <div class="hint-box" hidden></div>
          <div class="panel preview-panel" ${ex.preview ? '' : 'hidden'}><div class="panel-title"><span>${previewTitle(ex.preview)}</span></div><div class="panel-body preview"></div></div>
          <div class="panel solution-box" hidden><div class="panel-title"><span>Solution</span></div><div class="panel-body"></div></div>
        </div>
      </div>`;

    const draft = store.draft(ex.id);
    const editor = makeEditor(draft !== undefined ? draft : ex.starter || '', lang);
    $('.editor-wrap', body).appendChild(editor.root);
    const btns = el(`<div class="btn-row">
      <button class="btn primary check">Check</button>
      <button class="btn hint">Hint</button>
      <button class="btn reset">Reset</button>
      <button class="btn sol">Solution</button>
      <span class="shortcut"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> to check</span>
    </div>`);
    $('.editor-wrap', body).appendChild(btns);

    const checksUl = $('.checks', body);
    const verdict = $('.verdict', body);
    const sum = $('.check-sum', body);
    const preview = $('.preview', body);
    let checked = false;
    let hintI = 0;

    function pendingChecks() {
      checksUl.innerHTML = ex.checks
        .map((c) => `<li class="pending"><span class="mark">○</span><span>${c.label}</span></li>`)
        .join('');
      sum.textContent = `${ex.checks.length} checks`;
    }
    function doCheck(final) {
      if (final) countAttempt(ex, card);
      const text = editor.value();
      const res = LAB.runChecks(ex, text);
      editor.markError(res.ctx.parseError && res.ctx.parseError.line);
      checksUl.innerHTML = res.results
        .map(
          (r) =>
            `<li class="${r.pass ? 'pass' : 'fail'}"><span class="mark">${r.pass ? '✓' : '✗'}</span><span>${r.label}${
              r.msg ? `<span class="msg">${inlineMd(r.msg)}</span>` : ''
            }</span></li>`
        )
        .join('');
      const passN = res.results.filter((r) => r.pass).length;
      sum.textContent = `${passN}/${res.results.length} passing`;
      verdict.hidden = false;
      if (res.ctx.parseError) {
        verdict.className = 'parse-error';
        const pe = res.ctx.parseError;
        verdict.textContent = `Syntax error${pe.line ? ` on line ${pe.line}` : ''}: ${pe.message}`;
      } else if (res.passed) {
        verdict.className = 'verdict ok';
        verdict.textContent = '✓ All checks pass. Nice work!';
        // A live re-check (while typing after a Check) that first passes is the solving attempt.
        if (!final && !store.isDone(ex.id)) countAttempt(ex, card);
        markDone(ex, card);
      } else {
        verdict.className = 'verdict bad';
        verdict.textContent = `${res.results.length - passN} check(s) still failing.`;
      }
      if (final) checked = true;
    }
    function updatePreview() {
      if (!ex.preview) return;
      const text = editor.value();
      const ctx = LAB.buildCtx(ex, text);
      editor.markError(ctx.parseError && ctx.parseError.line);
      renderPreview(ex.preview, ctx, preview);
    }

    let t;
    editor.onInput(() => {
      store.setDraft(ex.id, editor.value());
      clearTimeout(t);
      t = setTimeout(() => {
        updatePreview();
        if (checked) doCheck(false);
      }, 250);
    });
    editor.onSubmit(() => doCheck(true));
    $('.check', btns).addEventListener('click', () => doCheck(true));
    $('.hint', btns).addEventListener('click', () => {
      const hints = ex.hints || [];
      const hb = $('.hint-box', body);
      if (!hints.length) return;
      hb.hidden = false;
      hb.innerHTML = `<strong>Hint ${hintI + 1}/${hints.length}:</strong> ${hints[hintI]}`;
      hintI = (hintI + 1) % hints.length;
    });
    $('.reset', btns).addEventListener('click', () => {
      if (!confirm('Reset the editor to the starting code? Your draft will be lost.')) return;
      editor.set(ex.starter || '');
      store.clearDraft(ex.id);
      checked = false;
      verdict.hidden = true;
      pendingChecks();
      updatePreview();
    });
    $('.sol', btns).addEventListener('click', () => {
      const box = $('.solution-box', body);
      if (!box.hidden) {
        box.hidden = true;
        return;
      }
      $('.panel-body', box).innerHTML = `<pre class="code"><code>${esc(ex.solution)}</code></pre>
        <div class="btn-row" style="margin-top:8px"><button class="btn use">Copy into editor</button></div>
        ${ex.explain ? `<p class="explain">${ex.explain}</p>` : ''}`;
      $('.use', box).addEventListener('click', () => {
        if (!confirm('Replace your editor content with the solution?')) return;
        editor.set(ex.solution);
        store.setDraft(ex.id, ex.solution);
        updatePreview();
      });
      box.hidden = false;
    });

    pendingChecks();
    updatePreview();
    return card;
  }

  // `code` and **bold** inside check messages
  function inlineMd(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  /* ================= editor ================= */
  function makeEditor(initial, lang) {
    const root = el(`<div class="editor"><div class="gutter" aria-hidden="true"></div><textarea spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off" aria-label="Code editor"></textarea></div>`);
    const ta = $('textarea', root);
    const gutter = $('.gutter', root);
    let errLine = null;
    const listeners = [];
    let submit = () => {};
    ta.value = initial;

    function renderGutter() {
      const n = ta.value.split('\n').length;
      let s = '';
      for (let i = 1; i <= n; i++) s += (i === errLine ? `<span class="err">${i}</span>` : i) + '\n';
      gutter.innerHTML = s;
      gutter.scrollTop = ta.scrollTop;
      const rows = Math.min(Math.max(n + 1, 12), 30);
      ta.style.height = rows * 1.55 * 0.86 * 16 + 24 + 'px';
    }
    function insert(text) {
      ta.focus();
      if (!document.execCommand || !document.execCommand('insertText', false, text)) {
        ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      }
    }
    ta.addEventListener('input', () => {
      renderGutter();
      listeners.forEach((f) => f());
    });
    ta.addEventListener('scroll', () => (gutter.scrollTop = ta.scrollTop));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ta.blur();
        return;
      }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        submit();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const v = ta.value;
        const s = ta.selectionStart, en = ta.selectionEnd;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        if (s === en && !e.shiftKey) {
          insert('  ');
          return;
        }
        // indent / dedent all selected lines
        const lineEnd = v.indexOf('\n', en - (en > s && v[en - 1] === '\n' ? 1 : 0));
        const blockEnd = lineEnd < 0 ? v.length : lineEnd;
        const block = v.slice(lineStart, blockEnd);
        const changed = block
          .split('\n')
          .map((l) => (e.shiftKey ? l.replace(/^ {1,2}/, '') : '  ' + l))
          .join('\n');
        ta.setSelectionRange(lineStart, blockEnd);
        insert(changed);
        ta.setSelectionRange(lineStart, lineStart + changed.length);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        const v = ta.value;
        const s = ta.selectionStart;
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        const line = v.slice(lineStart, s);
        let indent = line.match(/^\s*/)[0];
        if (lang === 'bash') {
          if (/(\bthen|\bdo|\belse|\{|\bin|\)\s*)\s*$/.test(line) && !/^\s*#/.test(line)) indent += '  ';
        } else if (lang !== 'dockerfile') {
          if (/:\s*$/.test(line) || /[|>][-+]?\s*$/.test(line)) indent += '  ';
          else if (/^\s*- [^:]+:\s*\S/.test(line)) indent += '  '; // "- name: x" → align under name
        }
        e.preventDefault();
        insert('\n' + indent);
      }
    });
    renderGutter();
    return {
      root,
      value: () => ta.value,
      set(v) {
        ta.value = v;
        renderGutter();
      },
      onInput: (f) => listeners.push(f),
      onSubmit: (f) => (submit = f),
      markError(line) {
        if (line !== errLine) {
          errLine = line || null;
          renderGutter();
        }
      },
    };
  }

  /* ================= previews ================= */
  function previewTitle(kind) {
    return (
      {
        json: 'What the YAML parser sees (as JSON)',
        dockerfile: 'Build steps',
        compose: 'Compose: services & start-up order',
        workflow: 'Pipeline simulator',
        k8s: 'Cluster view',
        bash: 'Script check (mini ShellCheck)',
      }[kind] || 'Preview'
    );
  }

  function renderPreview(kind, ctx, box) {
    if (ctx.parseError) {
      const pe = ctx.parseError;
      box.innerHTML = `<div class="parse-error">Can't parse yet${pe.line ? ` (line ${pe.line}${pe.column ? ', col ' + pe.column : ''})` : ''}:\n${esc(pe.message)}</div>`;
      return;
    }
    try {
      if (kind === 'json') previewJson(ctx, box);
      else if (kind === 'dockerfile') previewDockerfile(ctx, box);
      else if (kind === 'compose') previewCompose(ctx, box);
      else if (kind === 'workflow') previewWorkflow(ctx, box);
      else if (kind === 'k8s') previewK8s(ctx, box);
      else if (kind === 'bash') previewBash(ctx, box);
    } catch (e) {
      box.innerHTML = `<div class="explain">Preview not available for this input yet.</div>`;
    }
  }

  function previewJson(ctx, box) {
    const data = ctx.docs.length > 1 ? ctx.docs : ctx.obj;
    const note = ctx.docs.length > 1 ? `<div class="explain" style="margin:0 0 6px">${ctx.docs.length} documents (shown as a list)</div>` : '';
    box.innerHTML = `${note}<pre>${esc(data === undefined ? '(empty)' : JSON.stringify(data, null, 2))}</pre>`;
  }

  function previewDockerfile(ctx, box) {
    const st = H.stages(ctx);
    if (!ctx.ins.length) {
      box.innerHTML = '<div class="explain">Start typing instructions, e.g. <code>FROM python:3.12-slim</code>.</div>';
      return;
    }
    if (!st.length) {
      box.innerHTML = '<div class="parse-error">A Dockerfile must start with FROM (ARG is the only instruction allowed before it).</div>';
      return;
    }
    const layerCmds = ['RUN', 'COPY', 'ADD'];
    let html = '';
    st.forEach((s, i) => {
      const final = i === st.length - 1;
      html += `<div class="k8s-res"><div class="kind">Stage ${i + 1}${s.name ? ` "${esc(s.name)}"` : ''}${final ? ' · final image' : ' · build-only, thrown away'}</div>
        <div class="name">FROM ${esc(s.image)}${H.pinned(s.image) ? '' : ' <span class="link-bad">(not pinned)</span>'}</div>
        <div style="margin-top:4px">${s.ins
          .map(
            (x) =>
              `<div><code>${esc(x.cmd)}</code> <small style="color:var(--muted)">${esc(x.args.length > 70 ? x.args.slice(0, 67) + '…' : x.args)}</small>${
                layerCmds.includes(x.cmd) ? ' <span class="badge">layer</span>' : ''
              }</div>`
          )
          .join('')}</div></div>`;
    });
    html += `<div class="explain">Every RUN/COPY/ADD creates a cached layer. When one layer changes, every layer after it is rebuilt, so put things that change rarely (dependencies) before things that change often (your code).</div>`;
    box.innerHTML = html;
  }

  function previewBash(ctx, box) {
    if (!ctx.text.trim()) {
      box.innerHTML = '<div class="explain">Start with a shebang: <code>#!/usr/bin/env bash</code></div>';
      return;
    }
    const code = ctx.code;
    const fns = [...code.matchAll(/^\s*(?:function\s+)?([A-Za-z_][\w-]*)\s*\(\)\s*\{?/gm)].map((m) => m[1]);
    const vars = [...new Set([...code.matchAll(/^\s*(?:local\s+|export\s+|readonly\s+)?([A-Za-z_]\w*)=/gm)].map((m) => m[1]))];
    const strict = /^\s*set\s+-[a-z]*e/m.test(code);
    const first = ctx.text.split(/\r?\n/).find((l) => l.trim()) || '';
    const outline = `<div class="k8s-res">
      <div><small>${/^#!/.test(first) ? '<span class="link-ok">✓</span>' : '<span class="link-bad">✗</span>'} shebang ${/^#!/.test(first) ? '<code>' + esc(first) + '</code>' : ''}</small></div>
      <div><small>${strict ? '<span class="link-ok">✓</span>' : '<span class="link-bad">✗</span>'} strict mode (set -e…)</small></div>
      ${fns.length ? `<div><small>functions: ${fns.map((f) => '<code>' + esc(f) + '</code>').join(' ')}</small></div>` : ''}
      ${vars.length ? `<div><small>variables set: ${vars.map((v) => '<code>' + esc(v) + '</code>').join(' ')}</small></div>` : ''}
    </div>`;
    const issues = ctx.lint || [];
    const list = issues.length
      ? `<ul class="checks">${issues
          .map(
            (i) =>
              `<li class="${i.level === 'warn' ? 'fail' : 'pending'}"><span class="mark">${i.level === 'warn' ? '⚠' : 'ℹ'}</span><span>${
                i.line ? `Line ${i.line}: ` : ''
              }${esc(i.msg).replace(/`([^`]+)`/g, '<code>$1</code>')}</span></li>`
          )
          .join('')}</ul>`
      : '<div class="verdict ok">No issues found.</div>';
    box.innerHTML = outline + list + '<div class="explain">For real scripts, install <code>shellcheck</code> (<code>sudo apt install shellcheck</code>). It catches far more than this.</div>';
  }

  function topoLevels(names, depsOf) {
    const level = {};
    const visiting = {};
    function lv(n) {
      if (level[n] !== undefined) return level[n];
      if (visiting[n]) throw new Error('cycle at ' + n);
      visiting[n] = true;
      const ds = depsOf(n).filter((d) => names.includes(d));
      level[n] = ds.length ? Math.max(...ds.map(lv)) + 1 : 0;
      visiting[n] = false;
      return level[n];
    }
    names.forEach(lv);
    const cols = [];
    names.forEach((n) => (cols[level[n]] = cols[level[n]] || []).push(n));
    return cols;
  }

  function graphHtml(cols, nodeHtml, colTitle) {
    return `<div class="graph">${cols
      .map(
        (c, i) =>
          `${i ? '<div class="arrow-col">→</div>' : ''}<div class="graph-col"><div class="graph-col-title">${colTitle(i)}</div>${c
            .map(nodeHtml)
            .join('')}</div>`
      )
      .join('')}</div>`;
  }

  function previewCompose(ctx, box) {
    const svcs = H.services(ctx);
    const names = Object.keys(svcs);
    if (!names.length) {
      box.innerHTML = '<div class="explain">No <code>services:</code> found yet.</div>';
      return;
    }
    let cols;
    try {
      cols = topoLevels(names, (n) => Object.keys(H.dependsOn(svcs[n])));
    } catch (e) {
      box.innerHTML = `<div class="parse-error">depends_on has a loop (${esc(e.message)}). Compose can't decide what to start first.</div>`;
      return;
    }
    const missing = [];
    names.forEach((n) =>
      Object.keys(H.dependsOn(svcs[n])).forEach((d) => {
        if (!names.includes(d)) missing.push(`${n} → ${d}`);
      })
    );
    const node = (n) => {
      const s = svcs[n] || {};
      const src = s.image ? `image: ${s.image}` : s.build ? `build: ${typeof s.build === 'string' ? s.build : s.build.context || '.'}` : 'no image/build!';
      const ports = H.ports(s);
      const deps = Object.entries(H.dependsOn(s)).map(([d, v]) => `${d}${v.condition === 'service_healthy' ? ' (healthy)' : ''}`);
      const replicas = H.get(s, 'deploy.replicas');
      return `<div class="node on"><b>${esc(n)}${replicas > 1 ? ` ×${replicas}` : ''}</b>
        <small>${esc(src)}</small>
        ${ports.length ? `<small>ports: ${ports.map((p) => esc(p) + (/^127\.0\.0\.1:/.test(p) ? '' : ' 🌐')).join(', ')}</small>` : '<small>not published (internal only)</small>'}
        ${s.healthcheck ? '<small>♥ healthcheck</small>' : ''}
        ${deps.length ? `<small>waits for: ${esc(deps.join(', '))}</small>` : ''}
        ${H.volumeMounts(s).length ? `<small>volumes: ${esc(H.volumeMounts(s).join(', '))}</small>` : ''}</div>`;
    };
    box.innerHTML =
      graphHtml(cols, node, (i) => (i === 0 ? 'Starts first' : `Then (step ${i + 1})`)) +
      (missing.length ? `<div class="parse-error" style="margin-top:8px">depends_on points at a service that doesn't exist: ${esc(missing.join(', '))}</div>` : '') +
      `<div class="explain">🌐 = published on all network interfaces (reachable from other machines). <code>127.0.0.1:</code> keeps a port local to your computer.</div>`;
  }

  /* ---------- GitHub Actions simulator ---------- */
  const EVENTS = [
    { id: 'push-main', label: 'push to main', event: 'push', ref: 'refs/heads/main', ref_name: 'main', ref_type: 'branch' },
    { id: 'push-feature', label: 'push to feature/login', event: 'push', ref: 'refs/heads/feature/login', ref_name: 'feature/login', ref_type: 'branch' },
    { id: 'pr', label: 'pull request: feature/login → main', event: 'pull_request', ref: 'refs/pull/42/merge', ref_name: '42/merge', base_ref: 'main', head_ref: 'feature/login' },
    { id: 'tag', label: 'push tag v1.2.0', event: 'push', ref: 'refs/tags/v1.2.0', ref_name: 'v1.2.0', ref_type: 'tag' },
    { id: 'schedule', label: 'schedule (cron fires)', event: 'schedule', ref: 'refs/heads/main', ref_name: 'main' },
    { id: 'dispatch', label: 'manual run (workflow_dispatch)', event: 'workflow_dispatch', ref: 'refs/heads/main', ref_name: 'main' },
  ];
  let simEvent = 'push-main';

  function triggerFor(wf, ev) {
    const on = H.on(wf);
    const cfg = on[ev.event];
    if (cfg === undefined) return { yes: false, why: `The workflow doesn't listen for "${ev.event}".` };
    const notes = [];
    if (ev.event === 'push') {
      const hasB = cfg.branches || cfg['branches-ignore'];
      const hasT = cfg.tags || cfg['tags-ignore'];
      if (ev.ref_type === 'tag') {
        if (!hasT && hasB) return { yes: false, why: 'Only branch filters are set, so tag pushes are ignored.' };
        if (cfg.tags && !H.globMatch(cfg.tags, ev.ref_name)) return { yes: false, why: `Tag ${ev.ref_name} doesn't match tags: ${H.arr(cfg.tags).join(', ')}` };
        if (cfg['tags-ignore'] && H.globMatch(cfg['tags-ignore'], ev.ref_name)) return { yes: false, why: 'Tag is in tags-ignore.' };
      } else {
        if (!hasB && hasT) return { yes: false, why: 'Only tag filters are set, so branch pushes are ignored.' };
        if (cfg.branches && !H.globMatch(cfg.branches, ev.ref_name))
          return { yes: false, why: `Branch ${ev.ref_name} doesn't match branches: ${H.arr(cfg.branches).join(', ')}` };
        if (cfg['branches-ignore'] && H.globMatch(cfg['branches-ignore'], ev.ref_name)) return { yes: false, why: 'Branch is in branches-ignore.' };
      }
    }
    if (ev.event === 'pull_request') {
      if (cfg.branches && !H.globMatch(cfg.branches, ev.base_ref))
        return { yes: false, why: `PR target branch ${ev.base_ref} doesn't match branches: ${H.arr(cfg.branches).join(', ')}` };
    }
    if (ev.event === 'schedule') {
      const crons = H.arr(cfg).map((c) => c && c.cron).filter(Boolean);
      notes.push(crons.length ? `cron: ${crons.join(', ')}` : 'schedule has no cron entries');
    }
    if (cfg.paths) notes.push(`only if changed files match: ${H.arr(cfg.paths).join(', ')}`);
    if (cfg['paths-ignore']) notes.push(`skipped if only these changed: ${H.arr(cfg['paths-ignore']).join(', ')}`);
    return { yes: true, why: notes.join(' · ') };
  }

  // Tiny evaluator for `if:` expressions.
  function evalIf(expr, ev, results) {
    let s = String(expr).trim();
    const m = s.match(/^\$\{\{([\s\S]*)\}\}$/);
    if (m) s = m[1].trim();
    const toks = [];
    const re = /\s*(\$\{\{|\}\}|'(?:[^']|'')*'|"[^"]*"|==|!=|&&|\|\||!|\(|\)|,|[A-Za-z_][\w.\-]*|-?\d+(?:\.\d+)?)/y;
    let mm;
    while (re.lastIndex < s.length && (mm = re.exec(s))) {
      if (mm[1] === '${{' || mm[1] === '}}') continue;
      toks.push(mm[1]);
    }
    if (s.slice(re.lastIndex).trim()) return { value: undefined };
    let i = 0;
    let unknown = false;
    const ctxVal = (id) => {
      const map = {
        'github.event_name': ev.event,
        'github.ref': ev.ref,
        'github.ref_name': ev.ref_name,
        'github.ref_type': ev.ref_type || '',
        'github.base_ref': ev.base_ref || '',
        'github.head_ref': ev.head_ref || '',
        true: true,
        false: false,
        null: null,
      };
      if (id in map) return map[id];
      unknown = true;
      return undefined;
    };
    const fn = {
      success: () => results.allOk,
      always: () => true,
      failure: () => false,
      cancelled: () => false,
      startswith: (a, b) => String(a || '').toLowerCase().startsWith(String(b || '').toLowerCase()),
      endswith: (a, b) => String(a || '').toLowerCase().endsWith(String(b || '').toLowerCase()),
      contains: (a, b) => (Array.isArray(a) ? a.includes(b) : String(a || '').toLowerCase().includes(String(b || '').toLowerCase())),
    };
    const peek = () => toks[i];
    const next = () => toks[i++];
    function primary() {
      const t = next();
      if (t === undefined) throw 0;
      if (t === '(') {
        const v = or();
        next();
        return v;
      }
      if (t === '!') return !primary();
      if (/^'/.test(t)) return t.slice(1, -1).replace(/''/g, "'");
      if (/^"/.test(t)) return t.slice(1, -1);
      if (/^-?\d/.test(t)) return Number(t);
      if (peek() === '(') {
        next();
        const args = [];
        while (peek() !== ')' && peek() !== undefined) {
          args.push(or());
          if (peek() === ',') next();
        }
        next();
        const f = fn[t.toLowerCase()];
        if (!f) {
          unknown = true;
          return undefined;
        }
        if (t.toLowerCase() === 'always' || t.toLowerCase() === 'failure') results.hasStatusFn = true;
        if (t.toLowerCase() === 'success') results.hasStatusFn = true;
        return f(...args);
      }
      return ctxVal(t);
    }
    function cmp() {
      let a = primary();
      while (peek() === '==' || peek() === '!=') {
        const op = next();
        const b = primary();
        const eq = typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : a === b;
        a = op === '==' ? eq : !eq;
      }
      return a;
    }
    function and() {
      let a = cmp();
      while (peek() === '&&') {
        next();
        const b = cmp();
        a = a && b;
      }
      return a;
    }
    function or() {
      let a = and();
      while (peek() === '||') {
        next();
        const b = and();
        a = a || b;
      }
      return a;
    }
    try {
      const v = or();
      return { value: unknown ? undefined : !!v };
    } catch (e) {
      return { value: undefined };
    }
  }

  function previewWorkflow(ctx, box) {
    const wf = ctx.obj;
    const jobs = H.jobs(wf);
    const names = Object.keys(jobs);
    const ev = EVENTS.find((e) => e.id === simEvent) || EVENTS[0];
    const sel = `<div class="sim-row"><label>Simulate event:</label><select>${EVENTS.map(
      (e) => `<option value="${e.id}" ${e.id === ev.id ? 'selected' : ''}>${esc(e.label)}</option>`
    ).join('')}</select></div>`;
    if (!wf || !H.isMap(wf)) {
      box.innerHTML = sel + '<div class="explain">Start with <code>name:</code>, <code>on:</code> and <code>jobs:</code>.</div>';
      wireSim(box, ctx);
      return;
    }
    const trig = triggerFor(wf, ev);
    let html = sel + `<div class="trigger-result ${trig.yes ? 'yes' : 'no'}">${trig.yes ? '▶ Workflow runs' : '■ Workflow does not run'}${
      trig.why ? ' — ' + esc(trig.why) : ''
    }</div>`;
    if (!names.length) {
      box.innerHTML = html + '<div class="explain">No jobs yet.</div>';
      wireSim(box, ctx);
      return;
    }
    let cols;
    try {
      cols = topoLevels(names, (n) => H.needs(jobs[n]));
    } catch (e) {
      box.innerHTML = html + `<div class="parse-error">needs: has a loop (${esc(e.message)}).</div>`;
      wireSim(box, ctx);
      return;
    }
    const missing = [];
    names.forEach((n) => H.needs(jobs[n]).forEach((d) => !names.includes(d) && missing.push(`${n} needs "${d}"`)));
    // decide which jobs run
    const runs = {};
    const reason = {};
    cols.flat().forEach((n) => {
      const j = jobs[n] || {};
      if (!trig.yes) {
        runs[n] = false;
        reason[n] = 'workflow not triggered';
        return;
      }
      const deps = H.needs(j);
      const depsOk = deps.every((d) => runs[d]);
      const r = { allOk: depsOk, hasStatusFn: false };
      if (j.if !== undefined) {
        const v = evalIf(j.if, ev, r);
        if (v.value === undefined) {
          runs[n] = depsOk;
          reason[n] = `if: can't simulate "${String(j.if)}" — assuming true`;
        } else if (!v.value) {
          runs[n] = false;
          reason[n] = `skipped: if is false`;
        } else if (!depsOk && !r.hasStatusFn) {
          runs[n] = false;
          reason[n] = 'skipped: a needed job did not run';
        } else {
          runs[n] = true;
          reason[n] = 'if is true';
        }
      } else if (!depsOk) {
        runs[n] = false;
        reason[n] = 'skipped: a needed job did not run';
      } else runs[n] = true;
    });
    const node = (n) => {
      const j = jobs[n] || {};
      const steps = H.steps(j).length;
      const matrix = H.get(j, 'strategy.matrix');
      let combos = 0;
      if (H.isMap(matrix)) {
        combos = Object.entries(matrix)
          .filter(([k, v]) => k !== 'include' && k !== 'exclude' && Array.isArray(v))
          .reduce((a, [, v]) => a * v.length, 1);
        combos += H.arr(matrix.include).length && combos === 1 && !Object.keys(matrix).some((k) => k !== 'include' && k !== 'exclude') ? H.arr(matrix.include).length - 1 : 0;
      }
      const env = typeof j.environment === 'string' ? j.environment : H.get(j, 'environment.name');
      return `<div class="node ${runs[n] ? 'on' : 'off'}"><b>${esc(n)}</b>
        <small>${esc(j['runs-on'] ? String(j['runs-on']) : 'runs-on missing!')}${steps ? ` · ${steps} step${steps > 1 ? 's' : ''}` : ''}</small>
        ${combos > 1 ? `<small>matrix: ${combos} parallel copies</small>` : ''}
        ${env ? `<small>environment: ${esc(env)}</small>` : ''}
        ${j.services ? `<small>services: ${esc(Object.keys(j.services).join(', '))}</small>` : ''}
        ${reason[n] ? `<small>${esc(reason[n])}</small>` : ''}</div>`;
    };
    html += graphHtml(cols, node, (i) => (i === 0 ? 'Runs first (parallel)' : `After step ${i}`));
    if (missing.length) html += `<div class="parse-error" style="margin-top:8px">Unknown job in needs: ${esc(missing.join(', '))}</div>`;
    box.innerHTML = html;
    wireSim(box, ctx);
  }
  function wireSim(box, ctx) {
    const s = $('select', box);
    if (s)
      s.addEventListener('change', () => {
        simEvent = s.value;
        previewWorkflow(ctx, box);
      });
  }

  /* ---------- Kubernetes cluster view ---------- */
  function previewK8s(ctx, box) {
    const docs = ctx.docs.filter(H.isMap);
    if (!docs.length) {
      box.innerHTML = '<div class="explain">No objects yet. Each object needs <code>apiVersion</code>, <code>kind</code>, <code>metadata.name</code>. Separate objects with <code>---</code>.</div>';
      return;
    }
    const workloads = docs.filter((d) => ['Deployment', 'StatefulSet', 'DaemonSet', 'Pod', 'ReplicaSet'].includes(d.kind));
    const services = docs.filter((d) => d.kind === 'Service');
    const html = docs
      .map((d) => {
        const name = H.get(d, 'metadata.name') || '(no name)';
        const ns = H.get(d, 'metadata.namespace');
        let extra = '';
        const problems = [];
        if (!d.apiVersion) problems.push('missing apiVersion');
        if (!d.kind) problems.push('missing kind');
        if (!H.get(d, 'metadata.name')) problems.push('missing metadata.name');
        if (['Deployment', 'StatefulSet', 'ReplicaSet'].includes(d.kind)) {
          const reps = H.get(d, 'spec.replicas');
          const n = reps === undefined ? 1 : Number(reps) || 0;
          const sel = H.get(d, 'spec.selector.matchLabels');
          const labels = H.podLabels(d);
          if (!H.selects(sel, labels)) problems.push("spec.selector.matchLabels doesn't match the pod template labels — Kubernetes will reject this");
          const cs = H.containers(d);
          extra += `<div><small>containers: ${cs.map((c) => esc(`${c.name || '?'} (${c.image || 'no image'})`)).join(', ') || 'none!'}</small></div>`;
          extra += `<div><small>pod labels: ${esc(JSON.stringify(labels))}</small></div>`;
          const pods = [];
          for (let i = 0; i < Math.min(n, 12); i++) pods.push(`<span class="pod">${esc(name)}-${(0x7a3f + i * 4111).toString(16).slice(-4)}</span>`);
          extra += `<div class="pods">${pods.join('')}${n > 12 ? `<span class="pod">+${n - 12}</span>` : ''}${n === 0 ? '<small>0 replicas</small>' : ''}</div>`;
        }
        if (d.kind === 'Pod') {
          extra += `<div class="pods"><span class="pod">${esc(name)}</span></div>`;
        }
        if (d.kind === 'Service') {
          const sel = H.get(d, 'spec.selector') || {};
          const matched = workloads.filter((w) => H.selects(sel, H.podLabels(w)));
          const ports = H.arr(H.get(d, 'spec.ports')).map((p) => `${p.port}→${p.targetPort || p.port}${p.nodePort ? ` (node ${p.nodePort})` : ''}`);
          extra += `<div><small>type: ${esc(H.get(d, 'spec.type') || 'ClusterIP')} · ports: ${esc(ports.join(', ') || 'none!')}</small></div>`;
          extra += `<div><small>selector ${esc(JSON.stringify(sel))} → ${
            matched.length
              ? `<span class="link-ok">sends traffic to ${matched.map((m) => esc(H.get(m, 'metadata.name'))).join(', ')}</span>`
              : '<span class="link-bad">matches no pods in this file</span>'
          }</small></div>`;
          // check targetPort vs containerPort
          matched.forEach((m) => {
            const cports = H.containers(m).flatMap((c) => H.arr(c.ports).map((p) => p.containerPort));
            H.arr(H.get(d, 'spec.ports')).forEach((p) => {
              const tp = p.targetPort || p.port;
              if (typeof tp === 'number' && cports.length && !cports.includes(tp))
                problems.push(`targetPort ${tp} isn't a containerPort of ${H.get(m, 'metadata.name')} (${cports.join(', ')})`);
            });
          });
        }
        if (d.kind === 'Ingress') {
          const rules = H.arr(H.get(d, 'spec.rules'));
          rules.forEach((r) =>
            H.arr(H.get(r, 'http.paths')).forEach((p) => {
              const svc = H.get(p, 'backend.service.name');
              const ok = services.some((s) => H.get(s, 'metadata.name') === svc);
              extra += `<div><small>${esc(r.host || '*')}${esc(p.path || '/')} → service ${esc(svc || '?')}:${esc(
                H.get(p, 'backend.service.port.number') || H.get(p, 'backend.service.port.name') || '?'
              )} ${ok ? '<span class="link-ok">✓</span>' : '<span class="link-bad">(no such Service in this file)</span>'}</small></div>`;
            })
          );
        }
        if (d.kind === 'ConfigMap' || d.kind === 'Secret') {
          const keys = Object.keys(d.data || {}).concat(Object.keys(d.stringData || {}));
          extra += `<div><small>keys: ${esc(keys.join(', ') || 'none')}</small></div>`;
        }
        if (d.kind === 'HorizontalPodAutoscaler') {
          const t = H.get(d, 'spec.scaleTargetRef.name');
          const ok = workloads.some((w) => H.get(w, 'metadata.name') === t);
          extra += `<div><small>scales ${esc(t || '?')} between ${esc(H.get(d, 'spec.minReplicas') ?? 1)} and ${esc(
            H.get(d, 'spec.maxReplicas') ?? '?'
          )} ${ok ? '<span class="link-ok">✓</span>' : '<span class="link-bad">(target not in this file)</span>'}</small></div>`;
        }
        if (d.kind === 'CronJob') extra += `<div><small>schedule: ${esc(H.get(d, 'spec.schedule') || '?')}</small></div>`;
        if (d.kind === 'PersistentVolumeClaim')
          extra += `<div><small>${esc(H.arr(H.get(d, 'spec.accessModes')).join(', '))} · ${esc(H.get(d, 'spec.resources.requests.storage') || '?')}</small></div>`;
        return `<div class="k8s-res"><div class="kind">${esc(d.kind || '?')}${ns ? ` · ns ${esc(ns)}` : ''}</div><div class="name">${esc(name)}</div>${extra}${
          problems.length ? `<div class="link-bad"><small>⚠ ${problems.map(esc).join('<br>⚠ ')}</small></div>` : ''
        }</div>`;
      })
      .join('');
    box.innerHTML = html;
  }

  /* ================= playground ================= */
  const PG = {
    bash: { label: 'Bash script', lang: 'bash', preview: 'bash', sample: '#!/usr/bin/env bash\nset -euo pipefail\n\nname="${1:-world}"\nfor i in 1 2 3; do\n  echo "Hello, $name ($i)"\ndone\n' },
    yaml: { label: 'YAML → JSON', lang: 'yaml', preview: 'json', sample: 'app: demo\nreplicas: 3\nfeatures:\n  - login\n  - search\n' },
    workflow: { label: 'GitHub Actions', lang: 'yaml', preview: 'workflow', sample: 'name: ci\non:\n  push:\n    branches: [main]\n  pull_request:\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: echo "testing"\n  deploy:\n    needs: test\n    if: github.ref == \'refs/heads/main\'\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "deploying"\n' },
  };
  let pgMode = 'yaml';
  function renderPlayground(main) {
    main.appendChild(
      el(`<section class="hero"><h1>Playground</h1><p>A free editor with no tasks and no checks. Paste in a Bash script, any YAML, or a GitHub Actions workflow to see how it's interpreted. Your text is saved per mode.</p></section>`)
    );
    const modes = el(`<div class="pg-mode"></div>`);
    Object.entries(PG).forEach(([k, v]) => {
      const b = el(`<button class="${k === pgMode ? 'active' : ''}">${esc(v.label)}</button>`);
      b.addEventListener('click', () => {
        pgMode = k;
        route();
      });
      modes.appendChild(b);
    });
    main.appendChild(modes);
    const m = PG[pgMode];
    const id = 'playground-' + pgMode;
    const pseudo = { id, lang: m.lang, preview: m.preview, checks: [] };
    const wb = el(`<div class="workbench"><div class="editor-wrap"></div><div class="results"><div class="panel"><div class="panel-title"><span>${previewTitle(
      m.preview
    )}</span></div><div class="panel-body preview"></div></div></div></div>`);
    const d = store.draft(id);
    const ed = makeEditor(d !== undefined ? d : m.sample, m.lang);
    $('.editor-wrap', wb).appendChild(ed.root);
    const reset = el(`<div class="btn-row"><button class="btn">Load sample</button></div>`);
    $('.editor-wrap', wb).appendChild(reset);
    main.appendChild(wb);
    const box = $('.preview', wb);
    const upd = () => {
      const ctx = LAB.buildCtx(pseudo, ed.value());
      ed.markError(ctx.parseError && ctx.parseError.line);
      renderPreview(m.preview, ctx, box);
    };
    let t;
    ed.onInput(() => {
      store.setDraft(id, ed.value());
      clearTimeout(t);
      t = setTimeout(upd, 200);
    });
    $('button', reset).addEventListener('click', () => {
      ed.set(m.sample);
      store.setDraft(id, m.sample);
      upd();
    });
    upd();
  }

  /* ================= progress: export, import, review ================= */
  const KIND_LABEL = { quiz: 'Quiz', command: 'Terminal', code: 'Code' };

  // A table of every exercise, from export-shaped data (yours, or a file someone sent you).
  function reportTable(data) {
    const rows = data.exercises || {};
    let html = '';
    LAB.modules.forEach((m) => {
      html += `<h3 class="report-mod">${m.index}. ${esc(m.title)}</h3>
        <table class="report"><thead><tr><th>Lesson</th><th>Exercise</th><th>Type</th><th class="num">Attempts</th><th>Status</th></tr></thead><tbody>`;
      m.lessons.forEach((l, li) =>
        (l.exercises || []).forEach((ex) => {
          const r = rows[ex.id] || {};
          const a = Number(r.attempts) || 0;
          const status = r.solved
            ? `<span class="badge ok">Solved</span>${r.solvedOnAttempt ? ` <span class="muted">on try ${esc(r.solvedOnAttempt)}</span>` : ''}`
            : a
            ? '<span class="badge warn">Tried</span>'
            : '<span class="muted">Not started</span>';
          html += `<tr><td><a href="${lessonHref(l)}">${m.index}.${li + 1}</a></td><td>${esc(LAB.exTitle(ex))}</td><td>${
            KIND_LABEL[ex.kind] || ex.kind
          }</td><td class="num">${a || ''}</td><td>${status}</td></tr>`;
        })
      );
      html += `</tbody></table>`;
    });
    return html;
  }
  function summaryLine(data) {
    // Recomputed from the rows (not the file's own summary) so a hand-edited file can't disagree with itself.
    const s = { solved: 0, total: 0, attempts: 0 };
    Object.keys(LAB.exercises).forEach((id) => {
      const r = (data.exercises || {})[id] || {};
      s.total++;
      if (r.solved) s.solved++;
      s.attempts += Math.max(0, Number(r.attempts) || 0);
    });
    const pct = s.total ? Math.round((s.solved / s.total) * 100) : 0;
    return `<strong>${s.solved || 0}/${s.total || 0}</strong> exercises solved (${pct}%) · <strong>${s.attempts || 0}</strong> attempts in total`;
  }
  function readJsonFile(file) {
    return file.text().then((t) => {
      try {
        return JSON.parse(t);
      } catch (e) {
        throw new Error(`${file.name} is not valid JSON.`);
      }
    });
  }

  function renderProgress(main) {
    const mine = store.exportData();
    main.appendChild(
      el(`<section class="hero"><h1>My progress</h1>
        <p>Everything you do is saved in this browser. Export it as <code>progress.json</code> to hand in your work to whoever assigned this lab, or to carry on in another browser or computer by importing it there.</p></section>`)
    );
    const card = el(`<section class="ex progress-card"><div class="ex-body">
        <label class="field"><span>Your name</span><input type="text" id="learnerName" maxlength="80" placeholder="So the person reviewing knows whose file it is" autocomplete="name"></label>
        <p class="summary">${summaryLine(mine)}</p>
        <div class="btn-row">
          <button class="btn primary" id="exportBtn">Export progress.json</button>
          <button class="btn" id="importBtn">Import progress.json…</button>
          <input type="file" id="importFile" accept=".json,application/json" hidden>
        </div>
        <div class="feedback" id="progressMsg" hidden></div>
      </div></section>`);
    main.appendChild(card);
    const nameIn = $('#learnerName', card);
    nameIn.value = store.name;
    nameIn.addEventListener('input', () => (store.name = nameIn.value.trim()));
    const msg = $('#progressMsg', card);
    const say = (text, ok) => {
      msg.hidden = false;
      msg.className = 'feedback ' + (ok ? 'ok' : 'bad');
      msg.textContent = text;
    };

    $('#exportBtn', card).addEventListener('click', () => {
      if (!store.name && !confirm('Export without a name? The person reviewing it won\'t know whose file it is.')) {
        nameIn.focus();
        return;
      }
      const blob = new Blob([JSON.stringify(store.exportData(), null, 2) + '\n'], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'progress.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      say('✓ Saved progress.json to your downloads. Send that file to whoever assigned the lab.', true);
    });

    const fileIn = $('#importFile', card);
    $('#importBtn', card).addEventListener('click', () => fileIn.click());
    fileIn.addEventListener('change', () => {
      const f = fileIn.files[0];
      fileIn.value = '';
      if (!f) return;
      readJsonFile(f)
        .then((data) => {
          LAB.validateExport(data);
          const who = data.learner ? ` from ${data.learner}` : '';
          if (!confirm(`Replace the progress in this browser with ${f.name}${who} (${(data.summary || {}).solved || 0} solved)? Your current progress and drafts will be overwritten.`))
            return;
          store.importData(data);
          updateProgress();
          route();
          say(`✓ Imported ${f.name}.`, true);
        })
        .catch((e) => say('✗ ' + e.message, false));
    });

    main.appendChild(el(`<h2 class="practice-title">Your exercises</h2>`));
    main.appendChild(el(`<div class="report-wrap">${reportTable(mine)}</div>`));

    // Read-only view of someone else's file: never touches this browser's progress.
    const review = el(`<section class="howto">
        <h2>Review someone's progress</h2>
        <p>Assigned this lab to someone? Open the <code>progress.json</code> they sent you to see what they solved and how many attempts each exercise took. This only displays the file; it doesn't change your own progress.</p>
        <div class="btn-row"><button class="btn" id="reviewBtn">Open a progress.json…</button><input type="file" id="reviewFile" accept=".json,application/json" hidden></div>
        <div class="feedback" id="reviewMsg" hidden></div>
        <div id="reviewOut"></div>
      </section>`);
    main.appendChild(review);
    const rIn = $('#reviewFile', review);
    $('#reviewBtn', review).addEventListener('click', () => rIn.click());
    rIn.addEventListener('change', () => {
      const f = rIn.files[0];
      rIn.value = '';
      if (!f) return;
      const out = $('#reviewOut', review);
      const rMsg = $('#reviewMsg', review);
      readJsonFile(f)
        .then((data) => {
          LAB.validateExport(data);
          rMsg.hidden = true;
          const when = Date.parse(data.exportedAt);
          out.innerHTML = `<div class="review-head"><h3>${esc(data.learner || 'Unnamed learner')}</h3>
            <p class="muted">${esc(f.name)}${isNaN(when) ? '' : ` · exported ${esc(new Date(when).toLocaleString())}`}</p>
            <p class="summary">${summaryLine(data)}</p></div>${reportTable(data)}`;
        })
        .catch((e) => {
          out.innerHTML = '';
          rMsg.hidden = false;
          rMsg.className = 'feedback bad';
          rMsg.textContent = '✗ ' + e.message;
        });
    });
  }

  /* ================= boot ================= */
  updateProgress();
  route();
})();
