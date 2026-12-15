/* Module 3 — CI/CD with GitHub Actions */
(function () {
  const { C, H } = LAB;

  const job = (c, n) => H.jobs(c.obj)[n];
  const hasSecretLiteral = (text) =>
    text.split('\n').some((l) => /^\s*(password|token|api[_-]?key|secret)\s*:\s*(?!\$\{\{)\S/i.test(l));

  LAB.addModule({
    id: 'actions',
    title: 'CI/CD with GitHub Actions',
    blurb: 'Pipelines from first principles: triggers, jobs, steps, matrices, secrets, Docker image builds, test databases, then deploying through dev → staging → production.',
    lessons: [
      /* ---------------------------------------------------------------- 3.1 */
      {
        id: 'concepts',
        title: 'What CI/CD is and how GitHub Actions models it',
        theory: `
<h2>CI: Continuous Integration</h2>
<p>Every time someone pushes code or opens a pull request, a machine automatically <strong>builds and tests</strong> it. Problems are caught minutes after they're written, not weeks later, and nobody can merge broken code into <code>main</code> without everyone seeing a red ❌.</p>

<h2>CD: Continuous Delivery / Deployment</h2>
<ul>
  <li><strong>Continuous Delivery:</strong> every change that passes CI is automatically <em>packaged and ready</em> to release (e.g. a Docker image in a registry), and a human presses the button to release it.</li>
  <li><strong>Continuous Deployment:</strong> no button. Every passing change goes all the way to production automatically.</li>
</ul>
<p>Most teams do delivery, often with automatic deployment to dev/staging and a human approval before production.</p>

<h2>A typical pipeline</h2>
${C('text', `
  push / PR ─▶ lint ─▶ test ─▶ build image ─▶ scan ─▶ deploy dev ─▶ deploy staging ─▶ [approve] ─▶ deploy prod
  └──────────── CI ────────────────────────┘   └────────────────────── CD ─────────────────────────┘
`)}

<h2>GitHub Actions vocabulary</h2>
<table>
  <tr><th>Term</th><th>Meaning</th></tr>
  <tr><td><strong>Workflow</strong></td><td>One automated process, defined in a YAML file in <code>.github/workflows/</code>. A repo can have many.</td></tr>
  <tr><td><strong>Event</strong> (trigger)</td><td>What starts a workflow: <code>push</code>, <code>pull_request</code>, <code>schedule</code>, <code>workflow_dispatch</code> (manual button), a release...</td></tr>
  <tr><td><strong>Job</strong></td><td>A group of steps that runs on <strong>one fresh machine</strong>. Jobs run in <strong>parallel</strong> unless you chain them with <code>needs</code>.</td></tr>
  <tr><td><strong>Step</strong></td><td>One command (<code>run:</code>) or one reusable action (<code>uses:</code>). Steps in a job run in order and share the same files.</td></tr>
  <tr><td><strong>Action</strong></td><td>A reusable building block, like <code>actions/checkout@v4</code> (clone the repo) or <code>actions/setup-node@v4</code></td></tr>
  <tr><td><strong>Runner</strong></td><td>The machine that runs a job. <em>GitHub-hosted</em> (<code>ubuntu-latest</code>, <code>windows-latest</code>, <code>macos-latest</code>) or <em>self-hosted</em> (your own server).</td></tr>
</table>
<div class="callout tip"><p>Each job starts on a <strong>brand-new</strong> machine with nothing on it, not even your code. That's why almost every job begins with <code>actions/checkout</code>. Files don't carry over from one job to another unless you pass them explicitly (artifacts, lesson 4.4).</p></div>
`,
        exercises: [
          {
            id: 'gh-q-delivery',
            kind: 'quiz',
            q: 'Every merged change is built, tested and pushed to the registry automatically, but a person clicks "Approve" before production. What is this called?',
            options: ['Continuous Integration only', 'Continuous Delivery', 'Continuous Deployment', 'Manual deployment'],
            answer: 1,
            explain: 'Continuous Deployment would release to production with no human step.',
          },
          {
            id: 'gh-q-jobs',
            kind: 'quiz',
            q: 'A workflow has two jobs, <code>lint</code> and <code>test</code>, and neither uses <code>needs</code>. What happens?',
            options: ['lint runs, then test', 'test runs, then lint', 'They run at the same time on separate machines', 'Only the first one runs'],
            answer: 2,
            explain: 'Jobs are parallel by default. Use <code>needs: lint</code> on test to make it wait.',
          },
          {
            id: 'gh-q-where',
            kind: 'quiz',
            q: 'Where must a workflow file live for GitHub to find it?',
            options: ['<code>/workflows/ci.yml</code>', '<code>.github/workflows/ci.yml</code>', '<code>.github/actions/ci.yml</code>', 'Anywhere, as long as the extension is .yml'],
            answer: 1,
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.2 */
      {
        id: 'first-workflow',
        title: 'Your first workflow',
        theory: `
${C('yaml', `
  name: CI                          # shown in the Actions tab

  on:                               # WHEN to run
    push:
      branches: [main]
    pull_request:

  jobs:                             # WHAT to run
    test:                           # job id (you choose it)
      runs-on: ubuntu-latest        # which runner
      steps:
        - uses: actions/checkout@v4             # 1. get the code
        - uses: actions/setup-node@v4           # 2. install Node
          with:                                 #    inputs for the action
            node-version: "20"
            cache: npm                          #    cache ~/.npm between runs
        - run: npm ci                           # 3. install exact dependencies
        - run: npm test                         # 4. run the tests
`)}

<h2>Reading it line by line</h2>
<ul>
  <li><code>on:</code> lists the events. Here: any push to <code>main</code>, and any pull request.</li>
  <li><code>jobs:</code> is a map. The key (<code>test</code>) is the job ID that other jobs refer to.</li>
  <li><code>steps:</code> is a <strong>list</strong> (dashes!). Each item has either <code>uses:</code> (run an action) or <code>run:</code> (run shell commands).</li>
  <li><code>with:</code> passes inputs to an action. Each action's README lists its inputs.</li>
  <li><code>name:</code> on a step is optional but makes the logs readable: <code>- name: Run tests</code>.</li>
</ul>

<h2>Pin action versions</h2>
<p><code>actions/checkout@v4</code> pins a major version. Never use <code>@main</code>, because the action could change under you. Security-conscious teams pin the full commit SHA.</p>

<h2>Multi-line <code>run</code></h2>
${C('yaml', `
  - name: Build and test
    run: |
      npm ci
      npm run build
      npm test
`)}
<p>Each <code>run</code> block is a script. On Linux runners, by default, the step fails as soon as any command fails.</p>

<div class="callout warn"><p><strong>Quote version numbers.</strong> <code>node-version: 20</code> happens to work, but <code>python-version: 3.10</code> becomes the number 3.1 (lesson 2.1). Make it a habit: <code>"3.10"</code>.</p></div>
`,
        exercises: [
          {
            id: 'gh-first',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'CI for a JavaScript library',
            scenario:
              '<span class="who">LemonDrop</span> is a small open-source date-formatting library written in Node.js. Its maintainers want every push to <code>main</code> and every pull request to be tested automatically.',
            tasks: [
              'Name the workflow <code>CI</code>',
              'Trigger on <code>push</code> to <code>main</code>, and on <code>pull_request</code>',
              'One job called <code>test</code> on <code>ubuntu-latest</code>',
              'Steps: check out the code → set up Node <code>"20"</code> with npm caching → <code>npm ci</code> → <code>npm test</code>',
            ],
            starter: `
              name: CI

              on:

              jobs:
            `,
            solution: `
              name: CI

              on:
                push:
                  branches: [main]
                pull_request:

              jobs:
                test:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - uses: actions/setup-node@v4
                      with:
                        node-version: "20"
                        cache: npm
                    - run: npm ci
                    - run: npm test
            `,
            checks: [
              { label: 'Workflow is named <code>CI</code>', test: (c) => c.obj.name === 'CI' },
              { label: 'Runs on push to <code>main</code>', test: (c) => { const p = H.on(c.obj).push; return (!!p && H.arr(p.branches).includes('main')) || 'Use on → push → branches: [main]'; } },
              { label: 'Runs on pull requests', test: (c) => 'pull_request' in H.on(c.obj) },
              { label: 'Job <code>test</code> runs on <code>ubuntu-latest</code>', test: (c) => H.get(job(c, 'test'), 'runs-on') === 'ubuntu-latest' },
              { label: 'First step checks out the code (<code>actions/checkout@v4</code>)', test: (c) => H.usesIdx(job(c, 'test'), 'actions/checkout@v4') === 0 || 'Checkout must be the first step, otherwise there\'s no code to test.' },
              { label: 'Sets up Node "20" with npm cache', test: (c) => { const s = H.uses(job(c, 'test'), 'actions/setup-node@'); if (!s) return 'Add actions/setup-node@v4.'; return (String(H.get(s, 'with.node-version')) === '20' && H.get(s, 'with.cache') === 'npm') || 'Pass node-version and cache under <code>with:</code>.'; } },
              { label: '<code>npm ci</code> then <code>npm test</code>', test: (c) => { const j = job(c, 'test'); const a = H.runIdx(j, /\bnpm ci\b/), b = H.runIdx(j, /\bnpm (run )?test\b/); return (a >= 0 && b >= 0 && a <= b && H.usesIdx(j, 'actions/setup-node@') < a) || 'Install with npm ci (after setup-node), then npm test.'; } },
              { label: 'Action versions are pinned (no <code>@main</code>/<code>@master</code>)', test: (c) => !/@(main|master)\b/.test(c.text) },
            ],
            hints: [
              'A trigger with no settings can be written as just <code>pull_request:</code> with nothing after the colon.',
              'Steps are list items: each begins with <code>- </code>. <code>with:</code> is indented under its step\'s <code>uses</code>.',
              'Use the simulator: "push to main" and "pull request" should both run, and "push to feature/login" should not.',
            ],
          },
          {
            id: 'gh-q-uses-run',
            kind: 'quiz',
            q: 'What is the difference between <code>uses:</code> and <code>run:</code> in a step?',
            options: [
              '<code>uses</code> runs a reusable action, <code>run</code> runs shell commands',
              '<code>uses</code> is for Windows runners, <code>run</code> for Linux',
              'They are interchangeable',
              '<code>run</code> runs in parallel, <code>uses</code> runs in order',
            ],
            answer: 0,
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.3 */
      {
        id: 'triggers',
        title: 'Triggers and filters',
        theory: `
<h2>Branch, tag and path filters</h2>
${C('yaml', `
  on:
    push:
      branches: [main, "release/**"]     # glob patterns: * = within one level, ** = any depth
      paths:                             # only when these files changed
        - "src/**"
        - "package*.json"
    pull_request:
      branches: [main]                   # for PRs, this filters on the TARGET (base) branch
`)}
<ul>
  <li><code>branches-ignore</code>, <code>tags-ignore</code> and <code>paths-ignore</code> do the opposite.</li>
  <li>If a <code>push</code> trigger has <strong>only</strong> <code>branches</code>, tag pushes don't trigger it, and vice versa.</li>
  <li>Path filters save CI minutes in monorepos. A docs typo shouldn't rebuild the backend.</li>
</ul>

<h2>Releases from tags</h2>
${C('yaml', `
  on:
    push:
      tags: ["v*.*.*"]         # git tag v1.4.0 && git push --tags
`)}

<h2>Schedules (cron)</h2>
${C('yaml', `
  on:
    schedule:
      - cron: "0 3 * * *"      # every day at 03:00 UTC
`)}
${C('text', `
  ┌─ minute (0-59)
  │ ┌─ hour (0-23, UTC!)
  │ │ ┌─ day of month (1-31)
  │ │ │ ┌─ month (1-12)
  │ │ │ │ ┌─ day of week (0-6, Sunday = 0)
  0 3 * * *         daily 03:00 UTC
  */15 * * * *      every 15 minutes
  30 18 * * 1-5     18:30 UTC, Monday to Friday
`)}
<p>Always quote cron strings, because <code>*</code> is special in YAML (aliases). Schedules use UTC and may start a few minutes late when GitHub is busy.</p>

<h2>Manual runs</h2>
${C('yaml', `
  on:
    workflow_dispatch:           # adds a "Run workflow" button in the Actions tab
      inputs:
        environment:
          type: choice
          options: [dev, staging]
          default: dev
`)}
`,
        exercises: [
          {
            id: 'gh-triggers',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'Smart triggers for a docs site',
            scenario:
              '<span class="who">Fernwood</span> keeps its documentation website in the <code>docs/</code> folder of a big repo. Building it takes 6 minutes, so it should only build when needed.',
            tasks: [
              'Run on push to <code>main</code>, but <strong>only</strong> when files under <code>docs/</code> change (<code>docs/**</code>)',
              'Run on pull requests that target <code>main</code>',
              'Run every night at <strong>02:30 UTC</strong> (to catch broken external links)',
              'Allow manual runs from the Actions tab',
              'Keep the provided <code>build</code> job',
            ],
            starter: `
              name: Docs

              on:
                push:

              jobs:
                build:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: make docs
            `,
            solution: `
              name: Docs

              on:
                push:
                  branches: [main]
                  paths:
                    - "docs/**"
                pull_request:
                  branches: [main]
                schedule:
                  - cron: "30 2 * * *"
                workflow_dispatch:

              jobs:
                build:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: make docs
            `,
            checks: [
              { label: 'push → branches includes <code>main</code>', test: (c) => H.arr(H.get(H.on(c.obj), 'push.branches')).includes('main') },
              { label: 'push only when <code>docs/**</code> changes', test: (c) => H.arr(H.get(H.on(c.obj), 'push.paths')).includes('docs/**') || 'Add <code>paths: ["docs/**"]</code> under push.' },
              { label: 'pull_request targeting <code>main</code>', test: (c) => H.arr(H.get(H.on(c.obj), 'pull_request.branches')).includes('main') },
              {
                label: 'Nightly at 02:30 UTC',
                test: (c) => {
                  const s = H.arr(H.on(c.obj).schedule);
                  const crons = s.map((x) => x && x.cron).filter(Boolean);
                  if (!crons.length) return 'Add schedule → - cron: "..."';
                  return crons.some((x) => String(x).trim().split(/\s+/).join(' ') === '30 2 * * *') || 'Minute first, then hour: "30 2 * * *".';
                },
              },
              { label: 'Manual trigger (<code>workflow_dispatch</code>)', test: (c) => 'workflow_dispatch' in H.on(c.obj) },
              { label: 'The <code>build</code> job is still there', test: (c) => !!job(c, 'build') && H.run(job(c, 'build'), /make docs/) },
            ],
            hints: [
              'schedule is a <strong>list</strong>: <code>- cron: "30 2 * * *"</code>',
              'Try each event in the simulator. Push to a feature branch should <em>not</em> run.',
            ],
          },
          {
            id: 'gh-q-cron',
            kind: 'quiz',
            q: 'When does <code>cron: "0 9 * * 1"</code> run?',
            options: ['9 minutes past every hour on day 1 of the month', 'Every Monday at 09:00 UTC', 'Every day at 09:00 your local time', 'January 9th at midnight'],
            answer: 1,
            explain: 'Fields: minute=0, hour=9, any day of month, any month, weekday=1 (Monday). Always UTC.',
          },
          {
            id: 'gh-q-prfilter',
            kind: 'quiz',
            q: 'With <code>pull_request: branches: [main]</code>, which PR triggers the workflow?',
            options: ['A PR from main into feature/x', 'A PR from feature/x into main', 'Both', 'Neither, since branches only applies to push'],
            answer: 1,
            explain: 'For pull_request, <code>branches</code> filters on the <em>base</em> (target) branch.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.4 */
      {
        id: 'job-graph',
        title: 'Job graphs: needs, if, matrix and artifacts',
        theory: `
<h2><code>needs</code>: ordering jobs</h2>
${C('yaml', `
  jobs:
    lint:   { runs-on: ubuntu-latest, steps: [...] }
    test:   { runs-on: ubuntu-latest, needs: lint, steps: [...] }
    build:  { runs-on: ubuntu-latest, needs: [lint, test], steps: [...] }
`)}
<p>If a needed job fails, dependent jobs are skipped. This "fail fast" behaviour saves time and money.</p>

<h2><code>if</code>: conditions</h2>
${C('yaml', `
  deploy:
    needs: build
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
`)}
<p>Useful contexts: <code>github.ref</code> (<code>refs/heads/main</code>, <code>refs/tags/v1.0.0</code>), <code>github.ref_name</code> (<code>main</code>), <code>github.event_name</code> (<code>push</code>, <code>pull_request</code>...), and functions like <code>startsWith(github.ref, 'refs/tags/')</code>, <code>success()</code>, <code>failure()</code> and <code>always()</code>. In <code>if:</code> the <code>\${{ }}</code> wrapper is optional.</p>

<h2><code>strategy.matrix</code>: one job definition, many copies</h2>
${C('yaml', `
  test:
    runs-on: \${{ matrix.os }}
    strategy:
      fail-fast: false              # keep the other copies running if one fails
      matrix:
        os: [ubuntu-latest, windows-latest]
        python-version: ["3.11", "3.12", "3.13"]
    steps:
      - uses: actions/setup-python@v5
        with:
          python-version: \${{ matrix.python-version }}
`)}
<p>This creates 2 × 3 = <strong>6 parallel jobs</strong>. <code>\${{ ... }}</code> is an <em>expression</em>, evaluated by GitHub before the step runs.</p>

<h2>Artifacts: passing files between jobs</h2>
<p>Jobs run on different machines. To hand a build output to a later job (or download it from the web UI), upload it as an <strong>artifact</strong>:</p>
${C('yaml', `
  build:
    steps:
      - run: python -m build                  # creates dist/
      - uses: actions/upload-artifact@v4
        with:
          name: package
          path: dist/
  publish:
    needs: build
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: package
          path: dist/
`)}
`,
        exercises: [
          {
            id: 'gh-graph',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'Lint → test matrix → build',
            scenario:
              '<span class="who">Tidepool</span> is a Python package for ocean-sensor data. Its users run Python 3.11, 3.12 and 3.13, so tests must pass on all three.',
            tasks: [
              'Triggers: push to <code>main</code>, and pull requests',
              'Job <code>lint</code>: checkout, then <code>pip install ruff</code> and <code>ruff check .</code>',
              'Job <code>test</code>: needs <code>lint</code>, and a matrix over python-version <code>"3.11"</code>, <code>"3.12"</code>, <code>"3.13"</code> (as strings!), using <code>actions/setup-python@v5</code> with <code>\${{ matrix.python-version }}</code>, then <code>pip install -e .[test]</code> and <code>pytest</code>',
              'Job <code>build</code>: needs <code>test</code>, and runs <strong>only on pushes to main</strong> (not PRs). Run <code>python -m build</code>, then upload <code>dist/</code> as an artifact named <code>package</code>.',
              'All jobs use <code>ubuntu-latest</code>',
            ],
            starter: `
              name: Tidepool CI

              on:
                push:
                  branches: [main]
                pull_request:

              jobs:
                lint:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: pip install ruff
                    - run: ruff check .
            `,
            solution: `
              name: Tidepool CI

              on:
                push:
                  branches: [main]
                pull_request:

              jobs:
                lint:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: pip install ruff
                    - run: ruff check .

                test:
                  needs: lint
                  runs-on: ubuntu-latest
                  strategy:
                    matrix:
                      python-version: ["3.11", "3.12", "3.13"]
                  steps:
                    - uses: actions/checkout@v4
                    - uses: actions/setup-python@v5
                      with:
                        python-version: \${{ matrix.python-version }}
                    - run: pip install -e .[test]
                    - run: pytest

                build:
                  needs: test
                  if: github.event_name == 'push' && github.ref == 'refs/heads/main'
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: pip install build && python -m build
                    - uses: actions/upload-artifact@v4
                      with:
                        name: package
                        path: dist/
            `,
            checks: [
              { label: 'Jobs <code>lint</code>, <code>test</code>, <code>build</code> on ubuntu-latest', test: (c) => ['lint', 'test', 'build'].every((n) => H.get(job(c, n), 'runs-on') === 'ubuntu-latest') || 'Each job needs its own runs-on.' },
              { label: '<code>test</code> needs <code>lint</code>, and <code>build</code> needs <code>test</code>', test: (c) => (H.needs(job(c, 'test')).includes('lint') && H.needs(job(c, 'build')).includes('test')) },
              {
                label: 'Matrix of python-version "3.11", "3.12", "3.13" as strings',
                test: (c) => {
                  const v = H.get(job(c, 'test'), 'strategy.matrix.python-version');
                  if (!Array.isArray(v)) return 'Add strategy → matrix → python-version: [...]';
                  if (v.some((x) => typeof x !== 'string')) return 'Quote the versions, or "3.10"-style values break (they become numbers).';
                  return JSON.stringify(v) === JSON.stringify(['3.11', '3.12', '3.13']) || 'Exactly the three versions, in order.';
                },
              },
              { label: 'setup-python@v5 uses <code>${{ matrix.python-version }}</code>', test: (c) => { const s = H.uses(job(c, 'test'), 'actions/setup-python@v5'); return (!!s && /\$\{\{\s*matrix\.python-version\s*\}\}/.test(String(H.get(s, 'with.python-version')))) || 'Pass it under <code>with: python-version:</code>.'; } },
              { label: 'test job checks out the code and runs pytest', test: (c) => (H.usesIdx(job(c, 'test'), 'actions/checkout@') === 0 && H.run(job(c, 'test'), /\bpytest\b/)) || 'Remember: every job starts on an empty machine. Checkout first!' },
              {
                label: '<code>build</code> only runs on push to main',
                test: (c) => {
                  const cond = String(H.get(job(c, 'build'), 'if') || '');
                  if (!cond) return 'Add an <code>if:</code> to the build job. Try the simulator with "pull request".';
                  return (/github\.ref\s*==\s*'refs\/heads\/main'/.test(cond) || /github\.ref_name\s*==\s*'main'/.test(cond)) && /github\.event_name\s*==\s*'push'/.test(cond) || "Check both github.event_name == 'push' and github.ref == 'refs/heads/main'.";
                },
              },
              { label: 'build runs <code>python -m build</code> and uploads <code>dist/</code> as <code>package</code>', test: (c) => { const j = job(c, 'build'); const u = H.uses(j, 'actions/upload-artifact@v4'); return (H.run(j, /python -m build/) && !!u && H.get(u, 'with.name') === 'package' && /^dist\/?$/.test(String(H.get(u, 'with.path')))) || 'Use actions/upload-artifact@v4 with name and path.'; } },
            ],
            hints: [
              'In the simulator, the test node should say "matrix: 3 parallel copies".',
              'Switch the simulator to "pull request". lint and test should run, and build should be skipped.',
              "Strings inside <code>if:</code> use single quotes: <code>github.ref == 'refs/heads/main'</code>.",
            ],
          },
          {
            id: 'gh-q-matrix',
            kind: 'quiz',
            q: 'A matrix has <code>os: [ubuntu-latest, windows-latest, macos-latest]</code> and <code>node: ["18", "20"]</code>. How many jobs run?',
            options: ['2', '3', '5', '6'],
            answer: 3,
            explain: 'Every combination: 3 × 2 = 6.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.5 */
      {
        id: 'secrets-images',
        title: 'Secrets, permissions and building Docker images',
        theory: `
<h2>Secrets</h2>
<p>Passwords, API keys and cloud credentials go into <em>Settings → Secrets and variables → Actions</em>, <strong>never</strong> into the YAML. You read them with an expression:</p>
${C('yaml', `
  - run: ./deploy.sh
    env:
      API_KEY: \${{ secrets.STRIPE_API_KEY }}     # masked as *** in logs
`)}
<ul>
  <li>Secrets aren't passed to workflows triggered by pull requests from forks, so strangers can't steal them.</li>
  <li><code>vars.NAME</code> holds non-secret configuration variables (region names, URLs).</li>
  <li>Even masked, don't <code>echo</code> secrets. A transformed secret (base64, substring) won't be masked.</li>
</ul>

<h2>The automatic <code>GITHUB_TOKEN</code></h2>
<p>Every run gets a temporary token, <code>\${{ secrets.GITHUB_TOKEN }}</code>, that can act on <em>this</em> repo: comment on PRs, push packages to GitHub Container Registry (ghcr.io) and so on. Grant it only what the workflow needs:</p>
${C('yaml', `
  permissions:          # at workflow or job level. Everything not listed is "none".
    contents: read      # read the code
    packages: write     # push images to ghcr.io
`)}
<p>This is the <strong>principle of least privilege</strong>: if a malicious dependency runs in your build, it can only do what the token allows.</p>

<h2>Environment variables and expressions</h2>
${C('yaml', `
  env:                                  # workflow-level: available to every job
    IMAGE: ghcr.io/\${{ github.repository }}
  jobs:
    build:
      env:
        TAG: \${{ github.sha }}          # job-level
      steps:
        - run: echo "Building $IMAGE:$TAG"   # in a shell, read them like normal env vars
`)}

<h2>Building and pushing an image (the standard recipe)</h2>
${C('yaml', `
  - uses: docker/setup-buildx-action@v3
  - uses: docker/login-action@v3
    with:
      registry: ghcr.io
      username: \${{ github.actor }}
      password: \${{ secrets.GITHUB_TOKEN }}
  - uses: docker/build-push-action@v6
    with:
      context: .
      push: \${{ github.event_name == 'push' }}     # PRs build (to test) but don't push
      tags: ghcr.io/\${{ github.repository }}:\${{ github.sha }}
`)}
<div class="callout tip"><p><strong>Tag images with the git commit SHA.</strong> <code>latest</code> tells you nothing. A SHA tag tells you exactly which code is running, and it's the key to "build once, deploy everywhere" (lesson 4.7).</p></div>
`,
        exercises: [
          {
            id: 'gh-image',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'Build and publish a container image',
            scenario:
              '<span class="who">Bramble</span> is a recipe-sharing web app with a Dockerfile in the repo root. Every PR should prove the image still builds, and every push to <code>main</code> should publish it to GitHub Container Registry.',
            tasks: [
              'Trigger on push to <code>main</code>, and on pull requests',
              'Job <code>image</code> on <code>ubuntu-latest</code>, with token permissions <code>contents: read</code> and <code>packages: write</code> (nothing else)',
              'Steps: checkout → <code>docker/setup-buildx-action@v3</code> → <code>docker/login-action@v3</code> to <code>ghcr.io</code> using <code>github.actor</code> and <code>secrets.GITHUB_TOKEN</code> → <code>docker/build-push-action@v6</code>',
              'Push <strong>only</strong> when the event is a push (not a PR)',
              'Tag: <code>ghcr.io/\${{ github.repository }}:\${{ github.sha }}</code>',
              'No passwords or tokens typed directly into the file',
            ],
            starter: `
              name: Image

              on:
                push:
                  branches: [main]
                pull_request:

              jobs:
                image:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
            `,
            solution: `
              name: Image

              on:
                push:
                  branches: [main]
                pull_request:

              jobs:
                image:
                  runs-on: ubuntu-latest
                  permissions:
                    contents: read
                    packages: write
                  steps:
                    - uses: actions/checkout@v4
                    - uses: docker/setup-buildx-action@v3
                    - uses: docker/login-action@v3
                      with:
                        registry: ghcr.io
                        username: \${{ github.actor }}
                        password: \${{ secrets.GITHUB_TOKEN }}
                    - uses: docker/build-push-action@v6
                      with:
                        context: .
                        push: \${{ github.event_name == 'push' }}
                        tags: ghcr.io/\${{ github.repository }}:\${{ github.sha }}
            `,
            checks: [
              {
                label: 'Permissions are exactly <code>contents: read</code> + <code>packages: write</code>',
                test: (c) => {
                  const p = H.get(job(c, 'image'), 'permissions') || c.obj.permissions;
                  if (!H.isMap(p)) return 'Add a permissions: map to the job (or workflow).';
                  return (p.contents === 'read' && p.packages === 'write' && Object.keys(p).length === 2) || 'Only those two. Least privilege.';
                },
              },
              { label: 'Step order: checkout → setup-buildx → login → build-push', test: (c) => { const j = job(c, 'image'); const a = H.usesIdx(j, 'actions/checkout@'), b = H.usesIdx(j, 'docker/setup-buildx-action@v3'), d = H.usesIdx(j, 'docker/login-action@v3'), e = H.usesIdx(j, 'docker/build-push-action@v6'); return (a === 0 && a < b && b < d && d < e) || 'Check that all four actions are present with the right versions and order.'; } },
              {
                label: 'Logs in to ghcr.io with <code>github.actor</code> and <code>secrets.GITHUB_TOKEN</code>',
                test: (c) => {
                  const s = H.uses(job(c, 'image'), 'docker/login-action@');
                  const w = (s && s.with) || {};
                  return (w.registry === 'ghcr.io' && /\$\{\{\s*github\.actor\s*\}\}/.test(w.username || '') && /\$\{\{\s*secrets\.GITHUB_TOKEN\s*\}\}/.test(w.password || '')) || 'Set registry, username and password under with:.';
                },
              },
              { label: 'Pushes only for push events', test: (c) => { const s = H.uses(job(c, 'image'), 'docker/build-push-action@'); const p = String(H.get(s, 'with.push')); return /github\.event_name\s*==\s*'push'/.test(p) || 'push: ${{ github.event_name == \'push\' }}'; } },
              { label: 'Tags the image with the commit SHA on ghcr.io', test: (c) => { const s = H.uses(job(c, 'image'), 'docker/build-push-action@'); const t = String(H.get(s, 'with.tags') || ''); return (/ghcr\.io\//.test(t) && /\$\{\{\s*github\.sha\s*\}\}/.test(t)) || 'Use ghcr.io/${{ github.repository }}:${{ github.sha }}'; } },
              { label: 'No hard-coded credentials', test: (c) => !hasSecretLiteral(c.text) || 'A password/token line has a literal value. Use ${{ secrets.NAME }}.' },
            ],
            hints: ['Copy the recipe from the theory and adapt it.', '<code>permissions:</code> sits at the same level as <code>runs-on:</code> inside the job.'],
          },
          {
            id: 'gh-q-fork',
            kind: 'quiz',
            q: 'Why does GitHub not give repository secrets to workflows triggered by pull requests from forks?',
            options: ['To save money', "Anyone can open a PR from a fork and change the workflow to print or send your secrets", 'Because forks use a different YAML version', "It does give them. That's a myth."],
            answer: 1,
            explain: 'Code from a stranger\'s PR runs in your CI, so it must not see your credentials.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.6 */
      {
        id: 'services-cache',
        title: 'Test databases, caching and keeping CI fast',
        theory: `
<h2>Service containers</h2>
<p>Integration tests need a real database. A job can start <strong>service containers</strong> alongside it, just like Compose:</p>
${C('yaml', `
  jobs:
    test:
      runs-on: ubuntu-latest
      services:
        postgres:
          image: postgres:16
          env:
            POSTGRES_PASSWORD: test
          ports: ["5432:5432"]                       # reachable at localhost:5432 from steps
          options: >-
            --health-cmd "pg_isready -U postgres"
            --health-interval 5s
            --health-retries 10
      env:
        DATABASE_URL: postgresql://postgres:test@localhost:5432/postgres
`)}
<p>The test password is fine here because this throwaway database only exists for the few minutes of the job. <code>options</code> makes the job wait until the database is healthy.</p>

<h2>Caching dependencies</h2>
<p>Downloading dependencies on every run is slow. Most <code>setup-*</code> actions have built-in caching:</p>
${C('yaml', `
  - uses: actions/setup-python@v5
    with:
      python-version: "3.12"
      cache: pip                  # (setup-node: cache: npm)
`)}
<p>For anything else, use <code>actions/cache@v4</code> with a <code>key</code> based on a hash of your lockfile: <code>key: deps-\${{ hashFiles('**/poetry.lock') }}</code>.</p>

<h2>Don't waste runs</h2>
${C('yaml', `
  concurrency:
    group: ci-\${{ github.ref }}       # one group per branch / PR
    cancel-in-progress: true          # a new push cancels the outdated run

  jobs:
    test:
      timeout-minutes: 15             # kill hung jobs (the default is 6 hours!)
`)}
`,
        exercises: [
          {
            id: 'gh-services',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'Integration tests with a real Postgres',
            scenario:
              '<span class="who">Quillmate</span> is a note-taking API (Python + Postgres). Its tests need a real database, and the team is tired of slow, piling-up CI runs.',
            tasks: [
              'Trigger on pull requests',
              'At the workflow level, <code>concurrency</code> grouped by <code>github.ref</code> with <code>cancel-in-progress: true</code>',
              'Job <code>test</code> on <code>ubuntu-latest</code>, with <code>timeout-minutes: 15</code>',
              'Service <code>postgres</code>: image <code>postgres:16</code>, <code>POSTGRES_PASSWORD: test</code>, port <code>5432:5432</code>, and a <code>pg_isready</code> health check in <code>options</code>',
              'Job env <code>DATABASE_URL: postgresql://postgres:test@localhost:5432/postgres</code>',
              'Steps: checkout → setup-python <code>"3.12"</code> with <code>cache: pip</code> → <code>pip install -r requirements.txt</code> → <code>pytest</code>',
            ],
            starter: `
              name: Tests

              on:
                pull_request:

              jobs:
                test:
                  runs-on: ubuntu-latest
            `,
            solution: `
              name: Tests

              on:
                pull_request:

              concurrency:
                group: tests-\${{ github.ref }}
                cancel-in-progress: true

              jobs:
                test:
                  runs-on: ubuntu-latest
                  timeout-minutes: 15
                  services:
                    postgres:
                      image: postgres:16
                      env:
                        POSTGRES_PASSWORD: test
                      ports: ["5432:5432"]
                      options: >-
                        --health-cmd "pg_isready -U postgres"
                        --health-interval 5s
                        --health-retries 10
                  env:
                    DATABASE_URL: postgresql://postgres:test@localhost:5432/postgres
                  steps:
                    - uses: actions/checkout@v4
                    - uses: actions/setup-python@v5
                      with:
                        python-version: "3.12"
                        cache: pip
                    - run: pip install -r requirements.txt
                    - run: pytest
            `,
            checks: [
              { label: 'Concurrency grouped by <code>github.ref</code>, cancelling old runs', test: (c) => { const k = c.obj.concurrency; return (H.isMap(k) && /github\.ref/.test(String(k.group)) && k['cancel-in-progress'] === true) || 'Add a top-level concurrency: map.'; } },
              { label: '<code>timeout-minutes: 15</code> on the job', test: (c) => H.get(job(c, 'test'), 'timeout-minutes') === 15 },
              {
                label: 'postgres:16 service with password, port and health check',
                test: (c) => {
                  const s = H.get(job(c, 'test'), 'services.postgres');
                  if (!s) return 'Add services → postgres under the job.';
                  if (s.image !== 'postgres:16') return 'image: postgres:16';
                  if (H.get(s, 'env.POSTGRES_PASSWORD') !== 'test') return 'env → POSTGRES_PASSWORD: test';
                  if (!H.arr(s.ports).map(String).includes('5432:5432')) return 'ports: ["5432:5432"]';
                  return /--health-cmd\s+["']?pg_isready/.test(String(s.options || '')) || 'options needs --health-cmd "pg_isready ..."';
                },
              },
              { label: '<code>DATABASE_URL</code> points at localhost:5432', test: (c) => H.get(job(c, 'test'), 'env.DATABASE_URL') === 'postgresql://postgres:test@localhost:5432/postgres' || 'From the job\'s point of view, mapped service ports are on localhost.' },
              { label: 'setup-python "3.12" with pip cache', test: (c) => { const s = H.uses(job(c, 'test'), 'actions/setup-python@'); return (!!s && String(H.get(s, 'with.python-version')) === '3.12' && typeof H.get(s, 'with.python-version') === 'string' && H.get(s, 'with.cache') === 'pip') || 'python-version must be the string "3.12", plus cache: pip.'; } },
              { label: 'Installs requirements, then runs pytest', test: (c) => { const j = job(c, 'test'); const a = H.runIdx(j, /pip install -r requirements\.txt/), b = H.runIdx(j, /\bpytest\b/); return (H.usesIdx(j, 'actions/checkout@') === 0 && a >= 0 && b > a) || 'checkout → setup-python → pip install → pytest'; } },
            ],
            hints: ['<code>services:</code>, <code>env:</code> and <code>steps:</code> are all direct children of the job.', '<code>options: &gt;-</code> folds the lines into one string, which is exactly what Docker expects.'],
          },
          {
            id: 'gh-q-cache-key',
            kind: 'quiz',
            q: 'Why should a dependency cache key include <code>hashFiles(\'**/package-lock.json\')</code>?',
            options: ['It makes the cache smaller', 'So the cache is reused while dependencies are unchanged, and rebuilt when the lockfile changes', 'GitHub requires it', 'To encrypt the cache'],
            answer: 1,
          },
        ],
      },

      /* ---------------------------------------------------------------- 3.7 */
      {
        id: 'cd',
        title: 'Continuous deployment: environments, approvals, promotion',
        theory: `
<h2>Environments</h2>
<p>Most teams run several copies of their app:</p>
<table>
  <tr><th>Environment</th><th>Purpose</th><th>Deploys</th></tr>
  <tr><td><strong>dev</strong></td><td>Latest code, may break. Fake data.</td><td>Automatically on every merge to main</td></tr>
  <tr><td><strong>staging</strong> (or beta)</td><td>A production look-alike for final checks</td><td>Automatically after dev passes smoke tests</td></tr>
  <tr><td><strong>production</strong></td><td>Real users, real data</td><td>After a human approves</td></tr>
</table>
<p>In GitHub (<em>Settings → Environments</em>) each environment can have its own secrets, <strong>required reviewers</strong> (the approval gate), wait timers, and rules about which branches may deploy. A job targets an environment like this:</p>
${C('yaml', `
  deploy-prod:
    environment:
      name: production
      url: https://shop.example.com     # shown as a link on the run page
`)}
<p>If <code>production</code> has required reviewers, the job <strong>pauses</strong> until someone approves it in the UI. The approval rule lives in the repo settings, not in the YAML, so a pull request can't remove it.</p>

<h2>Build once, deploy many</h2>
<p>Build the image <strong>once</strong>, tag it with the commit SHA, then deploy <strong>that exact image</strong> to dev, staging and production. Never rebuild for each environment, or production runs something different from what you tested. Only <em>configuration</em> (secrets, URLs, replica counts) changes between environments.</p>
${C('text', `
  commit 3f2c1ab ─▶ build image app:3f2c1ab ─▶ dev ─▶ staging ─▶ [approve] ─▶ production
                                                    (same app:3f2c1ab everywhere)
`)}

<h2>Deployment strategies</h2>
<table>
  <tr><th>Strategy</th><th>How</th><th>Trade-off</th></tr>
  <tr><td>Recreate</td><td>Stop old, start new</td><td>Simple, but has downtime</td></tr>
  <tr><td>Rolling</td><td>Replace instances a few at a time</td><td>No downtime. The default in Kubernetes.</td></tr>
  <tr><td>Blue/green</td><td>Run the new version alongside the old, then switch traffic</td><td>Instant rollback, but double the resources while switching</td></tr>
  <tr><td>Canary</td><td>Send 5% of traffic to the new version, watch metrics, then increase</td><td>Safest, but needs good monitoring</td></tr>
</table>
<p><strong>Rollback</strong> = deploy the previous SHA again. Because images are immutable and tagged by SHA, this is quick and boring, which is exactly what you want at 2 a.m.</p>
`,
        exercises: [
          {
            id: 'gh-cd',
            kind: 'code',
            lang: 'yaml',
            preview: 'workflow',
            title: 'Promote one build through three environments',
            scenario:
              '<span class="who">Harbor Pay</span> is a payments dashboard. Their deploy script is <code>./deploy.sh &lt;environment&gt; &lt;image-tag&gt;</code>. Build the delivery pipeline.',
            tasks: [
              'Trigger on push to <code>main</code>, plus a manual trigger',
              'Job <code>build</code>: builds and pushes the image tagged with <code>\${{ github.sha }}</code> (a single <code>run:</code> step with <code>docker build</code> and <code>docker push</code> is fine here)',
              'Job <code>deploy-dev</code>: needs build, environment <code>dev</code>, runs <code>./deploy.sh dev \${{ github.sha }}</code>',
              'Job <code>deploy-staging</code>: needs deploy-dev, environment <code>staging</code>, runs <code>./deploy.sh staging \${{ github.sha }}</code>',
              'Job <code>deploy-prod</code>: needs deploy-staging, environment <code>production</code> with url <code>https://pay.example.com</code>, runs <code>./deploy.sh production \${{ github.sha }}</code>',
              'Deploy jobs must <strong>not</strong> build images (build once!). Every job checks out the code (the deploy script lives in the repo).',
            ],
            starter: `
              name: Deliver

              on:
                push:
                  branches: [main]
                workflow_dispatch:

              jobs:
                build:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: |
                        docker build -t registry.example.com/harbor-pay:\${{ github.sha }} .
                        docker push registry.example.com/harbor-pay:\${{ github.sha }}
            `,
            solution: `
              name: Deliver

              on:
                push:
                  branches: [main]
                workflow_dispatch:

              jobs:
                build:
                  runs-on: ubuntu-latest
                  steps:
                    - uses: actions/checkout@v4
                    - run: |
                        docker build -t registry.example.com/harbor-pay:\${{ github.sha }} .
                        docker push registry.example.com/harbor-pay:\${{ github.sha }}

                deploy-dev:
                  needs: build
                  runs-on: ubuntu-latest
                  environment: dev
                  steps:
                    - uses: actions/checkout@v4
                    - run: ./deploy.sh dev \${{ github.sha }}

                deploy-staging:
                  needs: deploy-dev
                  runs-on: ubuntu-latest
                  environment: staging
                  steps:
                    - uses: actions/checkout@v4
                    - run: ./deploy.sh staging \${{ github.sha }}

                deploy-prod:
                  needs: deploy-staging
                  runs-on: ubuntu-latest
                  environment:
                    name: production
                    url: https://pay.example.com
                  steps:
                    - uses: actions/checkout@v4
                    - run: ./deploy.sh production \${{ github.sha }}
            `,
            checks: [
              { label: 'Triggers: push to main + workflow_dispatch', test: (c) => { const o = H.on(c.obj); return (H.arr(H.get(o, 'push.branches')).includes('main') && 'workflow_dispatch' in o); } },
              { label: 'Chain: build → deploy-dev → deploy-staging → deploy-prod', test: (c) => (H.needs(job(c, 'deploy-dev')).includes('build') && H.needs(job(c, 'deploy-staging')).includes('deploy-dev') && H.needs(job(c, 'deploy-prod')).includes('deploy-staging')) || 'Each deploy job needs the one before it.' },
              {
                label: 'Environments dev, staging, production (with url)',
                test: (c) => {
                  const env = (n) => { const e = H.get(job(c, n), 'environment'); return typeof e === 'string' ? e : H.get(e, 'name'); };
                  if (env('deploy-dev') !== 'dev' || env('deploy-staging') !== 'staging' || env('deploy-prod') !== 'production') return 'Set environment on each deploy job.';
                  return H.get(job(c, 'deploy-prod'), 'environment.url') === 'https://pay.example.com' || 'production needs the long form: name + url.';
                },
              },
              {
                label: 'Each deploy runs <code>./deploy.sh &lt;env&gt; ${{ github.sha }}</code>',
                test: (c) => {
                  const map = { 'deploy-dev': 'dev', 'deploy-staging': 'staging', 'deploy-prod': 'production' };
                  for (const [j, e] of Object.entries(map)) if (!H.run(job(c, j), new RegExp(`\\./deploy\\.sh ${e} \\$\\{\\{\\s*github\\.sha\\s*\\}\\}`))) return `${j} should run ./deploy.sh ${e} \${{ github.sha }}`;
                  return true;
                },
              },
              { label: 'Build once: no <code>docker build</code> in deploy jobs', test: (c) => !['deploy-dev', 'deploy-staging', 'deploy-prod'].some((j) => H.run(job(c, j), /docker (build|buildx)/)) || "Deploy the image that was already built. Don't rebuild it." },
              { label: 'Every job checks out the code and has runs-on', test: (c) => ['build', 'deploy-dev', 'deploy-staging', 'deploy-prod'].every((j) => H.get(job(c, j), 'runs-on') && H.usesIdx(job(c, j), 'actions/checkout@') === 0) || 'Each job is a fresh machine, so deploy.sh isn\'t there until you check out.' },
            ],
            hints: ['Short form: <code>environment: dev</code>. Long form: <code>environment:</code> then indented <code>name:</code> and <code>url:</code>.', 'The simulator should show four columns, one per stage.'],
          },
          {
            id: 'gh-q-approval',
            kind: 'quiz',
            q: 'Where do you configure "a team lead must approve before deploy-prod runs"?',
            options: [
              'In the workflow YAML with <code>approve: true</code>',
              'Repo Settings → Environments → production → Required reviewers',
              'In the Dockerfile',
              'By adding <code>if: false</code>',
            ],
            answer: 1,
            explain: 'The rule lives outside the YAML, so nobody can bypass it by editing the workflow in a pull request.',
          },
          {
            id: 'gh-q-buildonce',
            kind: 'quiz',
            q: 'Why deploy the same SHA-tagged image to every environment instead of rebuilding for each one?',
            options: [
              'It is cheaper on storage',
              'Rebuilding can pull different dependency versions, so production would run code you never tested',
              'Registries forbid duplicate images',
              'Kubernetes requires it',
            ],
            answer: 1,
            explain: 'Build once, then promote the same artifact. Only configuration differs between environments.',
          },
        ],
      },
    ],
  });
})();
