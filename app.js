const $ = id => document.getElementById(id);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed'];
const PAGE = 30;

// All text goes through textContent, so data files can never inject HTML.
function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.filter(k => k !== null && k !== undefined && k !== ''));
  return n;
}
function link(url, text) {
  if (!/^https:\/\//.test(url || '')) return null;
  const a = el('a', '', text);
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  return a;
}
// Dates are plain YYYY-MM-DD strings; the day always follows Dhaka time.
const nowParts = () => Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
}).formatToParts(new Date()).map(p => [p.type, p.value]));
const utc = d => new Date(d + 'T00:00:00Z');
const addDays = (d, n) => new Date(utc(d).getTime() + n * 864e5).toISOString().slice(0, 10);
const gap = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const dayKey = d => DAYS[utc(d).getUTCDay()];
const nice = (d, o = {}) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', ...o }).format(utc(d));
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')}`; };
const span = c => `${clock(c.start)} to ${clock(c.end)}`;
const room = r => /^\d/.test(r) ? 'Room ' + r : r;

async function load(name) {
  const r = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(name);
  return r.json();
}

function showDay(routine, term, names, today, time) {
  const now = term.find(t => t.start <= today && today <= t.end);
  const next = term.find(t => t.start > today);
  $('term').textContent = now ? `${now.name}, until ${nice(now.end)}`
    : next ? `${next.name} from ${nice(next.start, { year: 'numeric' })}` : 'The term is over';
  const running = d => term.some(t => t.classes && t.start <= d && d <= t.end);
  let day = null;
  for (let i = 0; i < 250; i++) {
    const d = addDays(today, i), list = routine[dayKey(d)];
    if (list && running(d) && (i > 0 || list.some(c => c.end > time))) { day = d; break; }
  }
  if (!day) { $('day-title').textContent = 'No more classes this term'; return; }
  const away = gap(today, day);
  $('day-title').textContent = away === 0 ? 'Today’s classes' : away === 1 ? 'Tomorrow’s classes' : `Next classes: ${nice(day, { weekday: 'long', month: 'long' })}`;
  $('day-classes').append(...routine[dayKey(day)].map(c => el('li', '',
    el('span', 'time', span(c)), el('strong', '', `${c.course} ${names[c.course] || ''}`),
    el('span', 'meta', `${room(c.room)}, ${c.teachers}`))));
}

function showWeek(routine, today) {
  $('week').append(...WEEK.map(d => el('div', d === dayKey(today) ? 'now' : '',
    el('h3', '', { Sat: 'Saturday', Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday' }[d]),
    el('ul', '', ...routine[d].map(c => el('li', '', el('span', 'meta time', span(c)),
      el('strong', '', c.course), el('span', 'meta', room(c.room))))))));
}

function showDeadlines(items, today) {
  const rows = items.filter(d => d.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!rows.length) return $('deadline-list').append(el('li', 'meta', 'Nothing is due right now.'));
  $('deadline-list').append(...rows.map(d => {
    const n = gap(today, d.date);
    return el('li', '', el('div', '', link(d.link, d.title) || d.title,
      el('div', 'meta', [d.course, d.type, d.group && d.group !== 'All' ? d.group : '', d.details].filter(Boolean).join(', '))),
      el('div', 'side', el('div', '', nice(d.date) + (d.time ? ', ' + clock(d.time) : '')),
        el('div', n <= 3 ? 'soon' : '', n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days left`)));
  }));
}

function showNotices(items) {
  if (!items.length) return $('notice-list').append(el('li', 'meta', 'No notices yet.'));
  $('notice-list').append(...[...items].sort((a, b) => b.date.localeCompare(a.date)).map(n =>
    el('li', '', el('div', '', link(n.link, n.title) || n.title, el('div', 'meta', [n.course, n.from, n.details].filter(Boolean).join(', '))),
      el('div', 'side', nice(n.date)))));
}

function showResources(items, courses) {
  $('folders').append(...courses.map(c => link(c.drive, `${c.code} Drive folder`)).filter(Boolean));
  const option = (sel, v, t = v) => sel.append(new Option(t, v));
  courses.forEach(c => option($('f-course'), c.code, `${c.code} ${c.name}`));
  [...new Set(items.map(r => r.type))].sort().forEach(t => option($('f-type'), t));
  const params = new URLSearchParams(location.search);
  $('q').value = params.get('q') || '';
  $('f-course').value = params.get('course') || '';
  $('f-type').value = params.get('type') || '';
  if ($('f-course').selectedIndex < 0) $('f-course').value = '';
  if ($('f-type').selectedIndex < 0) $('f-type').value = '';
  const has = r => /^https:\/\//.test(r.link || '');
  let shown = PAGE;
  function draw() {
    const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = items.filter(r => (!$('f-course').value || r.course === $('f-course').value)
      && (!$('f-type').value || r.type === $('f-type').value) && (!$('f-linked').checked || has(r))
      && words.every(w => `${r.course} ${r.type} ${r.title} ${r.folder}`.toLowerCase().includes(w)))
      .sort((a, b) => has(b) - has(a));
    $('count').textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'file' : 'files'}` : 'No files match. Try fewer words or another course.';
    $('resource-list').replaceChildren(...hits.slice(0, shown).map(r => el('li', '',
      el('div', '', link(r.link, r.title) || r.title, el('div', 'meta', [r.course, r.type, r.folder].filter(Boolean).join(', '))),
      el('div', 'side', has(r) ? (r.file.split('.').pop() || '').toUpperCase() : 'No link yet'))));
    $('more').hidden = hits.length <= shown;
  }
  function changed() {
    shown = PAGE;
    const p = new URLSearchParams();
    if ($('q').value) p.set('q', $('q').value);
    if ($('f-course').value) p.set('course', $('f-course').value);
    if ($('f-type').value) p.set('type', $('f-type').value);
    history.replaceState(null, '', location.pathname + (p.size ? '?' + p : '') + location.hash);
    draw();
  }
  ['q', 'f-course', 'f-type', 'f-linked'].forEach(id => $(id).addEventListener('input', changed));
  $('more').addEventListener('click', () => { shown += PAGE; draw(); });
  draw();
}

(async () => {
  try {
    const [courses, routine, term, deadlines, notices, resources] = await Promise.all(
      ['courses', 'routine', 'term', 'deadlines', 'notices', 'resources'].map(load));
    const p = nowParts(), today = `${p.year}-${p.month}-${p.day}`;
    showDay(routine, term, Object.fromEntries(courses.map(c => [c.code, c.name])), today, `${p.hour}:${p.minute}`);
    showWeek(routine, today);
    showDeadlines(deadlines, today);
    showNotices(notices);
    showResources(resources, courses);
  } catch (e) {
    $('day-title').textContent = 'The class data did not load';
    $('term').textContent = 'Reload the page. If it still fails, tell the class representative.';
    console.error(e);
  }
})();
