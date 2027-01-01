const $ = id => document.getElementById(id);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK = { Sat: 'Saturday', Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday' };
const PREVIEW = 10;
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  routine: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  updates: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/>',
  files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  teachers: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4.3a4 4 0 0 1 0 7.4M18.5 14.5A7 7 0 0 1 22 21"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  guide: '<path d="M12 6.5C10 5 7 4.5 3 4.5V19c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2zM12 6.5V21"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  gift: '<path d="M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8C9 8 7 7 7 5.3a2 2 0 0 1 2-2c2 0 3 2.2 3 4.7 0-2.5 1-4.7 3-4.7a2 2 0 0 1 2 2C17 7 15 8 12 8"/>',
  fold: '<path d="m7 4 5 5 5-5M7 20l5-5 5 5"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
};
const VIEWS = { home: 'Home', routine: 'Routine', updates: 'Updates', files: 'Files', guide: 'Guide', teachers: 'Teachers' };
// On phones these sit beside the search box, so the bottom bar keeps four tabs.
const TOP = ['guide', 'teachers'];

// Text from the data files only ever goes through append(), never innerHTML.
function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== '' && k !== false));
  return n;
}
function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return t.content.firstChild;
}
const go = (href, cls, ...kids) => { const a = el('a', cls, ...kids); a.href = href; return a; };
const safe = url => /^https:\/\//.test(url || '');
function out(url, cls, label, ...kids) {
  const a = go(url, cls, ...kids); a.target = '_blank'; a.rel = 'noopener';
  if (label) a.setAttribute('aria-label', label);
  return a;
}
const OURS = '2027', SENIORS = 'Salami 3-1', OURS_DRIVE = 'https://drive.google.com/drive/folders/1w18CZewtZpFQm5LmyzzK52MC6jbNj-gw';
// The address of drive-list.gs, which lists the files in our Drive folder. Empty turns automatic files off.
const DRIVE_LIST = 'https://script.google.com/macros/s/AKfycbw9EQ11XQbENGU3HwP97Wpc0Ew9gTJ53cTZlGvd0Dl7Se6bKBw67WG_Cj-J5ReVVBAQoA/exec';
const SENIORS_DRIVE = 'https://drive.google.com/drive/folders/1k_kRaVNLjONd19IUvOEzzOeE4pdW3QX6';
// The chosen layout is remembered; storage can be blocked, so fall back to the list.
let layout = 'list';
const OTHERS = 'Others'; // Files that belong to no course.
let lastCourse = '';
try { lastCourse = localStorage.getItem('course') || ''; } catch {}
const partOf = new Map(); // The teacher or topic picked inside a section.
const folds = new Map(); // Which file sections this visitor opened or closed.
try { if (localStorage.getItem('layout') === 'grid') layout = 'grid'; } catch {}
const gift = label => { const g = el('span', 'gift', icon('gift'), el('span', 'sr', label)); g.title = label; return g; };
const DRIVE_LOGO = '<svg viewBox="0 0 87.3 78" aria-hidden="true"><path fill="#0066da" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z"/><path fill="#ea4335" d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 11.5z"/><path fill="#00832d" d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>';
const driveLink = url => { const a = out(url, 'drive', 'Open the Google Drive folder'); a.title = 'Open the Google Drive folder'; a.innerHTML = DRIVE_LOGO; return a; };
// Senior-provided files carry a gift symbol on the file type.
const kind = r => {
  const k = el('span', 'kind', (r.file.split('.').pop() || 'file').toUpperCase());
  if (r.set !== OURS) k.append(gift(SENIORS));
  return k;
};
// Each preview picture is kept, so going back to a page shows it at once.
const pictures = new Map();
function picture(id) {
  let img = pictures.get(id);
  if (img) return img;
  img = el('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.crossOrigin = 'anonymous'; img.referrerPolicy = 'no-referrer';
  img.onload = () => img.parentNode?.classList.add('loaded');
  img.onerror = () => { img.remove(); pictures.delete(id); };
  img.src = `https://lh3.googleusercontent.com/d/${id}=w480`;
  pictures.set(id, img); return img;
}
const driveId = r => (r.link || '').match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
function thumb(r, about) {
  const box = el('div', 'preview', kind(r)), id = driveId(r);
  if (id) { const img = picture(id); box.prepend(img); if (img.complete && img.naturalWidth) box.classList.add('loaded'); }
  const body = [box, el('div', 'about', el('strong', '', r.title), about)];
  return el('li', r.set === OURS ? 'thumb ours' : 'thumb', safe(r.link) ? out(r.link, '', '', ...body) : el('div', '', ...body));
}
// Loads the open course's pictures while the page is idle, so folded sections open complete. Data saver turns it off.
let warming, warmTurn = 0;
function warm(files) {
  clearTimeout(warming);
  const turn = ++warmTurn; // Opening another course stops the earlier one's queue.
  if (navigator.connection?.saveData) return;
  const ids = files.map(driveId).filter(id => id && !pictures.get(id)?.naturalWidth);
  const next = () => { const id = ids.shift(); if (!id || turn !== warmTurn) return; const img = picture(id); img.loading = 'eager'; img.decode().catch(() => {}).then(next); };
  warming = setTimeout(() => { for (let i = 0; i < 4; i++) next(); }, 300);
}
const button = (text, pressed, fn) => { const b = el('button', '', text); b.type = 'button'; b.setAttribute('aria-pressed', pressed); b.onclick = fn; return b; };

// Dates are plain YYYY-MM-DD strings, and "today" always follows Dhaka time.
const clockNow = () => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
}).formatToParts(new Date()).map(p => [p.type, p.value]));
const utc = d => new Date(d + 'T00:00:00Z');
const addDays = (d, n) => new Date(utc(d).getTime() + n * 864e5).toISOString().slice(0, 10);
const gap = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const dayKey = d => DAYS[utc(d).getUTCDay()];
const fmt = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(utc(d));
const short = d => fmt(d, { day: 'numeric', month: 'short' });
const time = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')}`; };
const span = c => `${time(c.start)} to ${time(c.end)}`;
const room = r => /^\d/.test(r) ? 'Room ' + r : r;
// At BUET, even course numbers are sessionals.
const labCode = code => Number(code.slice(-1)) % 2 === 0;
const isLab = c => labCode(c.course);
const until = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days left`;

let D, today, clock, names;

// Files uploaded to our Drive folder. The folders say where each one goes: course / section / teacher or topic.
let uploads = null, listing = false; // The last list this device received, and whether a first one is on its way.
const usable = list => Array.isArray(list?.files) && list.files.every(f => /^[\w-]+$/.test(f.id) && typeof f.name === 'string' && Array.isArray(f.path));
try { const kept = JSON.parse(localStorage.getItem('uploads')); if (DRIVE_LIST && usable(kept)) uploads = kept; } catch {}
const GOOGLE = { document: 'doc', spreadsheet: 'sheet', presentation: 'slides', form: 'form' };
const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
function fromDrive(files, written) {
  const codeIn = text => { const n = text.match(/(?:^|[^\d])(\d{3})(?!\d)/)?.[1]; return n && names['CSE' + n] ? 'CSE' + n : ''; };
  const plain = text => text.toLowerCase().replace(/s\b/g, '').replace(/[^a-z]/g, '');
  const types = new Map(written.map(r => [plain(r.type), r.type]));
  types.set('ct', 'Class tests'); types.set('lecture', 'Slides'); types.set('lectureslide', 'Slides');
  const made = [...files].sort((a, b) => natural(a.path.join('/') + '/' + a.name, b.path.join('/') + '/' + b.name)).map(f => {
    const at = f.path.findIndex(codeIn), course = at < 0 ? codeIn(f.name) : codeIn(f.path[at]);
    const [place, ...deeper] = f.path.filter((_, i) => i !== at).map(x => x.replace(/^\[\d+\]\s*/, ''));
    const google = (f.mime || '').match(/^application\/vnd\.google-apps\.(\w+)/)?.[1], ext = google ? GOOGLE[google] || 'file' : f.name.match(/\.(\w{1,5})$/)?.[1] || 'file';
    const known = place && types.get(plain(place)), section = place ? types.get(plain(place)) || place : /^(pptx?|slides)$/i.test(ext) ? 'Slides' : 'Other files';
    const title = (google ? f.name : f.name.replace(/\.\w{1,5}$/, '')).replace(/_+/g, ' ').replace(/\s+/g, ' ').trim() || f.name;
    const added = /^\d{4}-\d\d-\d\d$/.test(f.added) ? `Added ${short(f.added)}` : '', part = deeper.join(', ');
    return { course, type: known || (section === 'Slides' ? section : 'Other'), section, part, title, note: (known ? deeper : [place, ...deeper]).filter(Boolean).join(', '), detail: added, folder: f.path.join(' / '), file: google || ext === 'file' ? `${f.name}.${ext}` : f.name, set: OURS,
      link: google ? `https://drive.google.com/open?id=${f.id}` : `https://drive.google.com/file/d/${f.id}/view` };
  });
  // Files beside teacher or topic folders get a button of their own. A single such folder is named on each file instead.
  for (const r of made) {
    const parts = new Set(made.filter(x => x.course === r.course && x.section === r.section).map(x => x.part));
    if (parts.size === 1 && r.part) r.detail = [r.part, r.detail.replace('A', 'a')].filter(Boolean).join(', ');
    r.button = r.part || (parts.size > 1 ? 'General' : '');
  }
  return made.map(({ button, ...r }) => ({ ...r, part: button }));
}
// An entry in resources.json with the same Drive file replaces what the folder says, for example with a clearer title.
function addUploads() {
  finder = null;
  const fileId = r => (r.link || '').match(/(?:\/d\/|[?&]id=)([\w-]+)/)?.[1] || '';
  const auto = uploads ? fromDrive(uploads.files, D.written) : [], written = new Map(D.written.filter(r => r.set === OURS && fileId(r)).map(r => [fileId(r), r]));
  const listed = new Set(auto.map(fileId));
  D.resources = [...D.written.filter(r => !(r.set === OURS && listed.has(fileId(r)))), ...auto.map(r => ({ ...r, ...written.get(fileId(r)) }))];
}
// What search knows: the files' labels, and the words inside them once data/topics.json has arrived.
let finder = null, topics = null, asking = null;
const find = (text, allow) => (finder ||= Search.make(D.resources, names, topics, D.teachers))(text, allow);
function needTopics() {
  asking ||= fetch('data/topics.json').then(r => { if (!r.ok) throw new Error('topics'); return r.json(); }).then(got => {
    topics = got; finder = null;
    if (lastView === 'files' && $('q').value.trim()) render();
  }).catch(e => { console.warn(e); asking = null; }); // Offline: titles still work, and the next search tries again.
}
async function checkUploads() {
  if (!DRIVE_LIST || listing) return;
  listing = true;
  let changed = !uploads;
  try {
    const res = await fetch(DRIVE_LIST, { cache: 'no-store' }), list = await res.json();
    if (!res.ok || !usable(list)) throw new Error('The Drive list was not readable');
    if (JSON.stringify(list) !== JSON.stringify(uploads)) {
      uploads = list; changed = true; addUploads();
      try { localStorage.setItem('uploads', JSON.stringify(list)); } catch {}
    }
  } catch (e) { console.warn(e); } // Offline or Google is down: the last list stays.
  listing = false;
  if (changed && lastView === 'files') render();
}
const inClasses = d => D.term.some(t => t.classes && t.start <= d && d <= t.end);
function nextDay() {
  for (let i = 0; i < 250; i++) {
    const d = addDays(today, i), list = D.routine[dayKey(d)];
    if (list && inClasses(d) && (i || list.some(c => c.end > clock))) return d;
  }
  return null;
}
const upcoming = () => D.deadlines.filter(d => d.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const notices = () => [...D.notices].sort((a, b) => b.date.localeCompare(a.date));

function progress() {
  const phases = D.term.filter(t => t.classes), weeks = phases.map(t => Math.ceil((gap(t.start, t.end) + 1) / 7));
  const total = weeks.reduce((a, b) => a + b, 0);
  let done = 0, label = '';
  phases.forEach((t, i) => {
    if (today > t.end) done += weeks[i];
    else if (today >= t.start) { done += Math.floor(gap(t.start, today) / 7) + 1; label = `Week ${done} of ${total}`; }
  });
  const n = gap(today, D.term[0].start), on = D.term.find(t => t.start <= today && today <= t.end);
  if (n > 0) label = n === 1 ? 'Classes start tomorrow' : `Classes start in ${n} days`;
  else if (!label) label = on ? on.name : 'Term finished';
  const fill = el('i'); fill.style.width = `${Math.round(done / total * 100)}%`;
  $('progress').replaceChildren(el('strong', '', label), el('div', 'bar', fill), go('#routine', 'btn', 'Term dates'));
}

function nextClasses() {
  const d = nextDay(), list = d ? D.routine[dayKey(d)] : [], live = d === today;
  const cur = live ? list.find(c => c.end > clock) : list[0];
  let small = 'Classes', big = 'No more classes this term', note = 'Good luck with the finals.';
  if (d && live) {
    const on = cur.start <= clock;
    small = on ? 'Happening now' : 'Up next today';
    big = `${cur.course} ${on ? 'until ' + time(cur.end) : 'at ' + time(cur.start)}`;
    note = `${names[cur.course]}, ${room(cur.room)}`;
  } else if (d) {
    small = gap(today, d) === 1 ? 'Tomorrow' : 'Next class day';
    big = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^(\w+) /, '$1, ');
    note = `Starts at ${time(cur.start)} with ${names[cur.course]}, ${room(cur.room)}.`;
  }
  return el('section', 'hero now', el('div', 'say', el('p', '', small), el('h1', '', big), el('p', '', note), go('#routine', 'btn white', 'See the week')),
    list.length ? el('ol', 'day', list.map(c => el('li', live && c === cur ? 'on' : live && c.end <= clock ? 'past' : '', el('span', 'num', time(c.start)), el('strong', '', c.course), el('span', 'soft', c.room)))) : null);
}

