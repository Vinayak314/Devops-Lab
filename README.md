# DevOps Lab

A self-contained practice site for learning the **shell & Bash scripting**, **YAML** and **CI/CD with GitHub Actions**: 3 modules, 18 lessons and 63 auto-checked exercises. It runs entirely in the browser, with no backend.

## Deploy on GitHub Pages

1. Push the contents of this folder to the root of a repository (keep the `.nojekyll` file).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**, then pick the branch and `/ (root)`.
3. Share `https://<your-user>.github.io/<repo>/`.

To try it locally:

```powershell
python -m http.server 8766 --bind 127.0.0.1 --directory D:\Projects\DevOps\devops-lab-share
```

Then open http://localhost:8766.

## Assigning it to people

Each learner's progress is saved in their own browser (localStorage). To hand in their work:

1. They open **My progress** (the ⇅ button at the top, or the sidebar), enter their name, and click **Export progress.json**.
2. They send you that file.
3. You open **My progress → Review someone's progress** and pick their file. This only shows it; your own progress isn't touched.

Learners can also use **Import progress.json** to carry on in another browser or computer.

### What progress.json contains

```json
{
  "app": "devops-lab-share",
  "format": 1,
  "learner": "Their name",
  "exportedAt": "2026-12-15T14:27:02.727Z",
  "summary": { "solved": 12, "total": 63, "attempts": 30 },
  "exercises": {
    "gh-first": {
      "module": "CI/CD with GitHub Actions",
      "lesson": "Your first workflow",
      "title": "…",
      "kind": "code",
      "attempts": 3,
      "solved": true,
      "solvedAt": "2026-12-15T14:20:00.000Z",
      "solvedOnAttempt": 3
    }
  },
  "drafts": { "gh-first": "name: ci\n…" }
}
```

An **attempt** is one deliberate submission: picking a quiz option, clicking Run on a terminal task (blank input doesn't count), or clicking Check / pressing Ctrl+Enter on a code task. After a first Check, code tasks re-check live as you type; the live re-check that first passes also counts as an attempt. Attempts made after solving are still counted. `drafts` holds the learner's current text for each code task, so you can read their answers in the file.

The file is plain JSON that the learner could edit, so treat it as a progress report, not proof.

## Files

- `index.html`: the page
- `css/style.css`: styles (light and dark)
- `js/core.js`: parsers, the checker engine, progress storage, export and import
- `js/ui.js`: rendering, the editor, previews, the playground and the progress page
- `js/content-*.js`: lessons and exercises, one file per module. To add your own exercise, copy an existing one.
- `vendor/js-yaml.min.js`: the YAML parser (js-yaml 4.1.1, MIT licence in `vendor/js-yaml.LICENSE`)

The Docker and Kubernetes modules from the full `devops-lab` are left out. To bring one back, copy its `js/content-*.js` file here and add its `<script>` tag to `index.html` before `js/ui.js`. Their checkers and previews are still in `core.js` and `ui.js`.

To verify that every exercise's solution passes its own checks, open the browser console and run `LAB.selfTest()`. The result should list no problems.
