# CSE 23 Section B, Level 3 Term 1

A static class page. The files in `data/` are the database, and the page reads them directly.

No course files are stored here. Upload them to Google Drive and paste the `https://` link.

- `deadlines.json`: `date` (YYYY-MM-DD), `time` (24-hour, or empty), `course`, `type`, `group` (All, B1 or B2), `title`, `details`, `link`. Past items hide themselves.
- `notices.json`: `date`, `title`, `course`, `from`, `details`, `link`.
- `courses.json`: put each course's Drive folder link in `drive`.
- `resources.json`: put a file's Drive link in `link`. Add `"set": "2027"` for our own materials. Files without it are shown and tagged as Salami 3-1. `section` is the heading a file sits under on its course page, and `detail` is the line below its name there. Both are optional. `part` is optional too: files in one section with different parts, such as `"AMR sir"` and `"KMS sir"` under `"Slides"`, get a button for each part. Sections start folded and open with a tap; a search or a file type opens them all.
- Files uploaded to our own Drive folder appear by themselves, usually within about five minutes. Put them in `CSE301 / Slides / KMS sir / Lecture 3.pdf`: the course, the section, and optionally a teacher or topic. The file name becomes the title. Files and folders outside the course folders appear under **Others**. To give one a clearer title, add it to `resources.json` with `"set": "2027"`, its Drive link and the new `title`.
- `teachers.json`: `initials` (as in the routine), `name`, `role`, `room`, `email` (written as `name at host`), `interests`, `link`, `lastYear` (courses they taught Batch 22; adds the gift symbol). The courses come from `routine.json`.
- `guide.json`: seniors' advice and the syllabus for each course, split by part and teacher.
- `routine.json` and `term.json`: the weekly routine and term dates.

## Search

`search.js` finds files by title, type, course, teacher and the words inside them. It knows short forms such as `ct`, `tlb` and `tac` (the list is at the top of the file), forgives spelling mistakes, and shows the pages where a topic appears. The words come from `data/topics.json`, which holds only words and page numbers. To rebuild it after adding files, extract each file's text and run `tools/topics.cjs`; the format is described there. Files missing from it are still found by name, folder, type and course.

To preview: `python3 -m http.server 8317`, then open http://localhost:8317.

`sw.js` keeps the site on each visitor's device, so it opens at once and works offline. It checks for changes on every visit and when a tab is reopened. New data appears in place, and a new design loads on its own. If you add a data file, list it in `sw.js` too. Local previews skip this; add `?sw` to the address to test it.

`drive-list.gs` is the small Google script that lists our Drive folder. It runs at script.google.com in the folder owner's account, deployed as a web app (execute as: me, access: anyone), and its address goes in `DRIVE_LIST` at the top of `app.js`. It reads that one folder, skips shortcuts, and keeps its answer for five minutes. Each device remembers the last list, so files still show if Google is down.