function deadlineRow(d, i) {
  const n = gap(today, d.date);
  return el('li', 'row' + (i === 0 ? ' soonest' : ''),
    el('div', 'tile', el('b', '', fmt(d.date, { day: 'numeric' })), fmt(d.date, { month: 'short' })),
    el('div', '', el('strong', '', [d.course, d.title].filter(Boolean).join(' ')),
      el('p', 'soft sm', [d.type, d.time && time(d.time), d.group !== 'All' && d.group, d.details].filter(Boolean).join(', '))),
    el('span', 'left' + (n <= 3 ? ' hot' : ''), until(n)),
    safe(d.link) ? out(d.link, 'round', `Open details for ${d.title}`, icon('arrow')) : null);
}
const noticeRow = n => el('li', 'row',
  el('div', 'tile', el('b', '', fmt(n.date, { day: 'numeric' })), fmt(n.date, { month: 'short' })),
  el('div', '', el('strong', '', n.title), el('p', 'soft sm', [n.course, n.from, n.details].filter(Boolean).join(', '))),
  safe(n.link) ? out(n.link, 'round', `Open ${n.title}`, icon('arrow')) : null);
const list = (rows, none) => rows.length ? el('ul', '', rows) : el('p', 'empty', none);

// One small link per course: theory on the left, labs on the right, each lab beside its theory course.
const courseLinks = () => {
  const link = c => { const a = go(`#files?course=${c.code}`, labCode(c.code) ? 'lab' : '', c.code); a.title = c.name; return a; };
  const labs = D.courses.filter(c => labCode(c.code)), hasLab = c => labs.some(l => +l.code.slice(3) === +c.code.slice(3) + 1);
  const theory = D.courses.filter(c => !labCode(c.code)).sort((a, b) => hasLab(b) - hasLab(a));
  const side = (label, items) => el('div', '', el('h3', 'soft sm', label), items.map(link));
  return el('div', 'picks', side('Theory', theory), side('Labs', labs));
};

