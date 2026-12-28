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
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  math: '<path d="M17 7V4H6l7 8-7 8h11v-3"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 5l-2 14"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  graph: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="m11 7-5 9M13 7l5 9M7 18h10"/>'
};
const COURSE_ICON = { CSE301: 'math', CSE309: 'code', CSE310: 'code', CSE313: 'layers', CSE314: 'layers', CSE315: 'chip', CSE316: 'chip', CSE317: 'graph', CSE318: 'graph' };
const VIEWS = { home: 'Home', routine: 'Routine', updates: 'Updates', files: 'Files', guide: 'Guide', teachers: 'Teachers' };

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
// The chosen layout is remembered; storage can be blocked, so fall back to the list.
let layout = 'list';
try { if (localStorage.getItem('layout') === 'grid') layout = 'grid'; } catch {}
const gift = label => { const g = el('span', 'gift', icon('gift'), el('span', 'sr', label)); g.title = label; return g; };
// Senior-provided files carry a gift symbol on the file type.
const kind = r => {
  const k = el('span', 'kind', (r.file.split('.').pop() || 'file').toUpperCase());
  if (r.set !== OURS) k.append(gift(SENIORS));
  return k;
};
function thumb(r, about) {
  const box = el('div', 'preview', kind(r)), id = (r.link || '').match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
  if (id) {
    const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
    img.onload = () => box.classList.add('loaded'); img.onerror = () => img.remove();
    img.src = `https://drive.google.com/thumbnail?id=${id}&sz=w480`; box.prepend(img);
  }
  const body = [box, el('div', 'about', el('strong', '', r.title), about)];
  return el('li', r.set === OURS ? 'thumb ours' : 'thumb', safe(r.link) ? out(r.link, '', '', ...body) : el('div', '', ...body));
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

let D, today, clock, names, pickedDay;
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

function heroes() {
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
  const now = el('section', 'hero now', el('div', 'say', el('p', '', small), el('h1', '', big), el('p', '', note), go('#routine', 'btn white', 'See the week')),
    list.length ? el('ol', 'day', list.map(c => el('li', live && c === cur ? 'on' : live && c.end <= clock ? 'past' : '', el('span', 'num', time(c.start)), el('span', '', c.course)))) : null);
  const u = upcoming()[0];
  const next = el('section', 'hero next', el('div', 'say', el('p', 'soft', 'Next deadline'),
    el('h2', 'big', u ? [u.course, u.title].filter(Boolean).join(' ') : 'Nothing is due'),
    el('p', 'soft', u ? [until(gap(today, u.date)), u.time && time(u.time), u.group !== 'All' && u.group].filter(Boolean).join(', ') : 'New CTs and offlines will show up here.'),
    go('#updates', 'btn accent', 'All deadlines')),
    u ? el('div', 'leaf', el('b', '', fmt(u.date, { month: 'long' })), el('strong', '', fmt(u.date, { day: 'numeric' })), el('span', '', fmt(u.date, { weekday: 'long' }))) : null);
  return el('div', 'heroes', now, next);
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

function dayCard() {
  const box = el('section', 'card');
  const draw = () => {
    const d = pickedDay;
    box.replaceChildren(el('div', 'top', el('h2', '', 'Routine'), go('#routine', '', 'Full week')),
      el('div', 'tabs', Object.keys(WEEK).map(k => button(k, k === d, () => { pickedDay = k; draw(); box.querySelector('[aria-pressed=true]').focus(); }))),
      el('ol', '', D.routine[d].map(c => el('li', 'slot' + (isLab(c) ? ' lab' : ''), el('span', 'num soft', span(c)),
        el('div', '', el('strong', '', `${c.course} ${names[c.course]}`), el('p', 'soft sm', `${room(c.room)}, ${c.teachers}`))))));
  };
  draw();
  return box;
}

function courseCards() {
  const teachers = {};
  Object.values(D.routine).flat().forEach(c => { teachers[c.course] = c.teachers; });
  const card = c => go(`#files?course=${c.code}`, 'card course' + (labCode(c.code) ? ' lab' : ''),
    el('p', 'soft sm', c.code), el('h3', '', c.name),
    el('div', 'foot', el('span', 'dot', icon(COURSE_ICON[c.code] || 'files')),
      el('div', 'sm', el('div', '', teachers[c.code] || ''), el('div', 'soft', `${D.resources.filter(r => r.course === c.code).length} files`))));
  const theory = D.courses.filter(c => !labCode(c.code)), labs = D.courses.filter(c => labCode(c.code));
  return [
    el('section', '', el('div', 'top', el('h2', '', 'Courses'), go('#files', '', 'All files')), el('div', 'courses', theory.map(card))),
    el('section', '', el('div', 'top', el('h2', '', 'Labs')), el('div', 'courses labs', labs.map(card)))
  ];
}

const pages = {
  home() {
    const news = notices().slice(0, 3);
    return [heroes(),
      news.length ? el('section', 'card', el('div', 'top', el('h2', '', 'Latest notices'), go('#updates', '', 'All notices')), list(news.map(noticeRow))) : null,
      ...courseCards(),
      el('div', 'split', dayCard(), el('section', 'card', el('div', 'top', el('h2', '', 'Deadlines'), go('#updates', '', 'See all')),
        list(upcoming().slice(0, 4).map(deadlineRow), 'Nothing is due right now.')))];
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
      });
    };
    const theory = t => [...(taught[t.initials] || [])].some(c => !labCode(c));
    const block = (label, people) => people.length ? el('section', '', el('div', 'top', el('h2', '', label)), el('ul', 'people', people.map(card))) : null;
    return [el('div', 'heading', el('h1', 'title', 'Teachers'), el('p', 'legend sm', el('span', 'gift', icon('gift')), 'Also taught Batch 22, last year')), block('Course teachers', D.teachers.filter(theory)), block('Lab teachers', D.teachers.filter(t => !theory(t)))];
  },
  files(p) {
    const ours = p.get('set') === OURS, course = p.get('course') || '', type = p.get('type') || '', words = (p.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean);
    const set = (k, v) => { const n = new URLSearchParams(p); v ? n.set(k, v) : n.delete(k); location.hash = 'files' + (n.toString() ? '?' + n : ''); };
    const pick = el('select'); pick.setAttribute('aria-label', 'File type');
    pick.append(new Option('All types', ''), ...[...new Set(D.resources.map(r => r.type))].sort().map(t => new Option(t, t)));
    pick.value = type; pick.onchange = () => set('type', pick.value);
    const match = D.resources.filter(r => (!course || r.course === course) && (!type || r.type === type)
      && words.every(w => `${r.set || SENIORS} ${r.course} ${names[r.course] || ''} ${r.type} ${r.title} ${r.note} ${r.folder} ${r.file}`.toLowerCase().includes(w)))
      .sort((a, b) => safe(b.link) - safe(a.link));
    const mine = match.filter(r => r.set === OURS), seniors = match.filter(r => r.set !== OURS), hits = ours ? mine : seniors;
    const segment = (name, count, on, value) => { const b = button(name, on, () => set('set', value)); if (!value) b.prepend(icon('gift')); b.append(el('span', 'count', String(count))); return b; };
    const look = (name, label) => {
      const b = button('', layout === name, () => {
        layout = name; try { localStorage.setItem('layout', name); } catch {}
        render(); document.querySelector('.looks [aria-pressed=true]').focus();
      });
      b.append(icon(name)); b.setAttribute('aria-label', label); b.title = label; return b;
    };
    const none = !ours || D.resources.some(r => r.set === OURS) ? 'No files match. Try fewer words or another course.'
      : 'No 2027 files yet. Slides, notes and questions from our own term will be added here.';
    const drive = ours ? OURS_DRIVE : D.courses.find(c => c.code === course)?.drive, any = D.resources.some(r => safe(r.link));
    // One course is split into its sections; everything together is split by course.
    const groups = new Map();
    for (const r of hits) {
      const key = course ? r.section || r.type : r.course;
      groups.has(key) ? groups.get(key).push(r) : groups.set(key, [r]);
    }
    const about = r => {
      const text = course ? r.detail ?? r.note : [r.type, r.note].filter(Boolean).join(', ');
      return text ? el('p', 'soft sm', text) : null;
    };
    const item = r => layout === 'grid' ? thumb(r, about(r))
      : el('li', r.set === OURS ? 'row ours' : 'row', kind(r), el('div', '', el('strong', '', r.title), about(r)),
        safe(r.link) ? out(r.link, 'round', `Open ${r.title}`, icon('arrow')) : any ? el('span', 'soft sm', 'No link yet') : null);
    const sections = [...groups].map(([key, files]) => {
      const label = course ? key : key ? `${key} ${names[key] || ''}` : 'All courses';
      const ul = el('ul', layout === 'grid' ? 'thumbs' : ''), head = el('div', 'top', el('h2', '', label), el('span', 'soft sm', `${files.length} ${files.length === 1 ? 'file' : 'files'}`));
      ul.append(...files.slice(0, course ? files.length : PREVIEW).map(item));
      if (!course && files.length > PREVIEW) {
        const more = el('button', 'btn more', `Show all ${files.length}`); more.type = 'button';
        more.onclick = () => { ul.append(...files.slice(PREVIEW).map(item)); more.remove(); ul.children[PREVIEW].querySelector('a')?.focus(); };
        return el('section', layout === 'grid' ? 'group' : 'card group', head, ul, more);
      }
      return el('section', layout === 'grid' ? 'group' : 'card group', head, ul);
    });
    return [el('div', 'heading', el('h1', 'title', course ? names[course] || 'Files' : 'Files'),
        el('div', 'segments', segment(SENIORS, seniors.length, !ours, ''), segment(OURS, mine.length, ours, OURS))),
      el('div', 'filters', el('div', 'chips', button('All', !course, () => set('course', '')), D.courses.map(c => button(c.code, c.code === course, () => set('course', c.code)))),
        el('div', 'line', pick, safe(drive) ? out(drive, 'btn', '', 'Open Drive folder') : null,
          el('div', 'looks', look('list', 'List view'), look('grid', 'Thumbnail view')), el('p', 'soft sm', any || ours ? `${hits.length} ${hits.length === 1 ? 'file' : 'files'}` : `${hits.length} files. Drive links are being added.`))),
      ...(hits.length ? sections : [el('section', 'card', el('p', 'empty', none))])];
  }
};

