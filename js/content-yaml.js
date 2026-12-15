/* Module 1 — YAML */
(function () {
  const { C } = LAB;

  LAB.addModule({
    id: 'yaml',
    title: 'YAML from zero',
    blurb: 'The language of Docker Compose, GitHub Actions and Kubernetes: keys and values, lists, nesting, strings, anchors and debugging.',
    lessons: [
      /* ---------------------------------------------------------------- 1.1 */
      {
        id: 'basics',
        title: 'Keys, values and types',
        theory: `
<p><strong>YAML</strong> ("YAML Ain't Markup Language") is a way of writing structured data that humans can read. In DevOps almost every config file is YAML: <code>docker-compose.yml</code>, GitHub Actions workflows, Kubernetes manifests, Ansible playbooks, Helm values. Learn it properly once and every one of those tools becomes easier.</p>

<p>YAML describes the same kind of data as JSON. In fact any JSON file is also valid YAML. YAML just drops most of the brackets and quotes and uses <strong>indentation</strong> instead.</p>

${C('yaml', `
  # A comment starts with #. YAML ignores it.
  name: Ada Lovelace      # key: value
  age: 36
  is_admin: true
  nickname: null
`)}
<p>is exactly the same data as this JSON:</p>
${C('json', `{ "name": "Ada Lovelace", "age": 36, "is_admin": true, "nickname": null }`)}

<h2>The one rule you must never forget</h2>
<p>A key and its value are separated by a colon <strong>followed by a space</strong>: <code>name: Ada</code>. Without the space, <code>name:Ada</code> is not a key/value pair at all, just the single text <code>"name:Ada"</code>.</p>

<h2>Scalar types</h2>
<p>A single value is called a <em>scalar</em>. YAML guesses its type from how it looks:</p>
<table>
  <tr><th>You write</th><th>YAML reads it as</th><th>Notes</th></tr>
  <tr><td><code>city: Pune</code></td><td>string <code>"Pune"</code></td><td>Most text doesn't need quotes</td></tr>
  <tr><td><code>city: "Pune"</code></td><td>string <code>"Pune"</code></td><td>Quotes are allowed and sometimes required (lesson 2.3)</td></tr>
  <tr><td><code>seats: 24</code></td><td>number <code>24</code></td><td>Integer</td></tr>
  <tr><td><code>price: 3.5</code></td><td>number <code>3.5</code></td><td>Decimal</td></tr>
  <tr><td><code>open: true</code></td><td>boolean</td><td><code>true</code> / <code>false</code></td></tr>
  <tr><td><code>manager: null</code> or <code>manager: ~</code> or <code>manager:</code></td><td>null</td><td>An empty value is null</td></tr>
</table>

<div class="callout warn"><p><strong>Watch out:</strong> <code>version: 1.10</code> is the <em>number</em> 1.1, not the text "1.10". YAML strips the trailing zero, because to a number parser 1.10 and 1.1 are the same. Version numbers belong in quotes: <code>version: "1.10"</code>.</p></div>

<h2>Keys</h2>
<ul>
  <li>Keys are case-sensitive: <code>Name</code> and <code>name</code> are different keys.</li>
  <li>Each key may appear only once in the same map.</li>
  <li>Use letters, numbers, <code>_</code> and <code>-</code>. Tools each have their own naming style: Compose uses <code>snake_case</code>, GitHub Actions uses <code>kebab-case</code> (<code>runs-on</code>), and Kubernetes uses <code>camelCase</code> (<code>containerPort</code>).</li>
</ul>

<div class="callout tip"><p>In every exercise, the panel on the right shows <strong>what the parser sees</strong> as JSON. Keep an eye on it as you type. It's the fastest way to build intuition.</p></div>
`,
        exercises: [
          {
            id: 'yaml-q-colon',
            kind: 'quiz',
            q: 'Which line is a valid YAML key/value pair with key <code>name</code> and value <code>Ada</code>?',
            options: ['<code>name:Ada</code>', '<code>name: Ada</code>', '<code>name = Ada</code>', '<code>"name" -> Ada</code>'],
            answer: 1,
            wrongWhy: [
              'Without a space after the colon, this is the single string "name:Ada".',
              '',
              '<code>=</code> is INI/TOML style, not YAML.',
              'YAML has no <code>-></code> operator.',
            ],
            explain: 'A key, a colon, then <strong>a space</strong>, then the value.',
          },
          {
            id: 'yaml-cafe',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Settings for a café kiosk',
            scenario:
              '<span class="who">Brew &amp; Byte</span> is a small café whose self-ordering kiosk reads its settings from a YAML file. Write that file.',
            tasks: [
              '<code>cafe</code> is the text <code>Brew &amp; Byte</code>',
              '<code>city</code> is the text <code>Pune</code>',
              '<code>seats</code> is the number <code>24</code>',
              '<code>rating</code> is the number <code>4.6</code>',
              '<code>open_on_sundays</code> is the boolean <code>true</code>',
              '<code>wifi_password</code> is empty (null)',
            ],
            starter: `
              # Write the kiosk settings below. One key per line.
            `,
            solution: `
              cafe: Brew & Byte
              city: Pune
              seats: 24
              rating: 4.6
              open_on_sundays: true
              wifi_password: null
            `,
            expect: { cafe: 'Brew & Byte', city: 'Pune', seats: 24, rating: 4.6, open_on_sundays: true, wifi_password: null },
            hints: [
              'Each line looks like <code>key: value</code>. Don\'t forget the space after the colon.',
              'Numbers and <code>true</code> need no quotes. For null you can write <code>null</code>, <code>~</code>, or nothing at all after the colon.',
            ],
          },
          {
            id: 'yaml-q-version',
            kind: 'quiz',
            q: 'A pipeline file says <code>python-version: 3.10</code>. What does the YAML parser give the tool?',
            options: ['The text "3.10"', 'The number 3.1', 'An error', 'The number 3.10, unchanged'],
            answer: 1,
            explain:
              'Numbers lose trailing zeros, so your CI quietly installs Python 3.1. This is a real, common bug. Write <code>python-version: "3.10"</code>.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 1.2 */
      {
        id: 'lists-nesting',
        title: 'Lists and nesting',
        theory: `
<h2>Nesting with indentation</h2>
<p>To put a map <em>inside</em> another map, indent the child keys under the parent key. Use <strong>2 spaces</strong>, which is the convention everywhere in DevOps.</p>
${C('yaml', `
  database:
    host: db.internal
    port: 5432
    credentials:
      user: app
      password_file: /run/secrets/db
`)}
<p>Siblings must line up exactly. <code>host</code> and <code>port</code> are both children of <code>database</code> because they share the same indentation.</p>

<h2>Lists</h2>
<p>A list item starts with a dash and a space: <code>- </code>.</p>
${C('yaml', `
  toppings:
    - cheese
    - basil
    - olives
`)}
<p>gives <code>{"toppings": ["cheese", "basil", "olives"]}</code>.</p>

<h2>Lists of maps (the most common shape in DevOps)</h2>
<p>Each item can be a whole map. The first key goes on the same line as the dash, and the other keys line up under it:</p>
${C('yaml', `
  steps:
    - name: Check out code
      uses: actions/checkout@v4
    - name: Run tests
      run: npm test
`)}
${C('json', `{"steps": [ {"name": "Check out code", "uses": "actions/checkout@v4"},
            {"name": "Run tests", "run": "npm test"} ]}`)}
<p>Notice that <code>uses</code> lines up with <code>name</code>, not with the dash. That's how YAML knows both keys belong to the same list item.</p>

<h2>Flow style (JSON-like, on one line)</h2>
<p>Short lists and maps can be written inline. You'll see this a lot in GitHub Actions: <code>branches: [main, develop]</code>.</p>
${C('yaml', `
  ports: [80, 443]
  labels: {app: web, tier: frontend}
`)}

<div class="callout"><p><strong>Indentation of the dash:</strong> both styles below are valid and mean the same thing. Pick one and be consistent within a file.</p></div>
${C('yaml', `
  fruits:          fruits:
    - apple        - apple
    - banana       - banana
`)}
`,
        exercises: [
          {
            id: 'yaml-pets',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'A game config with nested data',
            scenario:
              '<span class="who">Pixel Pets</span> is a tiny multiplayer game. The game server loads its pets and settings from YAML. Write the file so it produces exactly this data:',
            tasks: [
              '<code>game</code>: <code>Pixel Pets</code>, <code>max_players</code>: <code>4</code>',
              '<code>pets</code>: a list of two pets. <strong>Mochi</strong> (species <code>cat</code>, tricks <code>jump</code> and <code>purr</code>) and <strong>Bolt</strong> (species <code>dog</code>, tricks <code>fetch</code>)',
              '<code>settings</code> → <code>difficulty</code>: <code>easy</code>, and <code>sound</code> → <code>music</code>: <code>0.5</code>, <code>effects</code>: <code>0.8</code>',
            ],
            starter: `
              game: Pixel Pets
              max_players: 4
              pets:
                - name: Mochi
                  # continue here...
            `,
            solution: `
              game: Pixel Pets
              max_players: 4
              pets:
                - name: Mochi
                  species: cat
                  tricks:
                    - jump
                    - purr
                - name: Bolt
                  species: dog
                  tricks: [fetch]
              settings:
                difficulty: easy
                sound:
                  music: 0.5
                  effects: 0.8
            `,
            expect: {
              game: 'Pixel Pets',
              max_players: 4,
              pets: [
                { name: 'Mochi', species: 'cat', tricks: ['jump', 'purr'] },
                { name: 'Bolt', species: 'dog', tricks: ['fetch'] },
              ],
              settings: { difficulty: 'easy', sound: { music: 0.5, effects: 0.8 } },
            },
            hints: [
              'Inside a list item, <code>species</code> must line up exactly with <code>name</code> (2 spaces past the dash).',
              '<code>tricks</code> is itself a list, so indent its <code>- </code> items under it. Or use flow style: <code>tricks: [jump, purr]</code>.',
              '<code>settings</code> goes back to column 0, since it is a top-level key.',
            ],
          },
          {
            id: 'yaml-json2yaml',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Translate JSON into YAML',
            scenario: `<span class="who">Rocket Roasters</span> delivers coffee beans. Their old system exported routes as JSON, and the new one wants YAML. Convert this:<pre class="code"><code>{
  "depot": "North",
  "vans": 2,
  "routes": [
    { "id": "R1", "stops": ["Baner", "Aundh"], "express": true },
    { "id": "R2", "stops": ["Kothrud"], "express": false }
  ],
  "driver_contacts": { "R1": "Asha", "R2": "Ravi" }
}</code></pre>`,
            tasks: ['Write it in YAML block style (no curly braces), except that short lists like <code>stops</code> may use <code>[...]</code>.'],
            starter: `
              depot: North
            `,
            solution: `
              depot: North
              vans: 2
              routes:
                - id: R1
                  stops: [Baner, Aundh]
                  express: true
                - id: R2
                  stops: [Kothrud]
                  express: false
              driver_contacts:
                R1: Asha
                R2: Ravi
            `,
            expect: {
              depot: 'North',
              vans: 2,
              routes: [
                { id: 'R1', stops: ['Baner', 'Aundh'], express: true },
                { id: 'R2', stops: ['Kothrud'], express: false },
              ],
              driver_contacts: { R1: 'Asha', R2: 'Ravi' },
            },
            checks: [
              { label: 'Uses block style for maps (no <code>{ }</code>)', test: (c) => !/[{}]/.test(c.text) || 'Write the maps with indentation instead of curly braces.' },
            ],
            hints: ['Every <code>{ ... }</code> object becomes indented <code>key: value</code> lines, and every array item becomes a <code>- </code> line.'],
          },
          {
            id: 'yaml-q-dash',
            kind: 'quiz',
            q: 'In a list of maps, which key must line up with <code>name</code>?<pre class="code"><code>- name: build\n  ???: npm run build</code></pre>',
            options: [
              'It must line up with the dash <code>-</code>',
              'It must line up with <code>name</code> (2 spaces past the dash)',
              'Any indentation works as long as it is deeper than the dash',
            ],
            answer: 1,
            explain:
              'All keys of one list item share the same column, the column where the first key started. If you line it up with the dash instead, it starts a new map that YAML can\'t attach anywhere, so you get a parse error.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 1.3 */
      {
        id: 'strings',
        title: 'Strings, quotes and multi-line text',
        theory: `
<h2>When do you need quotes?</h2>
<p>Usually you don't. You need them when the text <strong>looks like something else</strong> or contains YAML's special characters:</p>
<table>
  <tr><th>Situation</th><th>Wrong</th><th>Right</th></tr>
  <tr><td>Contains <code>: </code> (colon + space)</td><td><code>title: Part 2: The Return</code></td><td><code>title: "Part 2: The Return"</code></td></tr>
  <tr><td>Contains <code> #</code> (would start a comment)</td><td><code>tag: #launch</code></td><td><code>tag: "#launch"</code></td></tr>
  <tr><td>Starts with <code>* &amp; ! % @ \` { [ | &gt;</code></td><td><code>unit: %</code></td><td><code>unit: "%"</code></td></tr>
  <tr><td>Looks like a number</td><td><code>version: 1.10</code>, <code>zip: 01234</code></td><td><code>"1.10"</code>, <code>"01234"</code></td></tr>
  <tr><td>Looks like a boolean / null</td><td><code>answer: yes</code>, <code>country: NO</code></td><td><code>"yes"</code>, <code>"NO"</code></td></tr>
  <tr><td>Looks like a date</td><td><code>release: 2025-01-31</code></td><td><code>"2025-01-31"</code></td></tr>
</table>

<div class="callout warn"><p><strong>The "Norway problem".</strong> Older YAML 1.1 parsers (PyYAML, Go's yaml v2, which is used by many Kubernetes tools) read <code>yes</code>, <code>no</code>, <code>on</code>, <code>off</code>, <code>y</code> and <code>n</code> as booleans. So <code>country: NO</code> (Norway) becomes <code>false</code>. Newer YAML 1.2 parsers (like the one in this lab) treat them as text. Because you never know which parser a tool uses, <strong>quote any value that could be misread</strong>.</p></div>

<h2>Single vs double quotes</h2>
${C('yaml', `
  a: 'single quotes: everything is literal, \\n stays as backslash-n'
  b: "double quotes: escapes work, \\n becomes a newline"
  c: 'to write a single quote inside, double it: it''s'
`)}
<p>Rule of thumb: use double quotes, unless the text has backslashes you want to keep (Windows paths, regexes). Then use single quotes.</p>

<h2>Multi-line text: <code>|</code> and <code>&gt;</code></h2>
<p>This comes up all the time for shell scripts in CI pipelines.</p>
${C('yaml', `
  script: |          # LITERAL: keeps every newline
    npm ci
    npm test
  summary: >         # FOLDED: joins lines with spaces
    This text is written on
    two lines but becomes one.
`)}
${C('json', `{ "script": "npm ci\\nnpm test\\n",
  "summary": "This text is written on two lines but becomes one.\\n" }`)}
<p>Both keep <strong>one trailing newline</strong> by default. Add a <em>chomping indicator</em> to change that:</p>
<table>
  <tr><th>Indicator</th><th>Effect on the final newline</th></tr>
  <tr><td><code>|</code> / <code>&gt;</code></td><td>keep exactly one (the default, called "clip")</td></tr>
  <tr><td><code>|-</code> / <code>&gt;-</code></td><td>remove it ("strip")</td></tr>
  <tr><td><code>|+</code> / <code>&gt;+</code></td><td>keep all trailing blank lines too ("keep")</td></tr>
</table>
`,
        exercises: [
          {
            id: 'yaml-quotes',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Rescue the cinema config',
            scenario:
              '<span class="who">Starlight Cinema</span>\'s kiosk crashes on start-up. A teammate wrote this file without quotes. Fix it so every value is read as <strong>text</strong>, exactly as the comments say. Watch the JSON preview to see what the parser currently gets.',
            starter: `
              title: Movie night: Part 2    # should be the text  Movie night: Part 2
              hashtag: #starlight            # should be the text  #starlight
              version: 1.10                  # should be the text  1.10
              zip: 01234                     # should be the text  01234
              country: NO                    # should be the text  NO
              screen_ratio: 16:9             # should be the text  16:9
            `,
            solution: `
              title: "Movie night: Part 2"
              hashtag: "#starlight"
              version: "1.10"
              zip: "01234"
              country: "NO"
              screen_ratio: "16:9"
            `,
            expect: { title: 'Movie night: Part 2', hashtag: '#starlight', version: '1.10', zip: '01234', country: 'NO', screen_ratio: '16:9' },
            checks: [
              {
                label: '<code>country</code> is quoted, so it is safe in YAML 1.1 parsers too',
                test: (c) => /country:\s*["']NO["']/.test(c.text) || 'This parser happens to read NO as text, but many DevOps tools would read it as false. Quote it.',
              },
            ],
            hints: [
              'Start with line 1: the extra <code>: </code> breaks it. Wrap the whole value in double quotes.',
              'Without quotes, <code>#starlight</code> is a comment, so the value becomes null.',
              '<code>16:9</code> without quotes is fine in YAML 1.2, but YAML 1.1 reads it as a base-60 number (976)! Quote it.',
            ],
          },
          {
            id: 'yaml-multiline',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Multi-line messages and a script',
            scenario: '<span class="who">Starlight Cinema</span> also needs its screen messages and a deployment script.',
            tasks: [
              '<code>welcome</code>: two lines kept as two lines: <code>Welcome to Starlight!</code> and <code>Please show your ticket.</code>, ending with one newline. Use <code>|</code>.',
              '<code>footer</code>: write it on two lines, <code>Doors open at 7pm</code> and <code>and popcorn is free.</code>, but it must become <strong>one</strong> line joined by a space, ending with one newline. Use <code>&gt;</code>.',
              '<code>deploy_script</code>: the three lines <code>set -e</code>, <code>npm ci</code>, <code>npm run build</code>, with <strong>no</strong> trailing newline. Use <code>|-</code>.',
            ],
            starter: `
              welcome: |
                Welcome to Starlight!
            `,
            solution: `
              welcome: |
                Welcome to Starlight!
                Please show your ticket.
              footer: >
                Doors open at 7pm
                and popcorn is free.
              deploy_script: |-
                set -e
                npm ci
                npm run build
            `,
            expect: {
              welcome: 'Welcome to Starlight!\nPlease show your ticket.\n',
              footer: 'Doors open at 7pm and popcorn is free.\n',
              deploy_script: 'set -e\nnpm ci\nnpm run build',
            },
            hints: [
              'The text under <code>|</code> or <code>&gt;</code> must be indented more than the key.',
              'For "no trailing newline", add a minus sign: <code>|-</code>.',
            ],
          },
          {
            id: 'yaml-q-folded',
            kind: 'quiz',
            q: 'Which block style would you use for a multi-line shell script in a CI step, where each line must stay a separate command?',
            options: ['<code>&gt;</code> (folded)', '<code>|</code> (literal)', 'Double quotes on one long line', "It doesn't matter"],
            answer: 1,
            wrongWhy: ['Folded joins the lines with spaces, so your commands would run together into one broken command.', '', 'Possible with <code>\\n</code>, but hard to read and easy to break.', 'It matters a lot: <code>&gt;</code> merges the lines.'],
            explain: '<code>run: |</code> is the standard way to write multi-command steps in GitHub Actions.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 1.4 */
      {
        id: 'anchors',
        title: "Don't repeat yourself: anchors and aliases",
        theory: `
<p>Config files often repeat the same block (environment variables, resource limits, default settings). YAML can define a block once and reuse it.</p>
<ul>
  <li><code>&amp;name</code> is an <strong>anchor</strong>: it gives this value a name.</li>
  <li><code>*name</code> is an <strong>alias</strong>: "paste the value named <em>name</em> here".</li>
  <li><code>&lt;&lt;: *name</code> is a <strong>merge key</strong>: copy all the keys of that map into this map. You can then override some of them.</li>
</ul>
${C('yaml', `
  defaults: &defaults
    image: shop:1.4
    restart: always
    memory: 256m

  web:
    <<: *defaults          # copy all three keys...
    memory: 512m           # ...then override one

  worker:
    <<: *defaults
`)}
<p>The parser expands this to:</p>
${C('json', `{ "defaults": {...},
  "web":    { "image": "shop:1.4", "restart": "always", "memory": "512m" },
  "worker": { "image": "shop:1.4", "restart": "always", "memory": "256m" } }`)}

<h2>Where you'll meet this</h2>
<ul>
  <li><strong>Docker Compose</strong> supports anchors well, and has "extension fields": top-level keys starting with <code>x-</code> that Compose ignores. They're the conventional place to keep anchors: <code>x-common-env: &amp;common-env</code>.</li>
  <li><strong>Kubernetes / Helm</strong>: anchors work in plain YAML, but Helm templates are usually the better tool for reuse.</li>
  <li>Support varies between tools and versions. Check the tool's documentation before relying on anchors in a pipeline file.</li>
</ul>
<div class="callout warn"><p>An alias pastes a <em>copy</em> of the data at parse time. It isn't a live link, and the tool reading the file never sees the anchor names.</p></div>
`,
        exercises: [
          {
            id: 'yaml-anchors',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Three environments, one set of defaults',
            scenario:
              '<span class="who">CloudKitchen</span> runs its ordering API in three environments. Each one has the same defaults with a couple of overrides. Write the defaults <strong>only once</strong>.',
            tasks: [
              '<code>defaults</code>: <code>timeout: 30</code>, <code>retries: 3</code>, <code>log_level: info</code>. Give it an anchor.',
              '<code>environments.dev</code>: the defaults, but <code>log_level: debug</code>',
              '<code>environments.staging</code>: exactly the defaults',
              '<code>environments.prod</code>: the defaults, but <code>retries: 5</code>',
            ],
            starter: `
              defaults:
                timeout: 30
                retries: 3
                log_level: info

              environments:
                dev:
            `,
            solution: `
              defaults: &defaults
                timeout: 30
                retries: 3
                log_level: info

              environments:
                dev:
                  <<: *defaults
                  log_level: debug
                staging:
                  <<: *defaults
                prod:
                  <<: *defaults
                  retries: 5
            `,
            expect: {
              defaults: { timeout: 30, retries: 3, log_level: 'info' },
              environments: {
                dev: { timeout: 30, retries: 3, log_level: 'debug' },
                staging: { timeout: 30, retries: 3, log_level: 'info' },
                prod: { timeout: 30, retries: 5, log_level: 'info' },
              },
            },
            checks: [
              { label: 'Defines an anchor with <code>&amp;</code>', test: (c) => /&[\w-]+/.test(c.text) },
              { label: 'Uses merge keys <code>&lt;&lt;: *name</code>', test: (c) => (c.text.match(/<<:\s*\*[\w-]+/g) || []).length >= 3 || 'Each of the three environments should merge the defaults.' },
              { label: '<code>timeout</code> is written only once', test: (c) => (c.text.match(/^\s*timeout\s*:/gm) || []).length === 1 || 'Don\'t copy the defaults. Merge them.' },
            ],
            hints: ['Put <code>&amp;defaults</code> after <code>defaults:</code> on the same line.', 'Under each environment write <code>&lt;&lt;: *defaults</code>, then any overriding keys.'],
          },
          {
            id: 'yaml-q-alias',
            kind: 'quiz',
            q: 'What does <code>*base</code> do?',
            options: ['Defines a reusable block named base', 'Pastes the value that was anchored as <code>&amp;base</code>', 'Multiplies the value', 'Marks the value as required'],
            answer: 1,
            explain: '<code>&amp;</code> defines (anchor), <code>*</code> references (alias), and <code>&lt;&lt;:</code> merges a map.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 1.5 */
      {
        id: 'debugging',
        title: 'Multiple documents and debugging errors',
        theory: `
<h2>Several documents in one file: <code>---</code></h2>
<p>A line with just <code>---</code> starts a new document. Kubernetes uses this constantly to keep a Deployment and its Service in one file.</p>
${C('yaml', `
  kind: Deployment
  name: web
  ---
  kind: Service
  name: web
`)}

<h2>Indentation rules</h2>
<ol>
  <li><strong>Spaces only.</strong> A tab character anywhere in the indentation is a syntax error.</li>
  <li>Children must be indented <em>more</em> than their parent.</li>
  <li>Siblings must be indented <em>exactly the same</em>.</li>
  <li>The number of spaces doesn't matter to YAML, but consistency does. Use 2.</li>
</ol>

<h2>Reading parser errors</h2>
<table>
  <tr><th>Error message (roughly)</th><th>Usual cause</th></tr>
  <tr><td><em>bad indentation of a mapping entry</em></td><td>A key is indented differently from its siblings, or there's an unquoted <code>: </code> inside a value</td></tr>
  <tr><td><em>tab characters must not be used in indentation</em></td><td>A tab sneaked in, often from copy-pasting</td></tr>
  <tr><td><em>can not read a block mapping entry</em></td><td>A line with no <code>key: value</code> shape, e.g. <code>port:8080</code> (missing space)</td></tr>
  <tr><td><em>duplicated mapping key</em></td><td>The same key appears twice in one map</td></tr>
  <tr><td><em>end of the stream or a document separator is expected</em></td><td>A line is indented less than it should be, or content is left over after the main structure</td></tr>
</table>
<div class="callout tip"><p><strong>Debugging technique:</strong> the line number in an error is where the parser <em>noticed</em> the problem. The real mistake is often a line or two above it. Real-world helpers are <code>yamllint</code>, the VS Code YAML extension (red squiggles as you type), and <code>yq</code> for querying YAML from the command line.</p></div>
`,
        exercises: [
          {
            id: 'yaml-fixit',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Fix the greenhouse sensors file',
            scenario:
              '<span class="who">Sunny Side Greenhouse</span> monitors its plants with sensors. Their config has <strong>four</strong> mistakes. Fix them until it parses to the data below. The red line number in the gutter shows where the parser gets stuck.<pre class="code"><code>{ "greenhouse": "Sunny Side",\n  "sensors": [ {"id": "t1", "type": "temperature", "unit": "C"},\n               {"id": "h1", "type": "humidity", "unit": "%"} ],\n  "alerts": { "email": "ops@example.com", "threshold": 45 } }</code></pre>',
            starter: 'greenhouse: Sunny Side\nsensors:\n  - id: t1\n    type: temperature\n     unit: C\n  - id: h1\n\ttype: humidity\n    unit: %\nalerts:\n  email: ops@example.com\n  threshold:45\n',
            solution: `
              greenhouse: Sunny Side
              sensors:
                - id: t1
                  type: temperature
                  unit: C
                - id: h1
                  type: humidity
                  unit: "%"
              alerts:
                email: ops@example.com
                threshold: 45
            `,
            expect: {
              greenhouse: 'Sunny Side',
              sensors: [
                { id: 't1', type: 'temperature', unit: 'C' },
                { id: 'h1', type: 'humidity', unit: '%' },
              ],
              alerts: { email: 'ops@example.com', threshold: 45 },
            },
            checks: [{ label: 'No tab characters', test: (c) => !/\t/.test(c.text) || 'There is still a tab character. Replace it with spaces.' }],
            hints: [
              'Line 5: <code>unit</code> has one space too many compared with <code>type</code>.',
              'Line 7 starts with a TAB. Delete the indentation and retype it with spaces.',
              '<code>%</code> is a special character at the start of a value, so quote it.',
              '<code>threshold:45</code> is missing the space after the colon.',
            ],
          },
          {
            id: 'yaml-multidoc',
            kind: 'code',
            lang: 'yaml',
            preview: 'json',
            title: 'Two documents in one file',
            scenario: 'The <span class="who">Pixel Pets</span> admin tool imports one pet per YAML document. Put both pets in one file.',
            tasks: [
              'Document 1: <code>kind: Pet</code>, <code>name: Mochi</code>, <code>age: 2</code>',
              'Document 2: <code>kind: Pet</code>, <code>name: Bolt</code>, <code>age: 5</code>',
              'Separate them with <code>---</code>',
            ],
            starter: `
              kind: Pet
              name: Mochi
              age: 2
            `,
            solution: `
              kind: Pet
              name: Mochi
              age: 2
              ---
              kind: Pet
              name: Bolt
              age: 5
            `,
            multiDoc: true,
            expect: [
              { kind: 'Pet', name: 'Mochi', age: 2 },
              { kind: 'Pet', name: 'Bolt', age: 5 },
            ],
            hints: ['Without <code>---</code>, a second <code>kind:</code> is a duplicate key in the same map, which is an error.'],
          },
          {
            id: 'yaml-q-tabs',
            kind: 'quiz',
            q: 'You copy a YAML snippet from a chat app and get <em>"tab characters must not be used in indentation"</em>. What\'s the fix?',
            options: [
              'Switch to 4-space indentation',
              'Replace the tab characters in the indentation with spaces (and set your editor to insert spaces for Tab)',
              'Wrap the file in quotes',
              'Add <code>---</code> at the top',
            ],
            answer: 1,
            explain: 'YAML only allows spaces for indentation. Editors like VS Code can convert tabs for you: "Convert Indentation to Spaces".',
          },
        ],
      },
    ],
  });
})();