const pages = {
  home() {
    const news = notices().slice(0, 2);
    return [nextClasses(),
      news.length ? el('section', 'card', el('div', 'top', el('h2', '', 'Latest notices'), go('#updates', '', 'All notices')), list(news.map(noticeRow))) : null,
      el('div', 'split', el('section', 'card', el('div', 'top', el('h2', '', 'Deadlines'), go('#updates', '', 'See all')),
        list(upcoming().slice(0, 3).map(deadlineRow), 'Nothing is due right now.')),
      el('section', 'card', el('div', 'top', el('h2', '', 'Course files'), go('#files', '', 'Open files')), courseLinks()))];
  },
  routine() {
    return [el('h1', 'title', 'Weekly routine'),
      el('div', 'week', Object.keys(WEEK).map(k => el('div', k === dayKey(today) ? 'today' : '', el('h3', '', WEEK[k]),
        el('ol', '', D.routine[k].map(c => el('li', isLab(c) ? 'lab' : '', el('span', 'soft sm num', span(c)), el('strong', '', c.course), el('span', 'soft sm', room(c.room)))))))),
      el('section', 'card', el('div', 'top', el('h2', '', 'Term dates')), el('ol', '', D.term.map(t => {
        const on = t.start <= today && today <= t.end;
        return el('li', 'phase' + (on ? ' on' : ''), el('div', '', el('strong', '', t.name), el('p', 'soft sm', `${short(t.start)} to ${short(t.end)}`)), on ? el('span', 'left', 'Now') : null);
      })))];
  },
  updates() {
    return [el('h1', 'title', 'Updates'), el('div', 'split',
      el('section', 'card', el('div', 'top', el('h2', '', 'Deadlines')), list(upcoming().map(deadlineRow), 'Nothing is due right now.')),
      el('section', 'card', el('div', 'top', el('h2', '', 'Notices')), list(notices().map(noticeRow), 'No notices yet. Announcements will be posted here.')))];
  },
  guide(p) {
    const course = p.get('course') || '', info = D.guide.courses.find(c => c.code === course), lab = labCode(course);
    const open = c => { location.hash = 'guide' + (c ? `?course=${c}` : ''); };
    const chips = el('div', 'chips', button('General', !info, () => open('')), D.guide.courses.map(c => button(c.code, c.code === course, () => open(c.code))));
    const points = items => el('ul', 'points', items.map(t => el('li', '', t)));
    const links = items => el('section', 'card', el('div', 'top', el('h2', '', 'Useful links')),
      el('ul', 'linklist', items.map(l => el('li', '', out(l.link, '', '', el('span', '', l.title), icon('arrow'))))));
    const source = el('p', 'soft sm', D.guide.source);
    if (!info) return [el('h1', 'title', 'Guide'), chips,
      el('div', 'parts', D.guide.general.map(g => el('section', 'card', el('h2', '', g.title), points(g.text)))), links(D.guide.links), source];
    const now = new Set(Object.values(D.routine).flat().filter(c => c.course === course).flatMap(c => c.teachers.split(/[,/]/).map(t => t.trim())));
    const part = x => {
      const who = D.teachers.find(t => t.initials === x.teacher), again = now.has(x.teacher);
      return el('section', 'card part',
        x.teacher ? el('div', 'who', el('span', 'initials', x.teacher, again ? gift('Also teaching us') : null),
          el('div', '', el('h2', '', x.title), el('p', 'soft sm', [who?.name || x.name, again ? 'also teaching us' : 'taught Batch 22, not on our routine for this course'].join(', ')))) : el('h2', '', x.title),
        points(x.advice),
        x.topics.length ? el('div', 'syllabus', el('h3', '', lab ? 'What Batch 22 did' : 'Syllabus'), el('ol', '', x.topics.map(t => el('li', '', t)))) : null);
    };
    return [el('h1', 'title', names[course]), chips,
      el('div', 'parts', info.parts.map(part)), links(info.links), source];
  },
  teachers() {
    const taught = {};
    Object.values(D.routine).flat().forEach(c => c.teachers.split(/[,/]/).forEach(t => (taught[t.trim()] ??= new Set()).add(c.course)));
    const card = t => {
      // Stored as "name at host" so that address collectors do not pick it up from the data file.
      const last = t.lastYear || [], email = (t.email || '').replace(' at ', '@');
      return el('li', 'card person',
        el('div', 'who', el('span', 'initials', t.initials, last.length ? gift(`Taught Batch 22: ${last.join(', ')}`) : null), el('div', '', el('h3', '', t.name || t.initials), el('p', 'soft sm', t.role || 'Full name not confirmed yet')), advice(t)),
        el('div', 'teaches', [...(taught[t.initials] || [])].sort().map(c => { const a = go(`#files?course=${c}`, labCode(c) ? 'lab' : '', c); a.title = names[c] || ''; return a; })),
        t.room || t.interests ? el('div', 'sm facts', t.room && el('p', '', `Room ${t.room}`), t.interests && el('p', 'soft', t.interests)) : null,
        email || safe(t.link) ? el('div', 'reach', email && go(`mailto:${email}`, 'mail', email), safe(t.link) && out(t.link, 'round', `BUET profile of ${t.name}`, icon('arrow'))) : null);
    };
    const iconButton = (name, label, fn) => { const b = el('button', 'round', icon(name)); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.onclick = fn; return b; };
    // The i button opens the seniors' advice about this teacher on top of the page.
    const advice = t => {
      const found = D.guide.courses.filter(c => taught[t.initials]?.has(c.code)).flatMap(c => c.parts.filter(x => x.teacher === t.initials).map(x => [c, x]));
      if (!found.length) return null;
      return iconButton('info', `Seniors' advice about ${t.name}`, () => {
        const d = el('dialog', 'card sheet'), shut = () => d.close();
        const h = el('h2', '', t.name); h.id = 'sheet-title'; d.setAttribute('aria-labelledby', h.id);
        d.append(el('div', 'heading', el('div', '', h, el('p', 'soft sm', "Seniors' advice")), iconButton('close', 'Close', shut)),
          ...found.map(([c, x]) => { const a = go(`#guide?course=${c.code}`, 'btn', `Open the ${c.code} guide`); a.onclick = shut;
            return el('div', '', el('ul', 'points', x.advice.map(p => el('li', '', p))), a); }));
        d.onclick = e => { if (e.target === d) shut(); };
        d.onclose = () => { removeEventListener('hashchange', shut); d.remove(); };
        addEventListener('hashchange', shut);
        document.body.append(d); d.showModal();
        if (!still.matches) d.animate({ opacity: [0, 1], scale: [.86, 1], translate: ['0 24px', '0 0'] }, SPRING);
      });
    };
    const theory = t => [...(taught[t.initials] || [])].some(c => !labCode(c));
    const block = (label, people) => people.length ? el('section', '', el('div', 'top', el('h2', '', label)), el('ul', 'people', people.map(card))) : null;
    return [el('div', 'heading', el('h1', 'title', 'Teachers'), el('p', 'legend sm', el('span', 'gift', icon('gift')), 'Also taught Batch 22, last year')), block('Course teachers', D.teachers.filter(theory)), block('Lab teachers', D.teachers.filter(t => !theory(t)))];
  },
  files(p) {
    const words = (p.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean), type = p.get('type') || '';
    // One course shows at a time, starting with the one seen last. A search covers every course.
    if (names[p.get('course')] || p.get('course') === OTHERS) { lastCourse = p.get('course'); try { localStorage.setItem('course', lastCourse); } catch {} }
    const course = words.length ? '' : names[lastCourse] || lastCourse === OTHERS ? lastCourse : D.courses[0].code;
    const openCourse = code => { $('q').value = ''; p.delete('q'); set('course', code); };
    const set = (k, v) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); location.hash = 'files' + (n.toString() ? '?' + n : ''); };
    const pick = el('select'); pick.setAttribute('aria-label', 'File type');
    pick.append(new Option('All types', ''), ...[...new Set(D.resources.map(r => r.type))].sort().map(t => new Option(t, t)));
    pick.value = type; pick.title = type || 'File type'; if (type) pick.className = 'on'; pick.onchange = () => set('type', pick.value);
    if (words.length) needTopics();
    const found = words.length ? find($('q').value.trim() ? $('q').value : p.get('q'), r => !type || r.type === type) : null;
    const places = new Map(found?.hits.map(h => [h.r, h.pages]));
    const match = found ? found.hits.map(h => h.r) : D.resources.filter(r => (r.course || OTHERS) === course && (!type || r.type === type)).sort((a, b) => safe(b.link) - safe(a.link));
    const mine = match.filter(r => r.set === OURS), seniors = match.filter(r => r.set !== OURS);
    // Our own files open first. A search goes to the set that holds the best match.
    const chosen = p.get('set'), ours = chosen ? chosen === OURS : words.length ? match[0]?.set === OURS : true, hits = ours ? mine : seniors;
    const segment = (name, count, on, value) => { const b = button(name, on, () => set('set', value)); if (value !== OURS) b.prepend(icon('gift')); b.append(el('span', 'count', String(count))); return b; };
    const look = (name, label) => {
      const b = button('', layout === name, e => {
        const fold = e.currentTarget.closest('.fold')?.id;
        layout = name; try { localStorage.setItem('layout', name); } catch {}
        render(); (fold ? document.getElementById(fold)?.querySelector('.swap') : document.querySelector('.looks [aria-pressed=true]'))?.focus({ preventScroll: true });
      });
      b.append(icon(name)); b.setAttribute('aria-label', label); b.title = label; return b;
    };
    const none = words.length ? ours !== (match[0]?.set === OURS) && match.length ? `Nothing here. The matches are under ${ours ? SENIORS : OURS}.` : 'Nothing found. Try a topic, like deadlock, or a course and type, like compiler ct 2.'
      : ours && listing && !uploads ? 'Getting the 2027 files…'
      : ours && !D.resources.some(r => r.set === OURS) ? 'No 2027 files yet. Slides, notes and questions from our own term will be added here.'
      : 'No files here. Try another type or course.';
    const drive = ours ? OURS_DRIVE : D.courses.find(c => c.code === course)?.drive || SENIORS_DRIVE, any = D.resources.some(r => safe(r.link));
    // A course is split into its sections. Search results stay in one list, best match first.
    const groups = new Map();
    for (const r of hits) {
      const key = course ? r.section || r.type : found.close ? 'Closest matches' : 'Best matches';
      groups.has(key) ? groups.get(key).push(r) : groups.set(key, [r]);
    }
    const about = r => {
      const text = course ? r.detail ?? r.note : [r.course || OTHERS, r.type !== 'Other' && r.type, r.note].filter(Boolean).join(', '), at = places.get(r) || [];
      const where = at.length ? `${/pptx?$/i.test(r.file) ? 'Slide' : 'Page'}${at.length > 1 ? 's' : ''} ${at.join(', ').replace(/, (\d+)$/, ' and $1')}` : '';
      return text || where ? el('p', 'soft sm', text, where ? el('span', 'where', where) : null) : null;
    };
    const item = r => layout === 'grid' ? thumb(r, about(r))
      : el('li', r.set === OURS ? 'row ours' : 'row', kind(r), el('div', '', el('strong', '', r.title), about(r)),
        safe(r.link) ? out(r.link, 'round', `Open ${r.title}`, icon('arrow')) : any ? el('span', 'soft sm', 'No link yet') : null);
    // Sections start folded so every heading is in reach. A search, a file type or a single section opens them.
    const openAll = words.length > 0 || Boolean(type) || groups.size === 1;
    // Closes every open section at once. It keeps its place while hidden, so nothing moves when it appears.
    const opened = new Set(), foldAll = el('button', 'fold-all', icon('fold'), el('span', '', 'Collapse all'));
    foldAll.type = 'button'; foldAll.title = 'Collapse all'; foldAll.setAttribute('aria-label', 'Collapse all sections');
    foldAll.onclick = () => { [...opened].forEach(t => t.click()); document.querySelector('.toggle')?.focus({ preventScroll: true }); };
    const sections = [...groups].map(([key, files], i) => {
      const label = key;
      const id = [ours ? OURS : SENIORS, course, key, openAll].join('|');
      const toggle = el('button', 'toggle', icon('down'), el('span', 'name', label), el('span', 'soft sm', `${files.length} ${files.length === 1 ? 'file' : 'files'}`));
      toggle.type = 'button';
      // On phones the open section holds the button that switches between list and thumbnails.
      const swap = layout === 'grid' ? look('list', 'List view') : look('grid', 'Thumbnail view');
      swap.className = 'swap'; swap.removeAttribute('aria-pressed');
      const ul = el('ul', layout === 'grid' ? 'thumbs' : ''), body = el('div', 'body', ul);
      // A section with several teachers or topics shows one of them at a time.
      const parts = course ? [...new Set(files.map(r => r.part).filter(Boolean))] : [], split = parts.length > 1;
      const pickId = [ours ? OURS : SENIORS, course, key].join('|');
      if (split) {
        const now = parts.includes(partOf.get(pickId)) ? partOf.get(pickId) : parts[0], row = el('div', 'subtabs');
        const list = name => ul.replaceChildren(...files.filter(r => (r.part || parts[0]) === name).map(item));
        row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
        row.append(...parts.map(name => {
          const b = button(name, name === now, () => {
            if (b.getAttribute('aria-pressed') === 'true') return;
            const from = body.offsetHeight;
            holdDrops(); partOf.set(pickId, name);
            row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
            list(name); flow(true); rise([...ul.children]); glide(from, body.offsetHeight);
          });
          b.append(el('span', 'count', String(files.filter(r => (r.part || parts[0]) === name).length))); return b;
        }));
        body.prepend(row); list(now);
        DROPS[`parts${i}`] = `#fold-${i} > .body > .subtabs`; delete spots[`parts${i}`];
      }
      const glide = (from, to, done) => {
        body.getAnimations().forEach(a => a.cancel());
        if (still.matches) { done?.(); return; }
        body.classList.add('moving');
        body.animate({ height: [from + 'px', to + 'px'] }, { duration: Math.min(420, 260 + Math.abs(to - from) / 8), easing: 'cubic-bezier(.25,.9,.3,1)' })
          .onfinish = () => { body.classList.remove('moving'); done?.(); };
      };
      const fill = () => {
        ul.append(...files.slice(0, course ? files.length : PREVIEW).map(item));
        if (course || files.length <= PREVIEW) return;
        const more = el('button', 'btn more', `Show all ${files.length}`); more.type = 'button';
        more.onclick = () => { ul.append(...files.slice(PREVIEW).map(item)); more.remove(); ul.children[PREVIEW].querySelector('a')?.focus({ preventScroll: true }); };
        body.append(more);
      };
      const box = el('section', layout === 'grid' ? 'fold grid' : 'fold card', el('div', 'top', el('h2', '', toggle), swap), body);
      box.id = `fold-${i}`; body.id = `fold-body-${i}`; toggle.setAttribute('aria-controls', body.id);
      const show = open => {
        if (open && !ul.children.length) fill();
        toggle.setAttribute('aria-expanded', open); box.classList.toggle('open', open);
        opened[open ? 'add' : 'delete'](toggle); foldAll.classList.toggle('on', opened.size > 1);
      };
      const start = folds.get(id) ?? openAll;
      show(start); body.hidden = !start;
      toggle.onclick = () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true', from = body.hidden ? 0 : body.offsetHeight;
        folds.set(id, open); show(open); body.hidden = false; flow(false);
        if (!still.matches) ul.animate({ opacity: open ? [.3, 1] : [1, 0] }, { duration: 340 });
        glide(from, open ? body.offsetHeight : 0, () => { body.hidden = !open; });
      };
      return box;
    });
    if (course && layout === 'grid') warm(hits);
    return [el('div', 'finder', el('h1', 'title', course ? names[course] || 'Other files' : 'Search results'),
        el('div', 'segments', segment(OURS, mine.length, ours, OURS), segment(SENIORS, seniors.length, !ours, 'salami')),
        el('div', 'chips', [...D.courses].sort((a, b) => Boolean(labCode(a.code)) - Boolean(labCode(b.code))).map(c => {
          const b = button(c.code, c.code === course, () => openCourse(c.code)); b.title = c.name; if (labCode(c.code)) b.className = 'lab'; return b;
        }), (() => { const b = button(OTHERS, course === OTHERS, () => openCourse(OTHERS)); b.title = 'Files outside the course folders'; b.className = 'lab others'; return b; })()),
        el('div', 'line', pick, safe(drive) ? driveLink(drive) : null, foldAll,
          el('div', 'looks', look('list', 'List view'), look('grid', 'Thumbnail view')))),
      found && hits.length && (found.close || found.guess) ? el('p', 'soft sm hint', found.guess ? 'No file uses that exact spelling, so these are for the closest words.' : 'No file has all of those words, so these are the closest.') : null,
      ...(hits.length ? [el('div', 'folds', sections)] : [el('section', 'card none', el('p', 'empty', none))])];
  }
};

