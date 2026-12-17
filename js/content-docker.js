/* Module 4 — Docker & Docker Compose */
(function () {
  const { C, H } = LAB;

  // Commands are checked with regexes. Lookaheads (?=...) let flags come in any order.
  const has = (re) => `(?=.*${re})`;

  LAB.addModule({
    id: 'docker',
    title: 'Docker & Compose',
    blurb: 'Containers, images, Dockerfiles, layers and caching, volumes and networks, then whole apps with Docker Compose.',
    lessons: [
      /* ---------------------------------------------------------------- 4.1 */
      {
        id: 'containers',
        title: 'Containers, images and your first commands',
        theory: `
<h2>The problem Docker solves</h2>
<p>"It works on my machine" happens because every machine is different: OS version, Python/Node version, system libraries, environment variables. Docker packages your app <strong>together with everything it needs</strong> into one unit that runs the same way everywhere: your laptop, a teammate's laptop, the school server, Azure.</p>

<h2>Four words to know</h2>
<table>
  <tr><th>Term</th><th>What it is</th><th>Analogy</th></tr>
  <tr><td><strong>Image</strong></td><td>A read-only template: an OS userland, runtime, libraries and your code</td><td>A recipe / a class</td></tr>
  <tr><td><strong>Container</strong></td><td>A running (or stopped) instance of an image, with its own writable layer</td><td>A dish cooked from the recipe / an object</td></tr>
  <tr><td><strong>Registry</strong></td><td>A server that stores images: Docker Hub, GitHub Container Registry (ghcr.io), Azure Container Registry</td><td>A recipe library</td></tr>
  <tr><td><strong>Tag</strong></td><td>A version label on an image: <code>nginx:1.27</code>, <code>myapp:3f2c1ab</code></td><td>Edition number</td></tr>
</table>

<h2>Containers vs virtual machines</h2>
<p>A VM emulates a whole computer with its own kernel, so it takes minutes to boot and gigabytes of space. A container shares the host's Linux kernel and only isolates processes, files and network, so it starts in under a second and is often just tens of MB. On Windows and Mac, Docker Desktop runs a small Linux VM (WSL 2 on Windows) to host your containers.</p>

<h2>Essential commands</h2>
${C('bash', `
  $ docker run -d -p 8080:80 --name web nginx:1.27   # download (if needed) + start a container
  $ docker ps                     # list running containers   (docker ps -a = include stopped)
  $ docker logs -f web            # stream a container's output (Ctrl+C to stop following)
  $ docker exec -it web sh        # open a shell INSIDE the running container
  $ docker stop web               # stop it gracefully (SIGTERM, then SIGKILL after 10 s)
  $ docker rm web                 # delete the stopped container   (rm -f = stop + delete)
  $ docker images                 # list images on your machine
  $ docker pull redis:7-alpine    # download an image without running it
`)}

<h3>Flags of <code>docker run</code> you'll use daily</h3>
<table>
  <tr><th>Flag</th><th>Meaning</th></tr>
  <tr><td><code>-d</code></td><td>Detached: run in the background</td></tr>
  <tr><td><code>-p HOST:CONTAINER</code></td><td>Publish a port. <code>-p 8080:80</code> means "my machine's port 8080 forwards to port 80 inside the container". <strong>Host first, container second.</strong></td></tr>
  <tr><td><code>--name web</code></td><td>Give it a name instead of a random one like <em>sleepy_turing</em></td></tr>
  <tr><td><code>-e KEY=value</code></td><td>Set an environment variable</td></tr>
  <tr><td><code>-v source:/path</code></td><td>Mount a volume (lesson 4.4)</td></tr>
  <tr><td><code>--rm</code></td><td>Delete the container automatically when it exits</td></tr>
  <tr><td><code>-it</code></td><td>Interactive + terminal, needed for shells</td></tr>
</table>
<div class="callout tip"><p>Try these for real: install Docker Desktop with the WSL 2 backend and run the commands in a WSL terminal. Then open <code>http://localhost:8080</code> after the nginx example.</p></div>
`,
        exercises: [
          {
            id: 'dk-q-image',
            kind: 'quiz',
            q: 'You run <code>docker run nginx</code> three times. How many images and containers do you have?',
            options: ['3 images, 3 containers', '1 image, 3 containers', '1 image, 1 container', '3 images, 1 container'],
            answer: 1,
            explain: 'The image is downloaded once. Each <code>docker run</code> creates a new container from it.',
          },
          {
            id: 'dk-run-nginx',
            kind: 'command',
            title: 'Start a web server',
            scenario: '<span class="who">Lantern Books</span> wants to preview a static site. Start the official <code>nginx</code> image.',
            task: 'Run <code>nginx</code> <strong>in the background</strong>, reachable at <code>http://localhost:8080</code> (nginx listens on port 80 inside the container).',
            accept: [new RegExp(`^docker (container )?run${has(' (-d|--detach|-[a-z]*d[a-z]*)( |$)')}${has(' (-p|--publish|-[a-z]*p)[ =]8080:80( |$)')} .*\\bnginx(:[\\w.-]+)?$`)],
            mistakes: [{ re: /80:8080/, msg: 'Port order is HOST:CONTAINER. You want host 8080 → container 80, so <code>-p 8080:80</code>.' }],
            fail: 'You need <code>docker run</code>, a flag to run in the background, a port mapping, and the image name at the end.',
            hint: '<code>docker run -d -p HOST:CONTAINER image</code>',
            solution: ['docker run -d -p 8080:80 nginx', 'docker run -d --name web -p 8080:80 nginx:1.27', 'docker run -dp 8080:80 nginx'],
            wrongExamples: ['docker run -p 8080:80 nginx', 'docker run -d -p 80:8080 nginx', 'docker run -d nginx'],
            output: `
              Unable to find image 'nginx:latest' locally
              latest: Pulling from library/nginx
              Status: Downloaded newer image for nginx:latest
              9f1c2e7a4b3d8c6e5f0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6
            `,
            explain: 'The long hex string is the new container\'s ID.',
          },
          {
            id: 'dk-ps',
            kind: 'command',
            title: 'What is running?',
            task: 'List the <strong>running</strong> containers.',
            accept: [/^docker (ps|container (ls|list))$/],
            hint: 'Two letters, like the Unix process command.',
            solution: ['docker ps', 'docker container ls'],
            wrongExamples: ['docker images'],
            output: `
              CONTAINER ID   IMAGE   COMMAND                  STATUS         PORTS                  NAMES
              9f1c2e7a4b3d   nginx   "/docker-entrypoint.…"   Up 2 minutes   0.0.0.0:8080->80/tcp   web
            `,
          },
          {
            id: 'dk-logs',
            kind: 'command',
            title: 'Watch the logs',
            task: 'Stream (follow) the logs of the container named <code>web</code>, so new lines keep appearing.',
            accept: [/^docker (container )?logs (-f|--follow) web$/, /^docker (container )?logs web (-f|--follow)$/],
            hint: '<code>docker logs</code> plus the "follow" flag, like <code>tail -f</code>.',
            solution: ['docker logs -f web'],
            wrongExamples: ['docker logs web'],
            output: `
              172.17.0.1 - - "GET / HTTP/1.1" 200 615 "-" "Mozilla/5.0"
              172.17.0.1 - - "GET /favicon.ico HTTP/1.1" 404 153 "-" "Mozilla/5.0"
            `,
          },
          {
            id: 'dk-exec',
            kind: 'command',
            title: 'Look inside',
            task: 'Open an interactive <code>sh</code> shell inside the running container <code>web</code>.',
            accept: [/^docker (container )?exec (-it|-ti|-i -t|-t -i|--interactive --tty) web (sh|bash|\/bin\/sh|\/bin\/bash)$/],
            mistakes: [{ re: /^docker run/, msg: '<code>docker run</code> starts a <em>new</em> container. Use <code>docker exec</code> to get into an <em>existing</em> one.' }],
            hint: '<code>docker exec -it &lt;container&gt; &lt;program&gt;</code>',
            solution: ['docker exec -it web sh'],
            output: `
              / # ls /usr/share/nginx/html
              50x.html    index.html
            `,
          },
          {
            id: 'dk-rm',
            kind: 'command',
            title: 'Clean up',
            task: 'Remove the container <code>web</code> <strong>in one command</strong>, even though it is still running.',
            accept: [/^docker (container )?rm (-f|--force) web$/],
            hint: '<code>docker rm</code> refuses running containers unless you force it.',
            solution: ['docker rm -f web'],
            wrongExamples: ['docker rm web', 'docker stop web'],
            output: 'web',
          },
        ],
      },

      /* ---------------------------------------------------------------- 4.2 */
      {
        id: 'dockerfile',
        title: 'Writing your first Dockerfile',
        theory: `
<p>A <strong>Dockerfile</strong> is a recipe for building your own image. Each line is an <em>instruction</em>, executed top to bottom.</p>
${C('dockerfile', `
  # 1. Start from an existing image (the "base image")
  FROM python:3.12-slim

  # 2. All following paths are relative to /app (created if missing)
  WORKDIR /app

  # 3. Copy files from your project (the "build context") into the image
  COPY requirements.txt .
  RUN pip install --no-cache-dir -r requirements.txt
  COPY . .

  # 4. Document which port the app listens on
  EXPOSE 5000

  # 5. The command that runs when a container starts
  CMD ["python", "app.py"]
`)}

<h2>The instructions</h2>
<table>
  <tr><th>Instruction</th><th>When it runs</th><th>What it does</th></tr>
  <tr><td><code>FROM</code></td><td>build</td><td>Base image. Always first. Pin a version tag (<code>python:3.12-slim</code>), never rely on <code>latest</code>.</td></tr>
  <tr><td><code>WORKDIR</code></td><td>build</td><td>Sets (and creates) the working directory</td></tr>
  <tr><td><code>COPY src dest</code></td><td>build</td><td>Copies files from the build context into the image</td></tr>
  <tr><td><code>RUN cmd</code></td><td><strong>build</strong></td><td>Runs a command while building, e.g. to install packages</td></tr>
  <tr><td><code>ENV K=v</code></td><td>build + run</td><td>Sets an environment variable</td></tr>
  <tr><td><code>ARG K</code></td><td>build only</td><td>A variable you pass with <code>--build-arg</code></td></tr>
  <tr><td><code>EXPOSE 5000</code></td><td>—</td><td>Documentation only: it does <em>not</em> publish the port (that's <code>-p</code>)</td></tr>
  <tr><td><code>USER</code></td><td>build + run</td><td>Which user later instructions and the container run as</td></tr>
  <tr><td><code>CMD [...]</code></td><td><strong>container start</strong></td><td>Default command. Can be overridden: <code>docker run img other-cmd</code>.</td></tr>
  <tr><td><code>ENTRYPOINT [...]</code></td><td>container start</td><td>The fixed executable. CMD then supplies default <em>arguments</em> to it.</td></tr>
</table>

<h2>Exec form vs shell form</h2>
${C('dockerfile', `
  CMD ["python", "app.py"]    # exec form (JSON list): python is PID 1 and receives stop signals ✔
  CMD python app.py           # shell form: runs via /bin/sh -c, so signals go to the shell ✘
`)}
<p>Always use the exec form for <code>CMD</code> and <code>ENTRYPOINT</code>. With shell form, <code>docker stop</code> can't tell your app to shut down gracefully, so it waits 10 seconds and kills it.</p>

<h2>Building and running</h2>
${C('bash', `
  $ docker build -t quotebot:1.0 .     # -t name:tag, and "." = the build context (current folder)
  $ docker run -d -p 5000:5000 quotebot:1.0
`)}
<div class="callout"><p>The <strong>build context</strong> (that final <code>.</code>) is the folder whose files <code>COPY</code> can see. Docker sends the whole folder to the builder, which is why a <code>.dockerignore</code> file matters (next lesson).</p></div>
`,
        exercises: [
          {
            id: 'dk-df-quotebot',
            kind: 'code',
            lang: 'dockerfile',
            preview: 'dockerfile',
            title: 'Containerise a small Python API',
            scenario:
              '<span class="who">QuoteBot</span> is a Flask API that serves random quotes. The project folder contains <code>app.py</code> and <code>requirements.txt</code>, and the app listens on port <code>5000</code> when started with <code>python app.py</code>. Write its Dockerfile.',
            tasks: [
              'Use an official Python base image with a <strong>specific</strong> version (a slim variant is a good idea)',
              'Work in <code>/app</code>',
              'Copy <code>requirements.txt</code> and install dependencies <em>before</em> copying the rest of the code (lesson 4.3 explains why)',
              'Install with <code>pip install --no-cache-dir -r requirements.txt</code>',
              'Document port 5000',
              'Start the app with <code>python app.py</code> in <strong>exec form</strong>',
            ],
            starter: `
              # QuoteBot Dockerfile
              FROM
            `,
            solution: `
              FROM python:3.12-slim
              WORKDIR /app
              COPY requirements.txt .
              RUN pip install --no-cache-dir -r requirements.txt
              COPY . .
              EXPOSE 5000
              CMD ["python", "app.py"]
            `,
            checks: [
              { label: 'The first instruction is <code>FROM</code>', test: (c) => (c.ins[0] && c.ins[0].cmd === 'FROM' && !!H.imageOf(c.ins[0].args)) || 'Every Dockerfile starts with FROM &lt;image&gt;.' },
              {
                label: 'Base image is <code>python</code> with a pinned version (not <code>latest</code>)',
                test: (c) => {
                  const f = H.ins(c, 'FROM')[0];
                  if (!f) return false;
                  const img = H.imageOf(f.args);
                  if (!/^python(:|$)/.test(img)) return 'Use the official python image.';
                  return H.pinned(img) || 'Add a version tag such as <code>python:3.12-slim</code>.';
                },
              },
              { label: '<code>WORKDIR /app</code> comes before any COPY', test: (c) => { const w = H.idx(c, 'WORKDIR', /^\/app\/?$/); const cp = H.idx(c, 'COPY'); return (w >= 0 && (cp < 0 || w < cp)) || 'Add <code>WORKDIR /app</code> right after FROM.'; } },
              {
                label: '<code>requirements.txt</code> is copied and installed before <code>COPY . .</code>',
                test: (c) => {
                  const req = H.idx(c, 'COPY', /requirements\.txt/);
                  const pip = H.idx(c, 'RUN', /pip install/);
                  const all = H.idx(c, 'COPY', /^\.\s+\.\/?$/);
                  if (req < 0) return 'Copy <code>requirements.txt</code> on its own first.';
                  if (pip < 0) return 'Add a RUN pip install step.';
                  if (all < 0) return 'You still need <code>COPY . .</code> to add the app code.';
                  return (req < pip && pip < all) || 'Order should be: COPY requirements.txt → RUN pip install → COPY . .';
                },
              },
              { label: 'pip uses <code>--no-cache-dir -r requirements.txt</code>', test: (c) => (H.has(c, 'RUN', /--no-cache-dir/) && H.has(c, 'RUN', /-r\s+requirements\.txt/)) || "pip's download cache only makes the image bigger. Disable it." },
              { label: '<code>EXPOSE 5000</code>', test: (c) => H.has(c, 'EXPOSE', /\b5000\b/) },
              {
                label: 'CMD runs <code>python app.py</code> in exec form',
                test: (c) => {
                  const cmd = H.ins(c, 'CMD').pop();
                  if (!cmd) return 'Add a CMD instruction.';
                  if (!H.execForm(cmd.args)) return 'Use the JSON list form: <code>CMD ["python", "app.py"]</code> (double quotes only).';
                  const a = JSON.parse(cmd.args);
                  return (/python/.test(a[0]) && a.includes('app.py')) || 'The command should be python app.py.';
                },
              },
            ],
            hints: [
              'Start with <code>FROM python:3.12-slim</code>, then <code>WORKDIR /app</code>.',
              'Exec form is JSON: square brackets, and <strong>double</strong> quotes around each word.',
            ],
          },
          {
            id: 'dk-build',
            kind: 'command',
            title: 'Build the image',
            task: 'You\'re in the QuoteBot folder. Build the image and tag it <code>quotebot:1.0</code>.',
            accept: [/^docker (image )?build (-t|--tag)[ =]quotebot:1\.0 \.$/, /^docker (image )?build \. (-t|--tag)[ =]quotebot:1\.0$/, /^docker buildx build (-t|--tag)[ =]quotebot:1\.0 \.$/],
            mistakes: [{ re: /build (-t|--tag)[ =]quotebot:1\.0$/, msg: "Don't forget the build context at the end: <code>.</code> means the current folder." }],
            hint: '<code>docker build -t name:tag &lt;context&gt;</code>',
            solution: ['docker build -t quotebot:1.0 .'],
            output: `
              [+] Building 14.2s (10/10) FINISHED
               => [1/5] FROM docker.io/library/python:3.12-slim
               => [2/5] WORKDIR /app
               => [3/5] COPY requirements.txt .
               => [4/5] RUN pip install --no-cache-dir -r requirements.txt
               => [5/5] COPY . .
               => naming to docker.io/library/quotebot:1.0
            `,
          },
          {
            id: 'dk-q-run-vs-cmd',
            kind: 'quiz',
            q: 'What is the difference between <code>RUN</code> and <code>CMD</code>?',
            options: [
              'They are synonyms',
              '<code>RUN</code> executes while the image is <em>built</em>, and <code>CMD</code> is what runs when a <em>container starts</em>',
              '<code>RUN</code> runs as root and <code>CMD</code> as a normal user',
              '<code>CMD</code> can appear many times and all of them run',
            ],
            answer: 1,
            explain: 'If there are several CMD lines, only the last one counts.',
          },
          {
            id: 'dk-q-expose',
            kind: 'quiz',
            q: 'Your Dockerfile has <code>EXPOSE 5000</code>, but <code>http://localhost:5000</code> doesn\'t respond after <code>docker run quotebot:1.0</code>. Why?',
            options: ['EXPOSE needs a protocol, like 5000/tcp', 'EXPOSE is only documentation. You must publish the port with <code>-p 5000:5000</code>', 'The container needs to be restarted', 'Port 5000 is reserved by Windows'],
            answer: 1,
            explain: 'Publishing happens at run time (<code>-p</code>, or <code>ports:</code> in Compose), never in the Dockerfile.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 4.3 */
      {
        id: 'layers',
        title: 'Layers, caching, multi-stage and security',
        theory: `
<h2>Layers and the build cache</h2>
<p>Every <code>RUN</code>, <code>COPY</code> and <code>ADD</code> creates a <strong>layer</strong>, a snapshot of the file changes it made. Docker caches layers. On the next build, it reuses a cached layer if the instruction <em>and its inputs</em> haven't changed. But once one layer changes, <strong>every layer after it is rebuilt</strong>.</p>
${C('dockerfile', `
  # ✘ BAD: any code change invalidates the COPY, so dependencies are reinstalled every time (slow)
  COPY . .
  RUN npm ci

  # ✔ GOOD: dependencies are only reinstalled when package*.json changes
  COPY package*.json ./
  RUN npm ci
  COPY . .
`)}
<p>Rule: <strong>things that change rarely go first, things that change often go last.</strong></p>

<h2><code>.dockerignore</code></h2>
<p>This works like <code>.gitignore</code> but for the build context. It keeps builds fast, and keeps secrets and junk out of your image.</p>
${C('text', `
  node_modules
  .git
  .env
  *.log
  dist
`)}

<h2>Multi-stage builds</h2>
<p>Building often needs heavy tools (compilers, dev dependencies) that running doesn't. A multi-stage build uses one stage to <em>build</em>, then copies only the result into a small final image.</p>
${C('dockerfile', `
  # Stage 1: build (has Node, npm, all devDependencies)
  FROM node:22-alpine AS build
  WORKDIR /app
  COPY package*.json ./
  RUN npm ci
  COPY . .
  RUN npm run build              # produces /app/dist

  # Stage 2: final image (just nginx + static files; no Node at all)
  FROM nginx:1.27-alpine
  COPY --from=build /app/dist /usr/share/nginx/html
`)}
<p>Only the <strong>last</strong> stage becomes your image. The build stage is thrown away, which often cuts the image from ~1 GB to ~50 MB.</p>

<h2>Security basics for every Dockerfile</h2>
<ul>
  <li><strong>Pin base image versions</strong> (<code>node:22-alpine</code>, not <code>node</code> or <code>node:latest</code>), so builds are reproducible.</li>
  <li><strong>Small bases</strong> (<code>-slim</code>, <code>-alpine</code>, distroless) mean fewer packages and fewer vulnerabilities.</li>
  <li><strong>Don't run as root.</strong> Add <code>USER</code>. Official Node images include a <code>node</code> user, and for others you can create one.</li>
  <li><strong>Never put secrets in the image</strong>, not in <code>ENV</code>, <code>ARG</code> or copied files. Anyone who pulls the image can read every layer. Pass secrets at run time instead (env vars, mounted files, a secret manager).</li>
  <li><strong>Use <code>npm ci</code>, not <code>npm install</code></strong>. It installs exactly what's in the lockfile. <code>--omit=dev</code> skips devDependencies in production images.</li>
  <li>Clean up in the <em>same</em> RUN: <code>apt-get update &amp;&amp; apt-get install -y x &amp;&amp; rm -rf /var/lib/apt/lists/*</code>. A file deleted in a later layer still exists in the earlier one.</li>
</ul>
`,
        exercises: [
          {
            id: 'dk-df-multistage',
            kind: 'code',
            lang: 'dockerfile',
            preview: 'dockerfile',
            title: 'Multi-stage build for a React dashboard',
            scenario:
              '<span class="who">Starboard</span> is a React (Vite) dashboard. <code>npm run build</code> writes static files to <code>/app/dist</code>. In production it should be served by nginx, with no Node.js in the final image.',
            tasks: [
              'Stage 1, named <code>build</code>: pinned <code>node</code> image, <code>WORKDIR /app</code>, copy <code>package*.json</code> → <code>npm ci</code> → copy the rest → <code>npm run build</code>',
              'Stage 2: pinned <code>nginx</code> image',
              'Copy <code>/app/dist</code> from the build stage to <code>/usr/share/nginx/html</code>',
            ],
            starter: `
              # Stage 1: build
              FROM node:22-alpine AS build

              # Stage 2: serve
            `,
            solution: `
              # Stage 1: build
              FROM node:22-alpine AS build
              WORKDIR /app
              COPY package*.json ./
              RUN npm ci
              COPY . .
              RUN npm run build

              # Stage 2: serve
              FROM nginx:1.27-alpine
              COPY --from=build /app/dist /usr/share/nginx/html
            `,
            checks: [
              { label: 'Two stages (two <code>FROM</code> lines)', test: (c) => H.stages(c).length >= 2 || 'Add a second FROM for the final stage.' },
              { label: 'First stage is a pinned <code>node</code> image named with <code>AS build</code>', test: (c) => { const s = H.stages(c)[0]; return (s && /^node:/.test(s.image) && H.pinned(s.image) && s.name === 'build') || 'e.g. <code>FROM node:22-alpine AS build</code>'; } },
              {
                label: 'Build stage: <code>package*.json</code> → <code>npm ci</code> → <code>COPY . .</code> → <code>npm run build</code>',
                test: (c) => {
                  const s = H.stages(c)[0];
                  if (!s) return false;
                  const f = (cmd, re) => s.ins.findIndex((i) => i.cmd === cmd && re.test(i.args));
                  const a = f('COPY', /package(\*|-lock)?\.json/), b = f('RUN', /npm ci\b/), d = f('COPY', /^\.\s+\.\/?$/), e = f('RUN', /npm run build/);
                  if (f('RUN', /npm install\b/) >= 0) return 'Use <code>npm ci</code> (exact lockfile install), not npm install.';
                  if ([a, b, d, e].some((x) => x < 0)) return 'One of the four steps is missing.';
                  return (a < b && b < d && d < e) || 'Check the order of the steps.';
                },
              },
              { label: 'Final stage is a pinned <code>nginx</code> image', test: (c) => { const st = H.stages(c); const s = st[st.length - 1]; return (st.length > 1 && /^nginx:/.test(s.image) && H.pinned(s.image)) || 'e.g. <code>FROM nginx:1.27-alpine</code>'; } },
              {
                label: 'Copies <code>/app/dist</code> from the <code>build</code> stage into nginx\'s html folder',
                test: (c) => {
                  const st = H.stages(c);
                  const s = st[st.length - 1];
                  return (st.length > 1 && s.ins.some((i) => i.cmd === 'COPY' && /--from=build\b/.test(i.args) && /\/app\/dist\/?\s+\/usr\/share\/nginx\/html\/?$/.test(i.args))) || 'Use <code>COPY --from=build /app/dist /usr/share/nginx/html</code>.';
                },
              },
              { label: 'No Node/npm in the final stage', test: (c) => { const st = H.stages(c); const s = st[st.length - 1]; return (st.length > 1 && !s.ins.some((i) => i.cmd === 'RUN' && /\b(npm|node|yarn)\b/.test(i.args))) || 'The final stage should only serve files.'; } },
            ],
            hints: ['Copy the build steps you learned in 2.2, using npm instead of pip.', '<code>--from=build</code> refers to the stage name you gave with <code>AS build</code>.'],
          },
          {
            id: 'dk-df-harden',
            kind: 'code',
            lang: 'dockerfile',
            preview: 'dockerfile',
            title: 'Harden a risky Dockerfile',
            scenario:
              '<span class="who">TrailMix</span> is a Node.js API for hiking routes (<code>server.js</code>, port 3000). A security review flagged its Dockerfile. Fix every finding.',
            tasks: [
              'Pin the base image: Node 22, slim or alpine variant',
              'Set <code>WORKDIR /app</code>',
              'Copy <code>package*.json</code> first, then run <code>npm ci --omit=dev</code>, then copy the code',
              'Set <code>NODE_ENV=production</code>',
              '<strong>Remove the hard-coded password.</strong> It will be passed at run time.',
              'Run as the non-root <code>node</code> user',
              'Start with <code>node server.js</code> in exec form (not <code>npm start</code>)',
            ],
            starter: `
              FROM node:latest
              COPY . .
              RUN npm install
              ENV DB_PASSWORD=supersecret123
              EXPOSE 3000
              CMD npm start
            `,
            solution: `
              FROM node:22-alpine
              WORKDIR /app
              ENV NODE_ENV=production
              COPY package*.json ./
              RUN npm ci --omit=dev
              COPY . .
              USER node
              EXPOSE 3000
              CMD ["node", "server.js"]
            `,
            checks: [
              { label: 'Base image is Node 22, slim or alpine, pinned', test: (c) => { const f = H.ins(c, 'FROM')[0]; const img = f ? H.imageOf(f.args) : ''; return /^node:22[\w.-]*-(alpine|slim)[\w.-]*$/.test(img) || 'e.g. <code>node:22-alpine</code> or <code>node:22-slim</code>'; } },
              { label: '<code>WORKDIR /app</code>', test: (c) => H.has(c, 'WORKDIR', /^\/app\/?$/) },
              {
                label: 'Dependencies installed with <code>npm ci --omit=dev</code> before copying the code',
                test: (c) => {
                  const a = H.idx(c, 'COPY', /package(\*|-lock)?\.json/), b = H.idx(c, 'RUN', /npm ci\b.*--omit=dev|npm ci\b.*--only=production/), d = H.idx(c, 'COPY', /^\.\s+\.\/?$/);
                  if (H.has(c, 'RUN', /npm install\b/)) return 'Replace npm install with npm ci.';
                  return (a >= 0 && b >= 0 && d >= 0 && a < b && b < d) || 'Order: COPY package*.json ./ → RUN npm ci --omit=dev → COPY . .';
                },
              },
              { label: '<code>NODE_ENV=production</code> is set', test: (c) => H.has(c, 'ENV', /NODE_ENV[= ]+["']?production/) },
              { label: 'No secrets baked into the image', test: (c) => !c.ins.some((i) => (i.cmd === 'ENV' || i.cmd === 'ARG') && /(PASSWORD|SECRET|TOKEN|API_KEY)\s*=\s*\S+/i.test(i.args)) || 'Anyone who pulls the image can read ENV values. Delete that line.' },
              { label: 'Runs as non-root <code>USER node</code> (after installing)', test: (c) => { const u = H.lastIdx(c, 'USER', /^(node|1000)(:\S+)?$/); const run = H.lastIdx(c, 'RUN'); return (u >= 0 && u > run) || 'Add <code>USER node</code> near the end, after the RUN steps.'; } },
              { label: 'CMD is <code>["node", "server.js"]</code>', test: (c) => { const cmd = H.ins(c, 'CMD').pop(); return (cmd && H.execForm(cmd.args) && JSON.stringify(JSON.parse(cmd.args)) === '["node","server.js"]') || 'npm start adds an extra process that swallows stop signals. Run node directly, in exec form.'; } },
            ],
            hints: ['Seven fixes. Go down the task list one at a time and watch the checks turn green.', 'USER must come after the RUN that installs packages, since installing may need root.'],
          },
          {
            id: 'dk-q-cache',
            kind: 'quiz',
            q: 'In the GOOD ordering (<code>COPY package*.json</code> → <code>RUN npm ci</code> → <code>COPY . .</code>), you edit one line in <code>server.js</code> and rebuild. Which steps actually run again?',
            options: ['All of them', 'Only <code>COPY . .</code> and anything after it', 'Only <code>RUN npm ci</code>', 'None, since Docker caches everything'],
            answer: 1,
            explain: 'package*.json didn\'t change, so the npm ci layer comes from the cache. That turns minutes into seconds.',
          },
          {
            id: 'dk-q-secret',
            kind: 'quiz',
            q: 'A teammate adds <code>RUN rm .env</code> right after <code>COPY . .</code>. Is the secret gone from the image?',
            options: ['Yes, the file is deleted', 'No. It still exists in the earlier COPY layer, which anyone with the image can extract', 'Only if the image is pushed to a private registry', 'Yes, if you also run docker image prune'],
            answer: 1,
            explain: 'Layers are additive. Keep secrets out with <code>.dockerignore</code>, and pass them at run time.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 4.4 */
      {
        id: 'data-net',
        title: 'Volumes, networks and configuration',
        theory: `
<h2>Containers are disposable, so data needs a home</h2>
<p>Anything a container writes inside itself disappears when the container is removed. Databases and uploads need storage that outlives the container:</p>
<table>
  <tr><th>Type</th><th>Syntax</th><th>Use it for</th></tr>
  <tr><td><strong>Named volume</strong> (managed by Docker)</td><td><code>-v pgdata:/var/lib/postgresql/data</code></td><td>Database files and anything the app must keep. Survives <code>docker rm</code>.</td></tr>
  <tr><td><strong>Bind mount</strong> (a folder on your machine)</td><td><code>-v ./src:/app/src</code> or <code>-v "$(pwd)":/app</code></td><td>Development: edit code on your machine and see it live in the container</td></tr>
  <tr><td><strong>tmpfs</strong></td><td><code>--tmpfs /tmp</code></td><td>Scratch space in memory</td></tr>
</table>
${C('bash', `
  $ docker volume create pgdata
  $ docker volume ls
  $ docker volume rm pgdata        # deletes the data permanently!
`)}

<h2>Networks: how containers find each other</h2>
<p>Containers on the same <strong>user-defined network</strong> can reach each other by <strong>container name</strong>. Docker runs a small DNS server for this.</p>
${C('bash', `
  $ docker network create appnet
  $ docker run -d --name db  --network appnet postgres:16 ...
  $ docker run -d --name api --network appnet myapi:1.0
  # inside "api", the database address is   db:5432   — NOT localhost:5432
`)}
<div class="callout warn"><p><strong><code>localhost</code> inside a container means that container itself</strong>, not your PC and not other containers. This is the #1 beginner networking bug.</p></div>

<h2>Publishing ports safely</h2>
<table>
  <tr><th>Flag</th><th>Who can connect</th></tr>
  <tr><td>(no <code>-p</code>)</td><td>Only other containers on the same network. The best choice for databases.</td></tr>
  <tr><td><code>-p 127.0.0.1:5432:5432</code></td><td>Only programs on your own machine</td></tr>
  <tr><td><code>-p 5432:5432</code></td><td><strong>Anyone who can reach your machine</strong>. On a server, that means the internet.</td></tr>
</table>

<h2>Configuration through environment variables</h2>
<p>The same image should run in dev, staging and production. What changes between them (database URLs, feature flags, credentials) is passed in at run time:</p>
${C('bash', `
  $ docker run -e LOG_LEVEL=debug -e DATABASE_URL=postgresql://... myapi:1.0
  $ docker run --env-file .env myapi:1.0      # read many variables from a file (keep .env out of git!)
`)}
`,
        exercises: [
          {
            id: 'dk-vol',
            kind: 'command',
            title: 'Create a volume',
            scenario: '<span class="who">Lantern Books</span> is adding a Postgres database for its catalogue.',
            task: 'Create a named volume called <code>pgdata</code>.',
            accept: [/^docker volume create pgdata$/],
            hint: '<code>docker volume ...</code>',
            solution: ['docker volume create pgdata'],
            output: 'pgdata',
          },
          {
            id: 'dk-net',
            kind: 'command',
            title: 'Create a network',
            task: 'Create a network called <code>appnet</code>.',
            accept: [/^docker network create appnet$/],
            hint: 'Same pattern as volumes.',
            solution: ['docker network create appnet'],
            output: '3c9d2e1f0a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d',
          },
          {
            id: 'dk-run-pg',
            kind: 'command',
            title: 'Run Postgres properly',
            task:
              'In one <code>docker run</code>: run <code>postgres:16</code> in the background, named <code>db</code>, on network <code>appnet</code>, with env var <code>POSTGRES_PASSWORD=devpass</code>, and volume <code>pgdata</code> mounted at <code>/var/lib/postgresql/data</code>. <strong>Don\'t publish any port.</strong>',
            accept: [
              new RegExp(
                '^docker (container )?run' +
                  has(' (-d|--detach)( |$)') +
                  has('--name[ =]db( |$)') +
                  has('--network[ =]appnet( |$)') +
                  has('(-e|--env)[ =]POSTGRES_PASSWORD=devpass( |$)') +
                  has('(-v|--volume)[ =]pgdata:/var/lib/postgresql/data/?( |$)') +
                  '(?!.*(-p|--publish)[ =]) .*postgres:16$'
              ),
            ],
            mistakes: [{ re: /(-p|--publish)[ =]/, msg: 'No port publishing for the database. Other containers on <code>appnet</code> reach it as <code>db:5432</code>.' }],
            fail: 'You need: -d, --name db, --network appnet, -e POSTGRES_PASSWORD=devpass, -v pgdata:/var/lib/postgresql/data, and the image postgres:16 last.',
            hint: 'Flags go between <code>docker run</code> and the image name, in any order.',
            solution: ['docker run -d --name db --network appnet -e POSTGRES_PASSWORD=devpass -v pgdata:/var/lib/postgresql/data postgres:16'],
            wrongExamples: ['docker run -d --name db --network appnet -e POSTGRES_PASSWORD=devpass -v pgdata:/var/lib/postgresql/data -p 5432:5432 postgres:16'],
            output: 'b71e0c9a8d7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d',
          },
          {
            id: 'dk-q-localhost',
            kind: 'quiz',
            q: 'The <code>api</code> container\'s config says <code>DATABASE_HOST=localhost</code> and it can\'t connect to the <code>db</code> container on the same network. What should the host be?',
            options: ['<code>127.0.0.1</code>', '<code>db</code>', '<code>host.docker.internal</code>', "Your PC's IP address"],
            answer: 1,
            wrongWhy: ['127.0.0.1 is localhost again, i.e. the api container itself.', '', 'That reaches your host machine, not the db container (and the db publishes no port).', "Fragile, and the db isn't published on the host anyway."],
            explain: 'On a user-defined network, the container name is the hostname.',
          },
          {
            id: 'dk-q-bind',
            kind: 'quiz',
            q: 'During development you want code changes on your PC to show up in the running container immediately. What do you use?',
            options: ['A named volume', 'A bind mount of your source folder', 'Rebuild the image after every change', '<code>docker cp</code> after every save'],
            answer: 1,
            explain: 'Bind mounts are for development, and named volumes are for data you need to keep. In production, the code is baked into the image instead.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 4.5 */
      {
        id: 'compose',
        title: 'Docker Compose: a whole app in one file',
        theory: `
<p>Typing long <code>docker run</code> commands for every container gets old fast. <strong>Docker Compose</strong> describes a multi-container app in one YAML file (<code>compose.yaml</code> or <code>docker-compose.yml</code>) and manages it with one command.</p>
${C('yaml', `
  services:                       # each service becomes one (or more) containers
    web:
      build: .                    # build an image from ./Dockerfile ...
      ports:
        - "127.0.0.1:8000:8000"   # HOST:CONTAINER, local only
      environment:
        DATABASE_URL: postgresql://app:app@db:5432/app   # "db" = the service name!
      depends_on:
        - db                      # start db first
    db:
      image: postgres:16          # ... or use an existing image
      environment:
        POSTGRES_USER: app
        POSTGRES_PASSWORD: app
        POSTGRES_DB: app
      volumes:
        - dbdata:/var/lib/postgresql/data   # named volume: data survives restarts

  volumes:
    dbdata:                       # named volumes must be declared here
`)}
<p>Compose automatically creates a <strong>network</strong> for the project, so every service can reach the others by <strong>service name</strong>.</p>

<h2>Daily commands</h2>
${C('bash', `
  $ docker compose up -d            # create & start everything in the background
  $ docker compose up -d --build    # ...and rebuild images first (after code/Dockerfile changes)
  $ docker compose ps               # status of this project's containers
  $ docker compose logs -f web      # follow one service's logs
  $ docker compose exec web sh      # shell into a running service
  $ docker compose down             # stop & remove containers + network (volumes are KEPT)
  $ docker compose down -v          # ...and delete the volumes too (your data is gone!)
`)}
<div class="callout"><p><strong><code>docker compose</code> vs <code>docker-compose</code>:</strong> the hyphenated version is the old Compose v1 (Python), which is no longer maintained. Use <code>docker compose</code> (v2, built into Docker). Also, the old top-level <code>version: "3.8"</code> key is obsolete and can be removed.</p></div>
`,
        exercises: [
          {
            id: 'dk-compose-inkwell',
            kind: 'code',
            lang: 'yaml',
            preview: 'compose',
            title: 'Compose file for a blogging app',
            scenario:
              '<span class="who">Inkwell</span> is a Django blogging platform. Its Dockerfile is in the project root, and the app listens on port 8000. It needs Postgres.',
            tasks: [
              'Service <code>web</code>: build from the current folder, publish port 8000 <strong>only on 127.0.0.1</strong>, set <code>DATABASE_URL</code> to <code>postgresql://inkwell:inkwell@db:5432/inkwell</code>, start after <code>db</code>',
              'Service <code>db</code>: <code>postgres:16</code>, with <code>POSTGRES_USER</code>, <code>POSTGRES_PASSWORD</code> and <code>POSTGRES_DB</code> all set to <code>inkwell</code>',
              'Keep the database files in a named volume <code>dbdata</code> mounted at <code>/var/lib/postgresql/data</code>',
              'The database must <strong>not</strong> publish any port',
            ],
            starter: `
              services:
                web:
                  build: .
            `,
            solution: `
              services:
                web:
                  build: .
                  ports:
                    - "127.0.0.1:8000:8000"
                  environment:
                    DATABASE_URL: postgresql://inkwell:inkwell@db:5432/inkwell
                  depends_on:
                    - db
                db:
                  image: postgres:16
                  environment:
                    POSTGRES_USER: inkwell
                    POSTGRES_PASSWORD: inkwell
                    POSTGRES_DB: inkwell
                  volumes:
                    - dbdata:/var/lib/postgresql/data

              volumes:
                dbdata:
            `,
            checks: [
              { label: 'Services <code>web</code> and <code>db</code> exist', test: (c) => (!!H.svc(c, 'web') && !!H.svc(c, 'db')) || 'Both go under the top-level <code>services:</code> key.' },
              { label: '<code>web</code> builds from the current folder', test: (c) => { const b = H.get(H.svc(c, 'web'), 'build'); return b === '.' || b === './' || (H.isMap(b) && ['.', './'].includes(b.context)); } },
              { label: '<code>web</code> publishes 8000 on <code>127.0.0.1</code> only', test: (c) => H.ports(H.svc(c, 'web')).includes('127.0.0.1:8000:8000') || 'Use the string <code>"127.0.0.1:8000:8000"</code> (quoting port mappings is good practice).' },
              { label: '<code>DATABASE_URL</code> points at the <code>db</code> service', test: (c) => { const u = H.env(H.svc(c, 'web')).DATABASE_URL; if (!u) return 'Set DATABASE_URL under web → environment.'; if (/localhost|127\.0\.0\.1/.test(u)) return 'localhost is the web container itself. Use the service name db.'; return u === 'postgresql://inkwell:inkwell@db:5432/inkwell' || 'Check the exact URL.'; } },
              { label: '<code>web</code> depends on <code>db</code>', test: (c) => 'db' in H.dependsOn(H.svc(c, 'web')) },
              { label: '<code>db</code> uses <code>postgres:16</code>', test: (c) => H.get(H.svc(c, 'db'), 'image') === 'postgres:16' },
              { label: 'Postgres user, password and database name are set', test: (c) => { const e = H.env(H.svc(c, 'db')); return ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB'].every((k) => e[k] === 'inkwell') || 'All three should be inkwell.'; } },
              {
                label: 'Data lives in the named volume <code>dbdata</code>, declared at the top level',
                test: (c) => {
                  if (!H.volumeMounts(H.svc(c, 'db')).some((v) => /^dbdata:\/var\/lib\/postgresql\/data\/?$/.test(v))) return 'Mount <code>dbdata:/var/lib/postgresql/data</code> on db.';
                  return (H.isMap(c.obj.volumes) && 'dbdata' in c.obj.volumes) || 'Declare it under a top-level <code>volumes:</code> key.';
                },
              },
              { label: '<code>db</code> publishes no ports', test: (c) => !H.get(H.svc(c, 'db'), 'ports') || 'Remove ports from db. web reaches it over the internal network.' },
              { label: 'No obsolete <code>version:</code> key', test: (c) => !('version' in c.obj) || 'Compose v2 ignores it and warns. Delete it.' },
            ],
            hints: ['Use the theory example as a template.', 'A top-level <code>volumes:</code> entry with an empty value (<code>dbdata:</code>) is enough.'],
          },
          {
            id: 'dk-compose-up',
            kind: 'command',
            title: 'Start the stack',
            task: 'Start Inkwell in the background, <strong>rebuilding</strong> the web image first.',
            accept: [/^docker compose up (-d --build|--build -d|--detach --build|--build --detach)$/],
            mistakes: [{ re: /^docker-compose/, msg: 'That is the old v1 binary. Use <code>docker compose</code> (with a space).' }],
            hint: '<code>docker compose up</code> + background flag + rebuild flag.',
            solution: ['docker compose up -d --build'],
            output: `
              [+] Building 21.3s (11/11) FINISHED
              [+] Running 4/4
               ✔ Network inkwell_default  Created
               ✔ Volume "inkwell_dbdata"  Created
               ✔ Container inkwell-db-1   Started
               ✔ Container inkwell-web-1  Started
            `,
          },
          {
            id: 'dk-compose-down',
            kind: 'command',
            title: 'Start over from scratch',
            task: 'Stop everything <strong>and delete the database volume</strong>, so the next start gets a fresh, empty database.',
            accept: [/^docker compose down (-v|--volumes)$/],
            hint: '<code>down</code> keeps volumes unless you ask.',
            solution: ['docker compose down -v'],
            wrongExamples: ['docker compose down'],
            output: `
              [+] Running 4/4
               ✔ Container inkwell-web-1  Removed
               ✔ Container inkwell-db-1   Removed
               ✔ Volume inkwell_dbdata    Removed
               ✔ Network inkwell_default  Removed
            `,
          },
        ],
      },

      /* ---------------------------------------------------------------- 4.6 */
      {
        id: 'compose-pro',
        title: 'Compose for real apps: health, restarts, scaling, secrets',
        theory: `
<h2>"Started" isn't the same as "ready"</h2>
<p><code>depends_on: [db]</code> only waits until the db <em>container has started</em>, not until Postgres <em>accepts connections</em>, which can take seconds more. Your app may then crash on boot. The fix is a <strong>healthcheck</strong> plus a <strong>condition</strong>:</p>
${C('yaml', `
  services:
    db:
      image: postgres:16
      healthcheck:
        test: ["CMD-SHELL", "pg_isready -U postgres"]
        interval: 5s
        timeout: 3s
        retries: 10
    api:
      build: ./api
      depends_on:
        db:
          condition: service_healthy     # wait until the healthcheck passes
`)}
<p>Useful healthcheck commands: Postgres <code>pg_isready</code>, Redis <code>redis-cli ping</code>, MySQL <code>mysqladmin ping</code>, and for HTTP apps <code>curl -f http://localhost:PORT/health</code> (if curl is in the image).</p>

<h2>Restart policies</h2>
<table>
  <tr><th>Policy</th><th>Behaviour</th></tr>
  <tr><td><code>no</code> (default)</td><td>Never restart</td></tr>
  <tr><td><code>on-failure</code></td><td>Restart if it exits with an error</td></tr>
  <tr><td><code>always</code></td><td>Always restart, even after you stop it once Docker restarts</td></tr>
  <tr><td><code>unless-stopped</code></td><td>Like always, but stays stopped if you stopped it manually. A good default on servers.</td></tr>
</table>

<h2>Variables and secrets from <code>.env</code></h2>
<p>Compose reads a <code>.env</code> file next to the compose file and substitutes <code>\${VAR}</code>:</p>
${C('yaml', `
  environment:
    POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set}  # fail loudly if missing
    LOG_LEVEL: \${LOG_LEVEL:-info}                                         # default value
`)}
<p><code>:?</code> stops a production stack from silently starting with an empty or default password. Keep <code>.env</code> out of git and commit a <code>.env.example</code> instead.</p>

<h2>Scaling and limits</h2>
${C('yaml', `
  worker:
    build: ./api
    command: ["python", "worker.py"]     # same image, different command
    deploy:
      replicas: 3                        # three identical workers
      resources:
        limits:
          memory: 512m                   # one runaway worker can't eat the whole server
`)}
<p>Or scale ad hoc with <code>docker compose up -d --scale worker=5</code>. A service you run several copies of can't publish a fixed host port, because they would collide. That's fine for workers.</p>

<h2>Reuse with <code>x-</code> fields and anchors</h2>
${C('yaml', `
  x-app-env: &app-env                    # Compose ignores top-level keys starting with x-
    DATABASE_URL: postgresql://orbit:\${POSTGRES_PASSWORD}@db:5432/orbit
    REDIS_URL: redis://redis:6379/0

  services:
    api:
      environment: *app-env
    worker:
      environment: *app-env
`)}
`,
        exercises: [
          {
            id: 'dk-compose-orbit',
            kind: 'code',
            lang: 'yaml',
            preview: 'compose',
            title: 'A production-style stack with a queue',
            scenario:
              '<span class="who">Orbit</span> is an order-processing service. The <code>api</code> (built from <code>./api</code>, port 8000 inside) puts jobs on a Redis queue. <code>worker</code>s (the same image, command <code>python worker.py</code>) process them and save the results to Postgres.',
            tasks: [
              'Four services: <code>api</code>, <code>worker</code>, <code>redis</code> (<code>redis:7-alpine</code>), <code>db</code> (<code>postgres:16</code>)',
              '<code>redis</code> and <code>db</code> have healthchecks (<code>redis-cli ping</code>, <code>pg_isready</code>)',
              '<code>api</code> and <code>worker</code> wait until <code>db</code> and <code>redis</code> are <strong>healthy</strong>',
              'Run <strong>3</strong> workers. <code>api</code> and <code>worker</code> restart <code>unless-stopped</code>.',
              'The db password comes from <code>\${POSTGRES_PASSWORD:?...}</code>, never hard-coded',
              'Define <code>DATABASE_URL</code> and <code>REDIS_URL</code> once (an <code>x-</code> anchor), and use them in both api and worker',
              'Only <code>api</code> is published, at <code>127.0.0.1:8080</code> → container 8000',
            ],
            starter: `
              x-app-env: &app-env
                DATABASE_URL: postgresql://orbit:\${POSTGRES_PASSWORD}@db:5432/orbit
                REDIS_URL: redis://redis:6379/0

              services:
                api:
                  build: ./api
            `,
            solution: `
              x-app-env: &app-env
                DATABASE_URL: postgresql://orbit:\${POSTGRES_PASSWORD}@db:5432/orbit
                REDIS_URL: redis://redis:6379/0

              services:
                api:
                  build: ./api
                  ports:
                    - "127.0.0.1:8080:8000"
                  environment: *app-env
                  restart: unless-stopped
                  depends_on:
                    db:
                      condition: service_healthy
                    redis:
                      condition: service_healthy

                worker:
                  build: ./api
                  command: ["python", "worker.py"]
                  environment: *app-env
                  restart: unless-stopped
                  deploy:
                    replicas: 3
                  depends_on:
                    db:
                      condition: service_healthy
                    redis:
                      condition: service_healthy

                redis:
                  image: redis:7-alpine
                  healthcheck:
                    test: ["CMD", "redis-cli", "ping"]
                    interval: 5s
                    retries: 10

                db:
                  image: postgres:16
                  environment:
                    POSTGRES_USER: orbit
                    POSTGRES_DB: orbit
                    POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set}
                  volumes:
                    - pgdata:/var/lib/postgresql/data
                  healthcheck:
                    test: ["CMD-SHELL", "pg_isready -U orbit"]
                    interval: 5s
                    retries: 10

              volumes:
                pgdata:
            `,
            checks: [
              { label: 'Services api, worker, redis, db', test: (c) => ['api', 'worker', 'redis', 'db'].every((s) => H.svc(c, s)) || 'Missing: ' + ['api', 'worker', 'redis', 'db'].filter((s) => !H.svc(c, s)).join(', ') },
              { label: 'Pinned images: <code>redis:7-alpine</code>, <code>postgres:16</code>', test: (c) => (H.get(H.svc(c, 'redis'), 'image') === 'redis:7-alpine' && H.get(H.svc(c, 'db'), 'image') === 'postgres:16') },
              { label: 'redis healthcheck uses <code>redis-cli ping</code>', test: (c) => /redis-cli.*ping/.test(JSON.stringify(H.get(H.svc(c, 'redis'), 'healthcheck.test') || '')) },
              { label: 'db healthcheck uses <code>pg_isready</code>', test: (c) => /pg_isready/.test(JSON.stringify(H.get(H.svc(c, 'db'), 'healthcheck.test') || '')) },
              {
                label: 'api <em>and</em> worker wait for db + redis to be <code>service_healthy</code>',
                test: (c) => {
                  for (const s of ['api', 'worker']) {
                    const d = H.dependsOn(H.svc(c, s));
                    for (const dep of ['db', 'redis']) if (!d[dep] || d[dep].condition !== 'service_healthy') return `${s} → ${dep} needs <code>condition: service_healthy</code>.`;
                  }
                  return true;
                },
              },
              { label: 'worker runs <code>python worker.py</code> with 3 replicas', test: (c) => { const w = H.svc(c, 'worker') || {}; const cmd = Array.isArray(w.command) ? w.command.join(' ') : String(w.command || ''); return (/python worker\.py/.test(cmd) && H.get(w, 'deploy.replicas') === 3) || 'Set <code>command</code> and <code>deploy.replicas: 3</code>.'; } },
              { label: 'api and worker restart <code>unless-stopped</code>', test: (c) => ['api', 'worker'].every((s) => H.get(H.svc(c, s), 'restart') === 'unless-stopped') },
              { label: 'DB password comes from <code>${POSTGRES_PASSWORD:?…}</code>', test: (c) => /^\$\{POSTGRES_PASSWORD:\?.+\}$/.test(String(H.env(H.svc(c, 'db')).POSTGRES_PASSWORD || '')) || 'Use the <code>:?</code> form so Compose refuses to start without it.' },
              { label: 'api and worker share the env via the anchor', test: (c) => { const a = H.env(H.svc(c, 'api')), w = H.env(H.svc(c, 'worker')); return (!!a.DATABASE_URL && !!a.REDIS_URL && a.DATABASE_URL === w.DATABASE_URL && a.REDIS_URL === w.REDIS_URL && /\*app-env/.test(c.text)) || 'Use <code>environment: *app-env</code> in both.'; } },
              { label: 'Only api is published, on <code>127.0.0.1:8080:8000</code>', test: (c) => { const api = H.ports(H.svc(c, 'api')); if (!(api.length === 1 && api[0] === '127.0.0.1:8080:8000')) return 'api ports should be exactly "127.0.0.1:8080:8000".'; return ['worker', 'redis', 'db'].every((s) => !H.get(H.svc(c, s), 'ports')) || 'worker, redis and db must not publish ports.'; } },
              { label: 'Postgres data is in a named volume', test: (c) => H.volumeMounts(H.svc(c, 'db')).some((v) => /^\w+:\/var\/lib\/postgresql\/data/.test(v)) && H.isMap(c.obj.volumes) },
            ],
            hints: [
              'Build it service by service and watch the preview. The start-up order should show db and redis first.',
              'depends_on in long form: <code>db:</code> then indented <code>condition: service_healthy</code>.',
              'In this lab\'s editor, <code>${...}</code> is plain text. Compose substitutes it later from <code>.env</code>.',
            ],
          },
          {
            id: 'dk-q-depends',
            kind: 'quiz',
            q: 'Your API crashes on startup with "connection refused" to Postgres, but works if you restart it 10 seconds later. You have <code>depends_on: [db]</code>. Best fix?',
            options: [
              'Add <code>sleep 10</code> before starting the API',
              'Add a db healthcheck and use <code>depends_on: db: condition: service_healthy</code> (and make the app retry connections)',
              'Set <code>restart: always</code> on db',
              'Publish the db port',
            ],
            answer: 1,
            explain: 'Sleeps are guesses. Healthchecks are facts. Production apps should also retry, because in Kubernetes there is no depends_on at all.',
          },
          {
            id: 'dk-scale',
            kind: 'command',
            title: 'Handle a traffic spike',
            task: "It's a sale day and the queue is growing. Without editing the file, scale Orbit's <code>worker</code> service to <strong>6</strong> copies (keep everything running in the background).",
            accept: [/^docker compose up (-d |--detach )?--scale worker=6( -d| --detach)?$/],
            hint: '<code>docker compose up -d --scale SERVICE=N</code>',
            solution: ['docker compose up -d --scale worker=6'],
            output: `
              [+] Running 6/6
               ✔ Container orbit-worker-1  Running
               ✔ Container orbit-worker-2  Running
               ✔ Container orbit-worker-3  Running
               ✔ Container orbit-worker-4  Started
               ✔ Container orbit-worker-5  Started
               ✔ Container orbit-worker-6  Started
            `,
          },
        ],
      },
    ],
  });
})();
