/* Module — Linux shell & Bash scripting */
(function () {
  const { C, H } = LAB;
  const has = (re) => `(?=.*${re})`;

  LAB.addModule({
    id: 'bash',
    title: 'Shell & Bash scripting',
    blurb: 'The command line every DevOps tool runs on: files and paths, pipes and redirection, permissions, processes and services, then real Bash scripts with variables, conditions, loops, functions and retries.',
    lessons: [
      /* ---------------------------------------------------------------- 1 */
      {
        id: 'terminal',
        title: 'The terminal: moving around and managing files',
        theory: `
<h2>What is a shell?</h2>
<p>A <strong>shell</strong> is a program that reads the commands you type and runs them. On Linux servers, in WSL, inside Docker containers and in CI runners, it is almost always <strong>bash</strong> (or the simpler <code>sh</code>). Every DevOps tool (docker, kubectl, git, az) is driven from here, and the <code>run:</code> lines in pipelines and <code>RUN</code> lines in Dockerfiles are shell commands. So this module comes first.</p>

<h2>Anatomy of a command</h2>
${C('bash', `
  $ ls -l -a /var/log
  # └┘ └─────┘ └──────┘
  # command  options  argument
  # Short options can be combined: ls -la   Long options use two dashes: ls --all
`)}
<p>Stuck? Run <code>man ls</code> (the manual, press <code>q</code> to quit) or <code>ls --help</code>.</p>

<h2>Paths</h2>
<table>
  <tr><th>Path</th><th>Meaning</th></tr>
  <tr><td><code>/</code></td><td>The root of the whole filesystem</td></tr>
  <tr><td><code>/home/asha</code></td><td><strong>Absolute</strong> path: starts at <code>/</code> and works from anywhere</td></tr>
  <tr><td><code>shop/api</code></td><td><strong>Relative</strong> path: starts from where you are now</td></tr>
  <tr><td><code>~</code></td><td>Your home folder (<code>/home/asha</code>)</td></tr>
  <tr><td><code>.</code> and <code>..</code></td><td>The current folder, and its parent</td></tr>
</table>
<p>Folders you'll visit on servers: <code>/etc</code> (configuration), <code>/var/log</code> (logs), <code>/tmp</code> (temporary files), <code>/usr/bin</code> (programs), <code>/opt</code> (extra software).</p>

<h2>Everyday commands</h2>
${C('bash', `
  $ pwd                       # print working directory: where am I?
  $ ls -la                    # list ALL files (incl. hidden .dotfiles), long format
  $ cd shop/api               # change directory   (cd .. = up one, cd ~ or just cd = home, cd - = previous)
  $ mkdir -p shop/api/src     # make directories, creating parents as needed
  $ touch notes.txt           # create an empty file (or update its timestamp)
  $ cp app.conf app.conf.bak  # copy a file          (cp -r for folders)
  $ mv notes.txt README.md    # move OR rename
  $ rm old.log                # delete a file. There is no recycle bin!
  $ rm -r build/              # delete a folder and everything in it
`)}
<div class="callout warn"><p><strong><code>rm</code> is permanent.</strong> Be especially careful with <code>rm -rf</code> and with variables: <code>rm -rf "$DIR/"</code> when <code>$DIR</code> is empty becomes <code>rm -rf /</code>. Lesson 1.6 shows how strict mode protects you.</p></div>
<div class="callout tip"><p>Press <kbd>Tab</kbd> to autocomplete names, <kbd>↑</kbd> for previous commands, <kbd>Ctrl</kbd>+<kbd>R</kbd> to search your history, and <kbd>Ctrl</kbd>+<kbd>C</kbd> to cancel a running command.</p></div>
`,
        exercises: [
          {
            id: 'sh-q-path',
            kind: 'quiz',
            q: 'You are in <code>/home/asha/shop/api</code> and run <code>cd ../web</code>. Where are you now?',
            options: ['<code>/home/asha/shop/api/web</code>', '<code>/home/asha/shop/web</code>', '<code>/web</code>', '<code>/home/asha/web</code>'],
            answer: 1,
            explain: '<code>..</code> goes up to <code>/home/asha/shop</code>, then into <code>web</code>.',
          },
          {
            id: 'sh-mkdir',
            kind: 'command',
            title: 'Scaffold a project',
            scenario: '<span class="who">Brew &amp; Byte</span> is starting a new ordering API.',
            task: 'Create the folder <code>shop/api/src</code> in one command, even though <code>shop</code> doesn\'t exist yet.',
            accept: [/^mkdir (-p|--parents) shop\/api\/src\/?$/, /^mkdir shop\/api\/src\/? (-p|--parents)$/],
            mistakes: [{ re: /^mkdir shop\/api\/src\/?$/, msg: 'Without an extra flag, mkdir fails because the parent folders don\'t exist.' }],
            hint: 'There\'s a flag that means "create parents too".',
            solution: ['mkdir -p shop/api/src'],
            output: '',
          },
          {
            id: 'sh-ls',
            kind: 'command',
            title: 'See everything',
            task: 'List <strong>all</strong> files in the current folder, including hidden ones like <code>.env</code>, in long format (permissions, owner, size, date).',
            accept: [/^ls -(?=[a-zA-Z]*l)(?=[a-zA-Z]*a)[a-zA-Z]+$/, /^ls (-l -a|-a -l)$/, /^ls -l --all$|^ls --all -l$/],
            hint: 'Two single-letter options: one for "long", one for "all".',
            solution: ['ls -la', 'ls -al', 'ls -lah'],
            wrongExamples: ['ls -l', 'ls'],
            output: `
              total 24
              drwxr-xr-x 3 asha asha 4096 Mar  3 10:02 .
              drwxr-xr-x 9 asha asha 4096 Mar  3 09:58 ..
              -rw------- 1 asha asha   64 Mar  3 10:01 .env
              -rw-r--r-- 1 asha asha  212 Mar  3 10:02 README.md
              drwxr-xr-x 3 asha asha 4096 Mar  3 10:00 shop
            `,
          },
          {
            id: 'sh-cp',
            kind: 'command',
            title: 'Back up before you edit',
            task: 'Copy the whole folder <code>config</code> to <code>config.bak</code>.',
            accept: [/^cp (-r|-R|-a|-rp|-pr|--recursive|--archive) config\/? config\.bak\/?$/],
            mistakes: [{ re: /^cp config\/? config\.bak\/?$/, msg: 'cp skips folders unless you copy recursively.' }],
            hint: 'Folders need a recursive flag.',
            solution: ['cp -r config config.bak'],
            output: '',
          },
          {
            id: 'sh-mv',
            kind: 'command',
            title: 'Rename a file',
            task: 'Rename <code>notes.txt</code> to <code>README.md</code>.',
            accept: [/^mv notes\.txt README\.md$/],
            hint: 'Renaming is "moving" to a new name.',
            solution: ['mv notes.txt README.md'],
            output: '',
          },
        ],
      },

      /* ---------------------------------------------------------------- 2 */
      {
        id: 'pipes',
        title: 'Reading files, searching, pipes and redirection',
        theory: `
<h2>Looking at files</h2>
${C('bash', `
  $ cat app.conf             # print a whole (small) file
  $ less server.log          # scroll a big file (/word to search, q to quit)
  $ head -n 20 server.log    # first 20 lines
  $ tail -n 50 server.log    # last 50 lines
  $ tail -f server.log       # FOLLOW: keep printing new lines as they arrive (Ctrl+C to stop)
  $ wc -l server.log         # count lines
`)}

<h2>Searching</h2>
${C('bash', `
  $ grep ERROR server.log            # lines containing ERROR
  $ grep -i timeout server.log       # -i ignore case
  $ grep -n ERROR server.log         # -n show line numbers
  $ grep -v DEBUG server.log         # -v lines NOT matching
  $ grep -c ERROR server.log         # -c count matching lines
  $ grep -rn "DATABASE_URL" config/  # -r search every file in a folder
  $ find . -name "*.yml"             # find files by name pattern (quote the pattern!)
  $ find /var/log -mtime -1          # modified in the last day
`)}

<h2>Pipes: <code>|</code></h2>
<p>A pipe sends one command's output into the next command's input. Small tools chained together can answer real questions, like <em>which IP addresses hit our server most?</em></p>
${C('bash', `
  $ awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5
  #  1st column (IP)   group same   count   biggest first   top 5
`)}

<h2>Redirection</h2>
<p>Every program has three streams: <strong>stdin</strong> (0, input), <strong>stdout</strong> (1, normal output) and <strong>stderr</strong> (2, errors).</p>
<table>
  <tr><th>Syntax</th><th>Effect</th></tr>
  <tr><td><code>cmd &gt; out.txt</code></td><td>stdout to a file, <strong>overwriting</strong> it</td></tr>
  <tr><td><code>cmd &gt;&gt; out.txt</code></td><td>stdout to a file, <strong>appending</strong></td></tr>
  <tr><td><code>cmd 2&gt; err.txt</code></td><td>stderr to a file</td></tr>
  <tr><td><code>cmd &gt; all.log 2&gt;&amp;1</code></td><td>stdout to the file, then stderr to wherever stdout goes. Order matters!</td></tr>
  <tr><td><code>cmd &amp;&gt;&gt; all.log</code></td><td>Bash shortcut: append both</td></tr>
  <tr><td><code>cmd &gt; /dev/null</code></td><td>Throw the output away</td></tr>
  <tr><td><code>cmd &lt; input.txt</code></td><td>Read stdin from a file</td></tr>
  <tr><td><code>cmd | tee out.txt</code></td><td>Show the output <em>and</em> save it</td></tr>
</table>
`,
        exercises: [
          {
            id: 'sh-tail',
            kind: 'command',
            title: 'What just happened?',
            scenario: 'The <span class="who">Pixel Pets</span> game server crashed a minute ago.',
            task: 'Show the <strong>last 50 lines</strong> of <code>server.log</code>.',
            accept: [/^tail (-n ?50|-50|--lines[ =]50) server\.log$/],
            hint: 'The opposite of head.',
            solution: ['tail -n 50 server.log'],
            output: `
              12:04:55 INFO  player 'mochi' joined room 7
              12:04:58 WARN  room 7 tick took 480ms
              12:05:01 ERROR out of memory while loading map 'volcano'
            `,
          },
          {
            id: 'sh-tailf',
            kind: 'command',
            title: 'Watch live traffic',
            task: 'Continuously follow <code>/var/log/nginx/access.log</code> as new requests arrive.',
            accept: [/^(sudo )?tail (-f|-F|--follow) \/var\/log\/nginx\/access\.log$/],
            hint: '<code>tail</code> with the follow flag.',
            solution: ['tail -f /var/log/nginx/access.log'],
            output: `
              203.0.113.9 - - [03/Mar 12:06:01] "GET /api/pets HTTP/1.1" 200 512
              203.0.113.9 - - [03/Mar 12:06:02] "POST /api/login HTTP/1.1" 401 34
            `,
          },
          {
            id: 'sh-grepc',
            kind: 'command',
            title: 'How bad is it?',
            task: 'Print the <strong>number</strong> of lines in <code>server.log</code> that contain <code>ERROR</code>.',
            accept: [/^grep -c ['"]?ERROR['"]? server\.log$/, /^grep ['"]?ERROR['"]? server\.log \| wc -l$/, /^cat server\.log \| grep ['"]?ERROR['"]? \| wc -l$/],
            hint: 'grep has a counting flag, or you can pipe into <code>wc -l</code>.',
            solution: ['grep -c ERROR server.log', 'grep ERROR server.log | wc -l'],
            output: '17',
          },
          {
            id: 'sh-grepr',
            kind: 'command',
            title: 'Find a setting',
            task: 'Search every file under <code>config/</code> for <code>timeout</code>, <strong>ignoring case</strong> and showing <strong>line numbers</strong>.',
            accept: [new RegExp('^grep' + has(' -[a-zA-Z]*[rR]') + has(' -[a-zA-Z]*i') + has(' -[a-zA-Z]*n') + '( -[rRin]+)+ [\'"]?timeout[\'"]? config/?$')],
            hint: 'Three flags: recursive, ignore case, line numbers. They can be combined into one, like <code>-rin</code>.',
            solution: ['grep -rin timeout config/', 'grep -r -i -n timeout config'],
            wrongExamples: ['grep -r timeout config/'],
            output: `
              config/app.yaml:12:  Timeout: 30
              config/db.yaml:4:connect_timeout: 5
            `,
          },
          {
            id: 'sh-find',
            kind: 'command',
            title: 'Where are the YAML files?',
            task: 'Find every file ending in <code>.yml</code> under the current folder (at any depth).',
            accept: [/^find \.\/? (-type f )?-i?name ['"]\*\.yml['"]( -type f)?$/],
            mistakes: [{ re: /^find \.\/? -i?name \*\.yml/, msg: 'Quote the pattern ("*.yml"). Otherwise the shell expands * itself before find ever sees it.' }],
            hint: '<code>find &lt;where&gt; -name "&lt;pattern&gt;"</code>',
            solution: ['find . -name "*.yml"'],
            output: `
              ./docker-compose.yml
              ./.github/workflows/ci.yml
              ./k8s/deployment.yml
            `,
          },
          {
            id: 'sh-pipeline',
            kind: 'command',
            title: 'Challenge: who is hammering the server?',
            task:
              'The first column of <code>access.log</code> is the client IP. Print the <strong>top 5 IPs by number of requests</strong>, highest first, with their counts. (Use <code>awk \'{print $1}\'</code> or <code>cut -d" " -f1</code>, then sort and count.)',
            accept: [
              /^(awk ['"]\{ ?print \$1 ?\}['"] access\.log|cut -d ?(['"] ['"]|\\ ) -f ?1 access\.log) \| sort \| uniq -c \| sort -(rn|nr|n -r|r -n) \| head (-n ?5|-5)$/,
            ],
            hint: 'extract column → <code>sort</code> → <code>uniq -c</code> (count) → <code>sort -rn</code> (numeric, reversed) → <code>head -5</code>',
            solution: ["awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -5"],
            output: `
              4821 198.51.100.23
               310 203.0.113.9
               122 192.0.2.44
                97 203.0.113.51
                60 198.51.100.7
            `,
            explain: 'One IP with 4,821 requests is probably a bot or an attack. That is the kind of insight a one-line pipeline gives you during an incident.',
          },
          {
            id: 'sh-redirect',
            kind: 'command',
            title: 'Log everything',
            task: 'Run <code>./backup.sh</code> and <strong>append</strong> both its normal output and its errors to <code>backup.log</code>.',
            accept: [/^\.\/backup\.sh >> ?backup\.log 2>&1$/, /^\.\/backup\.sh &>> ?backup\.log$/],
            mistakes: [
              { re: /2>&1 >> ?backup\.log$/, msg: 'Order matters: <code>2&gt;&amp;1</code> must come <em>after</em> the file redirect, or stderr still goes to the terminal.' },
              { re: /^\.\/backup\.sh > ?backup\.log/, msg: '<code>&gt;</code> overwrites the file. Use <code>&gt;&gt;</code> to append.' },
            ],
            hint: '<code>&gt;&gt; file</code> appends stdout, and <code>2&gt;&amp;1</code> sends stderr to the same place.',
            solution: ['./backup.sh >> backup.log 2>&1'],
            output: '',
          },
          {
            id: 'sh-q-devnull',
            kind: 'quiz',
            q: 'What does <code>curl -s https://example.com/health &gt; /dev/null</code> do?',
            options: ['Saves the page to a file called null', 'Fetches the URL and discards the response body. You only care whether it succeeded.', 'Deletes the URL', 'Sends the page to stderr'],
            answer: 1,
            explain: '<code>/dev/null</code> is a "black hole" file. This pattern is common in health checks, where only the exit code matters.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 3 */
      {
        id: 'system',
        title: 'Permissions, processes, services and the network',
        theory: `
<h2>Permissions</h2>
${C('text', `
  -rwxr-x---  1 asha devs  2048  deploy.sh
  │└┬┘└┬┘└┬┘     │    │
  │ │  │  │      owner group
  │ │  │  └─ others: ---  (nothing)
  │ │  └──── group:  r-x  (read, execute)
  │ └─────── owner:  rwx  (read, write, execute)
  └───────── type: - file, d directory, l link
`)}
<p>Each permission has a number: <strong>r = 4, w = 2, x = 1</strong>. Add them up per group: <code>rwx</code> = 7, <code>r-x</code> = 5, <code>r--</code> = 4, <code>---</code> = 0. So the file above is <code>750</code>.</p>
<table>
  <tr><th>Command</th><th>Typical use</th></tr>
  <tr><td><code>chmod +x deploy.sh</code></td><td>Make a script executable</td></tr>
  <tr><td><code>chmod 644 index.html</code></td><td>Owner can write, everyone can read (normal files)</td></tr>
  <tr><td><code>chmod 600 ~/.ssh/id_ed25519</code></td><td>Only you can read or write it (SSH refuses keys with looser permissions)</td></tr>
  <tr><td><code>chown www-data:www-data /var/www -R</code></td><td>Change the owner and group</td></tr>
  <tr><td><code>sudo &lt;cmd&gt;</code></td><td>Run one command as root (administrator). Use it only when you need it.</td></tr>
</table>

<h2>Processes</h2>
${C('bash', `
  $ ps aux | grep node        # find running processes
  $ top                       # live CPU/memory view (htop is nicer)
  $ kill 4242                 # ask process 4242 to stop (SIGTERM, graceful)
  $ kill -9 4242              # force-kill (SIGKILL, last resort: no cleanup)
  $ long-task &               # run in the background; "jobs" lists them
`)}

<h2>Services (systemd)</h2>
<p>On servers, long-running programs (nginx, docker, postgres) are managed by <strong>systemd</strong>:</p>
${C('bash', `
  $ systemctl status nginx         # running? recent log lines
  $ sudo systemctl restart nginx   # restart (also: start, stop, reload)
  $ sudo systemctl enable nginx    # start automatically on boot
  $ journalctl -u nginx -f         # follow the service's logs
`)}

<h2>Resources and network</h2>
${C('bash', `
  $ df -h                     # disk space per filesystem (h = human-readable sizes)
  $ du -sh /var/log/*         # size of each item in a folder
  $ free -h                   # memory
  $ ss -tlnp                  # which programs are LISTENING on which TCP ports
  $ curl -I http://localhost:8080/health   # HTTP request, show only response headers
  $ ssh asha@school-server    # log in to a remote machine
  $ scp app.tar.gz asha@school-server:/tmp/   # copy a file to it
`)}

<h2>Environment variables</h2>
${C('bash', `
  $ echo "$HOME"              # read one
  $ export APP_ENV=staging    # set it for this shell AND programs started from it
  $ env | grep APP_           # list them
  $ echo "$PATH"              # folders searched for commands, separated by :
`)}
`,
        exercises: [
          {
            id: 'sh-q-octal',
            kind: 'quiz',
            q: 'What permissions does <code>chmod 640 secrets.env</code> give?',
            options: [
              'Owner: read+write. Group: read. Others: nothing.',
              'Owner: read+write+execute. Group: read. Others: nothing.',
              'Everyone can read and write',
              'Owner: read. Group: read+write. Others: nothing.',
            ],
            answer: 0,
            explain: '6 = 4+2 = rw-, 4 = r--, 0 = ---.',
          },
          {
            id: 'sh-chmodx',
            kind: 'command',
            title: 'Permission denied',
            scenario: 'Running <code>./deploy.sh</code> prints <em>Permission denied</em>.',
            task: 'Make <code>deploy.sh</code> executable.',
            accept: [/^chmod (\+x|u\+x|a\+x|ug\+x|755|750|700|744|775) deploy\.sh$/],
            hint: '<code>chmod</code> plus "add execute".',
            solution: ['chmod +x deploy.sh'],
            output: '',
          },
          {
            id: 'sh-chmod600',
            kind: 'command',
            title: 'Lock down an SSH key',
            task: 'SSH complains: <em>"Permissions 0644 for \'~/.ssh/id_ed25519\' are too open"</em>. Make the key readable and writable by <strong>you only</strong>.',
            accept: [/^chmod (600|400|u=rw,go=|go-rwx|og-rwx) ~\/\.ssh\/id_ed25519$/],
            hint: 'Owner rw = 6, group 0, others 0.',
            solution: ['chmod 600 ~/.ssh/id_ed25519'],
            output: '',
          },
          {
            id: 'sh-ss',
            kind: 'command',
            title: 'What is using port 8080?',
            task: 'Your app can\'t start: "address already in use". List all <strong>listening TCP</strong> ports with <strong>numeric</strong> addresses and the <strong>process</strong> using each.',
            accept: [/^(sudo )?ss -(?=[a-z]*t)(?=[a-z]*l)(?=[a-z]*n)(?=[a-z]*p)[a-z]+$/, /^(sudo )?netstat -(?=[a-z]*t)(?=[a-z]*l)(?=[a-z]*n)(?=[a-z]*p)[a-z]+$/],
            hint: 'The modern tool is <code>ss</code>, with four letters: tcp, listening, numeric, processes.',
            solution: ['sudo ss -tlnp'],
            output: `
              State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process
              LISTEN  0       511     0.0.0.0:80          0.0.0.0:*          users:(("nginx",pid=812))
              LISTEN  0       4096    127.0.0.1:8080      0.0.0.0:*          users:(("node",pid=4242))
            `,
            explain: 'An old <code>node</code> process (PID 4242) is still holding 8080, so <code>kill 4242</code> frees it.',
          },
          {
            id: 'sh-systemctl',
            kind: 'command',
            title: 'Restart a service',
            task: 'You changed nginx\'s config on the school server. Restart the <code>nginx</code> service.',
            accept: [/^sudo systemctl restart nginx(\.service)?$/],
            mistakes: [{ re: /^systemctl restart nginx/, msg: 'Restarting a system service needs admin rights. Prefix the command with <code>sudo</code>.' }],
            hint: '<code>sudo systemctl &lt;action&gt; &lt;service&gt;</code>',
            solution: ['sudo systemctl restart nginx'],
            output: '',
            explain: 'Tip: <code>sudo nginx -t</code> tests the config first, and <code>systemctl reload</code> applies it without dropping connections.',
          },
          {
            id: 'sh-journal',
            kind: 'command',
            title: 'Service logs',
            task: 'Follow the logs of the <code>nginx</code> service from systemd\'s journal.',
            accept: [/^(sudo )?journalctl (-u nginx(\.service)? (-f|--follow)|(-f|--follow) -u nginx(\.service)?|-fu nginx(\.service)?|--unit[ =]nginx(\.service)? (-f|--follow))$/],
            hint: '<code>journalctl -u &lt;unit&gt;</code> plus follow.',
            solution: ['journalctl -u nginx -f'],
            output: `
              Mar 03 12:10:44 school-server systemd[1]: Stopping nginx.service...
              Mar 03 12:10:44 school-server systemd[1]: Started nginx.service.
            `,
          },
          {
            id: 'sh-df',
            kind: 'command',
            title: 'Is the disk full?',
            task: 'Show free disk space for every filesystem, with human-readable sizes.',
            accept: [/^df -(h|hT|Th)$/],
            hint: '"disk free", human-readable.',
            solution: ['df -h'],
            output: `
              Filesystem  Size  Used Avail Use% Mounted on
              /dev/sda1    40G   38G  2.0G  95% /
            `,
            explain: '95% full! <code>du -sh /var/log/* /var/lib/docker</code> is usually the next step. Old logs and unused Docker images are the classic culprits (<code>docker system prune</code>).',
          },
          {
            id: 'sh-q-kill',
            kind: 'quiz',
            q: 'Why try <code>kill PID</code> before <code>kill -9 PID</code>?',
            options: [
              'kill -9 needs root',
              'Plain kill (SIGTERM) lets the program shut down cleanly (finish requests, close files), while -9 stops it instantly with no cleanup',
              'kill -9 only works on Docker containers',
              'There is no difference',
            ],
            answer: 1,
            explain: 'This is exactly what <code>docker stop</code> and Kubernetes do: SIGTERM first, then SIGKILL after a grace period.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 4 */
      {
        id: 'scripts',
        title: 'Your first script: variables, quoting and arguments',
        theory: `
<h2>A script is a file of commands</h2>
${C('bash', `
  #!/usr/bin/env bash
  # ↑ "shebang": which interpreter runs this file
  set -euo pipefail          # strict mode (lesson 1.6). Always add it.

  echo "Deploying..."
`)}
${C('bash', `
  $ chmod +x deploy.sh       # once
  $ ./deploy.sh              # run it (./ = "the file in this folder")
`)}

<h2>Variables</h2>
${C('bash', `
  name="Asha"                # NO spaces around =   (name = "Asha" tries to run a command called "name")
  echo "Hello, $name"        # use with $
  echo "File: \${name}_v2.txt" # braces separate the name from surrounding text
  today=$(date +%F)          # command substitution: store a command's output
  count=$((3 + 4))           # arithmetic
`)}

<h2>Quoting: the #1 source of shell bugs</h2>
<table>
  <tr><th>You write</th><th>Result</th></tr>
  <tr><td><code>echo "Hi $name"</code></td><td>Double quotes: variables expand → <code>Hi Asha</code></td></tr>
  <tr><td><code>echo 'Hi $name'</code></td><td>Single quotes: everything literal → <code>Hi $name</code></td></tr>
  <tr><td><code>rm $file</code></td><td>⚠ If <code>file="my notes.txt"</code>, this removes two files, <code>my</code> and <code>notes.txt</code>!</td></tr>
  <tr><td><code>rm "$file"</code></td><td>✔ Removes exactly <code>my notes.txt</code></td></tr>
</table>
<div class="callout warn"><p><strong>Rule: always put variables in double quotes:</strong> <code>"$var"</code>, <code>"\${var}"</code>, <code>"$@"</code>. Unquoted variables get split on spaces and expanded as wildcards. The exceptions (assignments, inside <code>[[ ]]</code>) are rare enough that the rule is simply "always quote".</p></div>

<h2>Arguments</h2>
${C('bash', `
  ./greet.sh Asha "cold coffee"
  # $0 = ./greet.sh   $1 = Asha   $2 = cold coffee   $# = 2   "$@" = all args, each kept intact

  name="\${1:-friend}"             # use $1, or "friend" if it's missing/empty
  url="\${1:?usage: check.sh URL}" # $1 is REQUIRED: print the message and exit if missing
`)}

<h2>Exit codes</h2>
<p>Every command returns a number: <strong>0 = success</strong>, anything else = failure. <code>$?</code> holds the last one. Pipelines, <code>if</code>, <code>set -e</code> and CI systems all rely on this.</p>
${C('bash', `
  mkdir -p build && echo "ok"      # && : run the next one only if the previous succeeded
  ping -c1 db || echo "db down"    # || : run the next one only if the previous FAILED
  exit 1                           # end the script with a failure code
`)}
`,
        exercises: [
          {
            id: 'sh-q-spaces',
            kind: 'quiz',
            q: 'A script has <code>name = "Asha"</code>. What happens?',
            options: ['name is set to Asha', 'Error: <em>name: command not found</em>. Bash runs a command called name with arguments = and Asha.', 'name is set to " Asha"', 'Nothing'],
            answer: 1,
            explain: 'Assignments must have no spaces: <code>name="Asha"</code>.',
          },
          {
            id: 'sh-q-quotes',
            kind: 'quiz',
            q: 'What does <code>echo \'Total: $COUNT\'</code> print if COUNT=5?',
            options: ['<code>Total: 5</code>', '<code>Total: $COUNT</code>', 'An error', '<code>Total:</code>'],
            answer: 1,
            explain: 'Single quotes are fully literal. Use double quotes to expand variables.',
          },
          {
            id: 'sh-greet',
            kind: 'code',
            lang: 'bash',
            preview: 'bash',
            title: 'A greeting script for the café kiosk',
            scenario: '<span class="who">Brew &amp; Byte</span>\'s kiosk calls a script when an order is ready. Write <code>order-ready.sh</code>.',
            tasks: [
              'Line 1: <code>#!/usr/bin/env bash</code>, then <code>set -euo pipefail</code>',
              '<code>NAME</code> = first argument, defaulting to <code>friend</code>',
              '<code>DRINK</code> = second argument, defaulting to <code>chai</code>',
              '<code>TIME</code> = output of <code>date +%H:%M</code>',
              'Print <code>Hello, &lt;NAME&gt;! Your &lt;DRINK&gt; is ready.</code>',
              'Print <code>Order time: &lt;TIME&gt;</code>',
              'Quote every variable',
            ],
            starter: `
              #!/usr/bin/env bash

              NAME = $1
              echo Hello, $NAME
            `,
            solution: `
              #!/usr/bin/env bash
              set -euo pipefail

              NAME="\${1:-friend}"
              DRINK="\${2:-chai}"
              TIME="$(date +%H:%M)"

              echo "Hello, $NAME! Your $DRINK is ready."
              echo "Order time: $TIME"
            `,
            checks: [
              { label: 'Shebang + <code>set -euo pipefail</code>', test: (c) => H.shebangStrict(c) },
              { label: '<code>NAME</code> defaults to <code>friend</code>', test: (c) => H.sh(c, /^\s*NAME="?\$\{1:-friend\}"?\s*$/m) || 'NAME="${1:-friend}" (no spaces around =)' },
              { label: '<code>DRINK</code> defaults to <code>chai</code>', test: (c) => H.sh(c, /^\s*DRINK="?\$\{2:-chai\}"?\s*$/m) },
              { label: '<code>TIME</code> holds <code>date +%H:%M</code>', test: (c) => H.sh(c, /^\s*TIME="?\$\(date \+%H:%M\)"?\s*$/m) || 'TIME="$(date +%H:%M)"' },
              { label: 'Prints the "ready" line', test: (c) => H.sh(c, /^\s*(echo|printf)\s+"Hello, \$\{?NAME\}?! Your \$\{?DRINK\}? is ready\.(\\n)?"\s*$/m) || 'echo "Hello, $NAME! Your $DRINK is ready."' },
              { label: 'Prints the order time', test: (c) => H.sh(c, /^\s*(echo|printf)\s+"Order time: \$\{?TIME\}?(\\n)?"\s*$/m) },
              { label: 'Every variable is quoted, and no spaces around =', test: (c) => H.quotedOk(c) },
            ],
            hints: ['<code>${1:-friend}</code> means "argument 1, or friend if empty".', 'The preview panel flags unquoted variables line by line.'],
          },
          {
            id: 'sh-args',
            kind: 'command',
            title: 'Pass arguments with spaces',
            task: 'The script is already executable. Run <code>./order-ready.sh</code> for customer <code>Asha</code>, who ordered <code>cold coffee</code> (one argument that contains a space).',
            accept: [/^\.\/order-ready\.sh Asha ("cold coffee"|'cold coffee'|cold\\ coffee)$/],
            mistakes: [{ re: /^\.\/order-ready\.sh Asha cold coffee$/, msg: 'Without quotes, "cold" and "coffee" become two separate arguments, so $2 is just "cold".' }],
            hint: 'Quote the argument that contains a space.',
            solution: ['./order-ready.sh Asha "cold coffee"'],
            output: `
              Hello, Asha! Your cold coffee is ready.
              Order time: 14:32
            `,
          },
        ],
      },

      /* ---------------------------------------------------------------- 5 */
      {
        id: 'control',
        title: 'Conditions, loops and functions',
        theory: `
<h2>if</h2>
${C('bash', `
  if [[ -f "$config" ]]; then
    echo "found config"
  elif [[ -d "$config" ]]; then
    echo "that's a folder" >&2      # >&2 : print to stderr (for errors/warnings)
  else
    echo "missing" >&2
    exit 1
  fi
`)}
<table>
  <tr><th>Test</th><th>True when</th></tr>
  <tr><td><code>-f "$p"</code> / <code>-d "$p"</code> / <code>-e "$p"</code></td><td>is a file / is a directory / exists</td></tr>
  <tr><td><code>-z "$s"</code> / <code>-n "$s"</code></td><td>string is empty / not empty</td></tr>
  <tr><td><code>"$a" == "$b"</code>, <code>!=</code></td><td>strings equal / differ (<code>==</code> also matches patterns: <code>== *.log</code>)</td></tr>
  <tr><td><code>"$n" -eq 3</code>, <code>-ne -lt -le -gt -ge</code></td><td>numeric comparisons</td></tr>
  <tr><td><code>! cond</code>, <code>a &amp;&amp; b</code>, <code>a || b</code></td><td>not / and / or</td></tr>
</table>
<p>Any <strong>command</strong> can be a condition, since its exit code decides: <code>if grep -q ERROR app.log; then ...</code></p>

<h2>Loops</h2>
${C('bash', `
  for env in dev staging prod; do          # over a list
    echo "deploying to $env"
  done

  for file in "$@"; do                     # over all script arguments (quoted!)
    echo "got: $file"
  done

  for f in logs/*.log; do ...; done        # over files matching a pattern

  for ((i = 1; i <= 5; i++)); do ...; done # C-style counter

  while read -r line; do                   # line by line from a file
    echo "> $line"
  done < hosts.txt
`)}
<p><code>continue</code> skips to the next iteration, and <code>break</code> leaves the loop.</p>

<h2>case</h2>
${C('bash', `
  case "$1" in
    start)   start_app ;;
    stop)    stop_app ;;
    *)       echo "usage: app.sh start|stop" >&2; exit 1 ;;
  esac
`)}

<h2>Functions</h2>
${C('bash', `
  backup_file() {
    local file="$1"                 # local: not visible outside the function
    cp "$file" "$file.bak"
    echo "Backed up $file"
  }

  backup_file "app.conf"            # call it like a command
`)}
<p>A function's "result" is either what it prints (capture it with <code>$(fn)</code>) or its exit code (<code>return 1</code>).</p>
`,
        exercises: [
          {
            id: 'sh-q-z',
            kind: 'quiz',
            q: 'When is <code>[[ -z "$API_KEY" ]]</code> true?',
            options: ['When API_KEY is set to anything', 'When API_KEY is empty or unset', 'When API_KEY is a number', 'When API_KEY contains a Z'],
            answer: 1,
            explain: '-z means "zero length". It\'s handy for checking that required configuration is present.',
          },
          {
            id: 'sh-backup',
            kind: 'code',
            lang: 'bash',
            preview: 'bash',
            title: 'A safe backup script',
            scenario:
              '<span class="who">Lantern Books</span> wants a script to back up config files before edits: <code>./backup.sh app.conf nginx.conf</code> should create <code>app.conf.bak</code> and <code>nginx.conf.bak</code>.',
            tasks: [
              'Shebang and <code>set -euo pipefail</code>',
              'If there are <strong>no arguments</strong> (<code>$#</code> is 0): print <code>Usage: backup.sh FILE...</code> <strong>to stderr</strong> and <code>exit 1</code>',
              'A function <code>backup_file</code> that takes one path (<code>local file="$1"</code>), copies it to <code>"$file.bak"</code>, and prints <code>Backed up $file</code>',
              'Loop over every argument with <code>for file in "$@"</code>',
              'If an argument is <strong>not a regular file</strong>, print <code>Skipping $file (not a file)</code> to stderr and <code>continue</code>',
              'Otherwise call <code>backup_file "$file"</code>',
            ],
            starter: `
              #!/usr/bin/env bash
              set -euo pipefail

              backup_file() {
                # your code
              }

              for file in $@; do
                cp $file $file.bak
              done
            `,
            solution: `
              #!/usr/bin/env bash
              set -euo pipefail

              if [[ $# -eq 0 ]]; then
                echo "Usage: backup.sh FILE..." >&2
                exit 1
              fi

              backup_file() {
                local file="$1"
                cp "$file" "$file.bak"
                echo "Backed up $file"
              }

              for file in "$@"; do
                if [[ ! -f "$file" ]]; then
                  echo "Skipping $file (not a file)" >&2
                  continue
                fi
                backup_file "$file"
              done
            `,
            checks: [
              { label: 'Shebang + strict mode', test: (c) => H.shebangStrict(c) },
              {
                label: 'No arguments → usage message on stderr, exit 1',
                test: (c) => {
                  if (!H.sh(c, /if\s+(\[\[\s+\$#\s+-(eq\s+0|lt\s+1)\s+\]\]|\(\(\s*\$?#\s*==\s*0\s*\)\))/)) return 'Start with: if [[ $# -eq 0 ]]; then';
                  if (!H.sh(c, /echo\s+"Usage: backup\.sh FILE\.\.\."\s*>&2/)) return 'echo "Usage: backup.sh FILE..." >&2';
                  return H.sh(c, /exit 1/) || 'Then exit 1.';
                },
              },
              { label: 'Function <code>backup_file</code> with <code>local file="$1"</code>', test: (c) => (H.sh(c, /^\s*(function\s+)?backup_file\s*(\(\))?\s*\{/m) && H.sh(c, /local\s+file="\$1"/)) || 'backup_file() { local file="$1"; ... }' },
              { label: 'Copies to <code>"$file.bak"</code> and reports it', test: (c) => (H.sh(c, /cp\s+(--\s+)?"\$\{?file\}?"\s+"\$\{?file\}?\.bak"/) && H.sh(c, /echo\s+"Backed up \$\{?file\}?"/)) || 'cp "$file" "$file.bak" and echo "Backed up $file"' },
              { label: 'Loops over <code>"$@"</code>', test: (c) => H.sh(c, /for\s+file\s+in\s+"\$@"/) || 'for file in "$@"; do (quoted, so names with spaces survive)' },
              {
                label: 'Skips non-files with a message on stderr',
                test: (c) => (H.sh(c, /\[\[\s+!\s+-f\s+"\$\{?file\}?"\s+\]\]/) && H.sh(c, /echo\s+"Skipping \$\{?file\}? \(not a file\)"\s*>&2/) && H.sh(c, /\bcontinue\b/)) || 'if [[ ! -f "$file" ]]; then echo "Skipping $file (not a file)" >&2; continue; fi',
              },
              { label: 'Calls <code>backup_file "$file"</code> in the loop', test: (c) => H.sh(c, /^\s*backup_file\s+"\$\{?file\}?"\s*$/m) },
              { label: 'All variables quoted', test: (c) => H.quotedOk(c) },
            ],
            hints: ['Inside <code>[[ ]]</code>, quoting is optional but harmless. Outside it, always quote.', '<code>&gt;&amp;2</code> at the end of an echo sends it to stderr.'],
          },
          {
            id: 'sh-q-at',
            kind: 'quiz',
            q: 'The script is called as <code>./backup.sh "my notes.txt"</code>. How many loop iterations does <code>for f in $@</code> (unquoted) run?',
            options: ['1', '2', '0', 'It depends on the file'],
            answer: 1,
            explain: 'Unquoted, the argument is split on the space into <code>my</code> and <code>notes.txt</code>. <code>"$@"</code> keeps each argument whole.',
          },
        ],
      },

      /* ---------------------------------------------------------------- 6 */
      {
        id: 'devops-scripts',
        title: 'Scripts for DevOps: strict mode, traps, retries',
        theory: `
<h2>Strict mode, explained</h2>
${C('bash', `
  set -euo pipefail
`)}
<table>
  <tr><th>Flag</th><th>Without it</th><th>With it</th></tr>
  <tr><td><code>-e</code></td><td>A failed command is ignored and the script continues, maybe deploying half-built code</td><td>The script stops at the first failing command</td></tr>
  <tr><td><code>-u</code></td><td>A typo like <code>$DIRR</code> silently becomes empty, so <code>rm -rf "$DIRR/"</code>… 😱</td><td>Using an unset variable is an error</td></tr>
  <tr><td><code>-o pipefail</code></td><td><code>curl … | tee log</code> "succeeds" even if curl failed (only the last command counts)</td><td>A pipeline fails if any part fails</td></tr>
</table>
<p>To allow one command to fail on purpose, write <code>cmd || true</code>.</p>

<h2>Clean up with <code>trap</code></h2>
${C('bash', `
  tmpdir="$(mktemp -d)"
  trap 'rm -rf "$tmpdir"' EXIT        # runs when the script exits, success OR failure
`)}

<h2>Logging</h2>
${C('bash', `
  log() { echo "[$(date +%T)] $*" >&2; }   # logs go to stderr, so stdout stays clean for data
  log "starting deploy of $VERSION"
`)}

<h2>Required configuration</h2>
${C('bash', `
  : "\${DEPLOY_ENV:?DEPLOY_ENV must be set}"    # fail fast with a clear message
`)}

<h2>Retries, because networks are flaky</h2>
${C('bash', `
  for ((i = 1; i <= 10; i++)); do
    if curl -fsS "$url" > /dev/null; then     # -f: fail on HTTP 4xx/5xx, -sS: quiet but show errors
      log "up after $i attempt(s)"
      exit 0
    fi
    sleep 3
  done
  log "gave up"; exit 1
`)}

<h2>Good habits</h2>
<ul>
  <li><strong>Idempotent:</strong> running it twice should be safe (<code>mkdir -p</code>, check before creating, <code>docker compose up -d</code>).</li>
  <li><strong>Lint with ShellCheck</strong> (<code>shellcheck deploy.sh</code>), and add it to CI.</li>
  <li><strong>Know which shell runs your code:</strong> GitHub Actions <code>run:</code> uses bash on Linux runners, but Dockerfile <code>RUN</code> uses <code>/bin/sh</code>. Alpine's sh has no <code>[[ ]]</code> and no arrays.</li>
  <li>When a script grows past ~100 lines or needs real data structures, switch to Python.</li>
</ul>
`,
        exercises: [
          {
            id: 'sh-q-sete',
            kind: 'quiz',
            q: 'A deploy script without <code>set -e</code> runs <code>npm run build</code> (fails) and then <code>rsync dist/ server:/var/www</code>. What happens?',
            options: ['The script stops after the build fails', 'rsync still runs and uploads an old or half-built dist/ to production', 'Bash asks whether to continue', 'npm retries automatically'],
            answer: 1,
            explain: 'That\'s why strict mode is the first line after the shebang in every serious script.',
          },
          {
            id: 'sh-wait',
            kind: 'code',
            lang: 'bash',
            preview: 'bash',
            title: 'Wait until a deployment is healthy',
            scenario:
              '<span class="who">Harbor Pay</span>\'s pipeline deploys a new version, then must wait until <code>/health</code> responds before it runs smoke tests. Write <code>wait-for-health.sh URL [ATTEMPTS]</code>.',
            tasks: [
              'Shebang and strict mode',
              '<code>URL</code> = first argument, <strong>required</strong> (<code>${1:?...}</code> with a usage message)',
              '<code>ATTEMPTS</code> = second argument, default <code>30</code>',
              'A <code>log</code> function that prints <code>[HH:MM:SS] message</code> to <strong>stderr</strong>',
              'Loop from 1 to <code>ATTEMPTS</code>. Each time, <code>curl -fsS "$URL" &gt; /dev/null</code>. On success, log and <code>exit 0</code>. Otherwise <code>sleep 2</code>.',
              'After the loop: log that you gave up and <code>exit 1</code>',
            ],
            starter: `
              #!/usr/bin/env bash
              set -euo pipefail

              URL=$1
            `,
            solution: `
              #!/usr/bin/env bash
              set -euo pipefail

              URL="\${1:?usage: wait-for-health.sh URL [ATTEMPTS]}"
              ATTEMPTS="\${2:-30}"

              log() { echo "[$(date +%T)] $*" >&2; }

              for ((i = 1; i <= ATTEMPTS; i++)); do
                if curl -fsS "$URL" > /dev/null; then
                  log "healthy after $i attempt(s)"
                  exit 0
                fi
                log "attempt $i/$ATTEMPTS failed, retrying in 2s"
                sleep 2
              done

              log "gave up after $ATTEMPTS attempts"
              exit 1
            `,
            checks: [
              { label: 'Shebang + strict mode', test: (c) => H.shebangStrict(c) },
              { label: '<code>URL</code> is required via <code>${1:?…}</code>', test: (c) => H.sh(c, /^\s*URL="?\$\{1:\?[^}]+\}"?\s*$/m) || 'URL="${1:?usage: wait-for-health.sh URL [ATTEMPTS]}"' },
              { label: '<code>ATTEMPTS</code> defaults to 30', test: (c) => H.sh(c, /^\s*ATTEMPTS="?\$\{2:-30\}"?\s*$/m) },
              { label: '<code>log</code> function writes to stderr with a time', test: (c) => H.sh(c, /^\s*(function\s+)?log\s*(\(\))?\s*\{[\s\S]*?\$\(date[^)]*\)[\s\S]*?>&2[\s\S]*?\}/m) || 'log() { echo "[$(date +%T)] $*" >&2; }' },
              {
                label: 'Loops from 1 to ATTEMPTS',
                test: (c) => H.sh(c, /for\s*\(\(\s*\w+\s*=\s*1\s*;\s*\w+\s*<=\s*\$?\{?ATTEMPTS\}?\s*;\s*\w+\+\+\s*\)\)/) || H.sh(c, /for\s+\w+\s+in\s+\$\(seq\s+1\s+"?\$\{?ATTEMPTS\}?"?\)/) || 'for ((i = 1; i <= ATTEMPTS; i++)); do',
              },
              { label: 'Checks with <code>curl -f…</code> on the quoted <code>"$URL"</code>, discarding the body', test: (c) => H.sh(c, /if\s+curl\s+-[a-zA-Z]*f[a-zA-Z]*(\s+-[a-zA-Z]+)*\s+"\$\{?URL\}?"\s*>\s*\/dev\/null/) || 'if curl -fsS "$URL" > /dev/null; then' },
              { label: '<code>exit 0</code> on success, <code>sleep</code> between attempts', test: (c) => (H.sh(c, /exit 0/) && H.sh(c, /^\s*sleep\s+\d+/m)) },
              { label: 'Ends with <code>exit 1</code> after the loop', test: (c) => { const lines = c.code.split('\n').map((l) => l.trim()).filter(Boolean); return (lines[lines.length - 1] === 'exit 1' && c.code.lastIndexOf('done') < c.code.lastIndexOf('exit 1')) || 'The last line should be exit 1, after done.'; } },
              { label: 'All variables quoted', test: (c) => H.quotedOk(c) },
            ],
            hints: [
              'Inside <code>(( ))</code> you can write variable names without <code>$</code>.',
              '<code>$*</code> inside double quotes joins all the log function\'s arguments into one string.',
            ],
          },
          {
            id: 'sh-shellcheck',
            kind: 'command',
            title: 'Lint it',
            task: 'Run ShellCheck on <code>wait-for-health.sh</code>.',
            accept: [/^shellcheck wait-for-health\.sh$/],
            hint: 'The tool is named after what it does.',
            solution: ['shellcheck wait-for-health.sh'],
            output: '',
            explain: 'No output means no problems. Add <code>shellcheck **/*.sh</code> as a CI step.',
          },
          {
            id: 'sh-q-dockersh',
            kind: 'quiz',
            q: 'A Dockerfile based on <code>alpine</code> has <code>RUN if [[ -f config.yml ]]; then echo ok; fi</code>, and the build fails with <em>"[[: not found"</em>. Why?',
            options: ['Alpine has no if statement', 'RUN uses /bin/sh, which on Alpine is a minimal POSIX shell without bash\'s <code>[[ ]]</code>. Use <code>[ ]</code>, or install bash.', 'Dockerfiles don\'t allow conditions', 'config.yml is missing'],
            answer: 1,
          },
        ],
      },
    ],
  });
})();