// Water motion. Every group with one selected item gets a drop behind it. The drop's front edge moves faster than
// its back edge, so it stretches on the way and settles with a small wobble.
const DROPS = { side: '#nav', top: '#extra', sets: '.segments', looks: '.looks', chips: '.chips' };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const FAST = { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }, SLOW = { duration: 560, easing: 'cubic-bezier(.3,1.3,.5,1)' };
const SPRING = { duration: 480, easing: 'cubic-bezier(.3,1.35,.5,1)' };
const spots = {};
function flow(move) {
  for (const [key, find] of Object.entries(DROPS)) {
    const group = document.querySelector(find);
    if (!group) { delete spots[key]; continue; }
    let drop = group.querySelector(':scope > .drop');
    if (!drop) { drop = el('i', 'drop'); drop.setAttribute('aria-hidden', 'true'); group.append(drop); }
    const on = group.querySelector('[aria-pressed=true], [aria-current]'), from = spots[key], go = move && !still.matches;
    if (getComputedStyle(drop).display === 'none') { delete spots[key]; continue; }
    if (!on || !on.offsetWidth) {
      if (from && go) drop.animate({ scale: [1, 0] }, { duration: 220, easing: 'ease-in' });
      drop.style.scale = 0; delete spots[key]; continue;
    }
    const to = spots[key] = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const W = group.clientWidth, H = group.clientHeight;
    const edges = b => ({ left: b.x, right: W - b.x - b.w, top: b.y, bottom: H - b.y - b.h });
    const end = edges(to);
    drop.getAnimations().forEach(a => a.cancel());
    drop.style.scale = 1;
    for (const k in end) drop.style[k] = end[k] + 'px';
    if (!go) continue;
    if (!from) { if (key === 'top') drop.animate({ scale: [0, 1] }, SPRING); continue; }
    const start = edges(from), slant = Math.abs(to.x - from.x) > 2 && Math.abs(to.y - from.y) > 2;
    let moved = false;
    for (const k in end) if (Math.abs(end[k] - start[k]) > 1) {
      // An edge whose inset shrinks is travelling outwards, so it leads. A slanted move stretches less.
      drop.animate({ [k]: [start[k] + 'px', end[k] + 'px'] }, end[k] < start[k] ? { ...FAST, duration: slant ? 400 : FAST.duration } : { ...SLOW, duration: slant ? 500 : SLOW.duration });
      moved = true;
    }
    // The newly selected item fades from its resting colours while the drop arrives.
    const rest = [...group.children].find(c => c !== on && c !== drop && c.offsetWidth);
    if (moved && rest) { const { color, backgroundColor } = getComputedStyle(rest); on.animate([{ color, backgroundColor }, {}], { duration: 260, easing: 'ease-in' }); }
  }
}
// Remembers where each drop is right now, so a quick second tap continues from there.
function holdDrops() {
  for (const [key, find] of Object.entries(DROPS)) {
    const drop = spots[key] && document.querySelector(`${find} > .drop`);
    if (drop?.offsetWidth) spots[key] = { x: drop.offsetLeft, y: drop.offsetTop, w: drop.offsetWidth, h: drop.offsetHeight };
  }
}
const rise = nodes => { if (!still.matches) nodes.forEach((n, i) => n.animate({ opacity: [.35, 1], translate: ['0 8px', '0 0'] }, { duration: 260, delay: Math.min(i, 4) * 18, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })); };