let lastView;
function render() {
  const [name, query] = location.hash.slice(1).split('?');
  if (name === 'main') { $('main').focus(); return; }
  const view = pages[name] ? name : 'home', p = new URLSearchParams(query);
  document.querySelectorAll('#nav a').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.title = `${VIEWS[view]}, CSE 23 B`;
  if (document.activeElement !== $('q')) $('q').value = view === 'files' ? p.get('q') || '' : '';
  const chips = document.querySelector('.chips')?.scrollLeft;
  $('main').replaceChildren(...pages[view](p).filter(Boolean));
  if (view === lastView && chips) document.querySelector('.chips').scrollLeft = chips;
  if (view !== lastView) scrollTo(0, 0);
  lastView = view;
}

(async () => {
  document.querySelectorAll('[data-icon]').forEach(i => i.replaceWith(icon(i.dataset.icon)));
  $('nav').append(...Object.entries(VIEWS).map(([k, v]) => go('#' + k, '', icon(k), v)));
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
    const got = await Promise.all(keys.map(k => load(k)));
    D = Object.fromEntries(keys.map((k, i) => [k, got[i]]));
    names = Object.fromEntries(D.courses.map(c => [c.code, c.name]));
    const tick = () => { const p = clockNow(); today = `${p.year}-${p.month}-${p.day}`; clock = `${p.hour}:${p.minute}`; };
    tick();
    pickedDay = dayKey(nextDay() || D.term[0].start);
    if (!WEEK[pickedDay]) pickedDay = 'Sat';
    $('date').textContent = fmt(today, { weekday: 'long', day: 'numeric', month: 'long' });
    progress(); render();
    addEventListener('hashchange', render);
    // Coming back to an open tab refreshes "happening now" and the days left.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); progress(); if (lastView === 'home') render(); } });
    $('q').addEventListener('input', () => {
      const p = new URLSearchParams(location.hash.startsWith('#files') ? location.hash.split('?')[1] : '');
      $('q').value ? p.set('q', $('q').value) : p.delete('q');
      history.replaceState(null, '', '#files' + (p.toString() ? '?' + p : ''));
      render();
    });
  } catch (e) {
    console.error(e);
    $('main').replaceChildren(el('section', 'card', el('h1', 'title', 'The class data did not load'), el('p', 'soft', 'Reload the page. If it still fails, tell the class representative.')));
  }
})();