let lastView;
function render() {
  const [name, query] = location.hash.slice(1).split('?');
  if (name === 'main') { $('main').focus(); return; }
  const view = pages[name] ? name : 'home', p = new URLSearchParams(query);
  holdDrops();
  // The phone bar's highlight is one drop (nav::after). It flows between the first three tabs and dries up elsewhere.
  const bar = $('nav'), spot = Object.keys(VIEWS).indexOf(view), was = Number(bar.style.getPropertyValue('--i'));
  if (spot > 2) bar.className = 'dry';
  else {
    if (bar.className === 'dry') bar.className = '';
    else if (spot !== was) bar.className = spot > was ? 'fwd' : 'back';
    bar.style.setProperty('--i', spot);
  }
  document.querySelectorAll('#nav a, #extra a').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = `${VIEWS[view]}, CSE 23 B`;
  if (document.activeElement !== $('q')) $('q').value = view === 'files' ? p.get('q') || '' : '';
  $('main').replaceChildren(...pages[view](p).filter(Boolean));
  if (view !== lastView) {
    scrollTo(0, 0);
    // Chips on another page are a different set, so their drop starts fresh there.
    delete spots.chips;
    if (lastView) rise([...$('main').children]);
  }
  flow(Boolean(lastView));
  lastView = view;
}

// sw.js serves the site from the device. This asks it to look for updates and shows them: new class data appears in
// place, and a new design reloads the page, but never while someone is using it.
function keepFresh(showData) {
  const sw = navigator.serviceWorker;
  // Local previews skip the stored copy so edits show at once. Add ?sw to the address to test it there.
  if (!sw || !(location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) return;
  let used = false, reload = false, asked = Date.now();
  ['pointerdown', 'keydown', 'wheel'].forEach(t => addEventListener(t, () => { used = true; }, { once: true, passive: true }));
  const restart = () => {
    // At most one automatic reload a minute, in case servers briefly disagree about the newest version.
    if (Date.now() - Number(sessionStorage.getItem('restarted')) < 60000) return;
    sessionStorage.setItem('restarted', Date.now()); location.reload();
  };
  sw.addEventListener('message', e => {
    if (e.data.code) { reload = true; if (!used || document.hidden) restart(); }
    else if (e.data.data && !reload) showData().catch(console.error);
  });
  sw.controller?.postMessage('refresh');
  sw.register('sw.js').catch(console.error);
  document.addEventListener('visibilitychange', () => {
    // A short wait makes sure the tab was really left, not closed.
    if (document.hidden) { if (reload) setTimeout(() => { if (document.hidden) restart(); }, 1500); }
    else if (Date.now() - asked > 60000) { asked = Date.now(); sw.controller?.postMessage('refresh'); }
  });
}

(async () => {
  document.querySelectorAll('[data-icon]').forEach(i => i.replaceWith(icon(i.dataset.icon)));
  $('nav').className = 'dry';
  $('nav').append(...Object.entries(VIEWS).map(([k, v]) => go('#' + k, TOP.includes(k) ? 'wide' : '', icon(k), el('span', '', v))));
  $('extra').append(...TOP.map(k => { const a = go('#' + k, '', icon(k)); a.title = VIEWS[k]; a.setAttribute('aria-label', VIEWS[k]); return a; }));
  try {
    const keys = ['courses', 'routine', 'term', 'deadlines', 'notices', 'resources', 'teachers', 'guide'];
    // A dropped connection gets two more tries before the page gives up.
    const load = async (k, tries = 3) => {
      try {
        const r = await fetch(`data/${k}.json`, { cache: 'no-cache' });
        if (!r.ok) throw new Error(k);
        return await r.json();
      } catch (e) {
        if (tries === 1) throw e;
        await new Promise(done => setTimeout(done, 400));
        return load(k, tries - 1);
      }
    };
    const read = async () => {
      const got = await Promise.all(keys.map(k => load(k)));
      D = Object.fromEntries(keys.map((k, i) => [k, got[i]]));
      names = Object.fromEntries(D.courses.map(c => [c.code, c.name]));
      D.written = D.resources; addUploads();
    };
    await read();
    const tick = () => { const p = clockNow(); today = `${p.year}-${p.month}-${p.day}`; clock = `${p.hour}:${p.minute}`; };
    tick();
    $('date').textContent = fmt(today, { weekday: 'long', day: 'numeric', month: 'long' });
    checkUploads(); // Runs beside the first paint and never holds it up.
    progress(); render();
    addEventListener('hashchange', render);
    addEventListener('resize', () => flow(false));
    document.fonts?.addEventListener('loadingdone', () => flow(false));
    // Coming back to an open tab refreshes "happening now" and the days left.
    keepFresh(async () => { if (topics) { asking = null; needTopics(); } await read(); progress(); render(); });
    let listed = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - listed > 60000) { listed = Date.now(); checkUploads(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); progress(); if (lastView === 'home') render(); } });
    $('q').addEventListener('focus', needTopics);
    let setBefore = null;
    $('q').addEventListener('input', () => {
      const p = new URLSearchParams(location.hash.startsWith('#files') ? location.hash.split('?')[1] : '');
      // A search looks in both sets and opens the one with the best match. Clearing it returns to the earlier set.
      if (!p.get('q')) setBefore = p.get('set');
      p.delete('set');
      if ($('q').value) p.set('q', $('q').value);
      else { p.delete('q'); if (setBefore) p.set('set', setBefore); }
      history.replaceState(null, '', '#files' + (p.toString() ? '?' + p : ''));
      render();
    });
  } catch (e) {
    console.error(e);
    $('main').replaceChildren(el('section', 'card', el('h1', 'title', 'The class data did not load'), el('p', 'soft', 'Reload the page. If it still fails, tell the class representative.')));
  }
})();
