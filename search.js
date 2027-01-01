// File search. It matches titles, teachers, courses and the words inside the files (data/topics.json), understands
// short forms and typing mistakes, and puts the best match first. tools/topics.cjs uses the same word rules.
const Search = (() => {
  const clean = text => (text || '').toLowerCase().normalize('NFKC').replace(/[’'`]/g, '')
    .replace(/\ba[\s-]*(\*|star\b)/g, ' astar ').replace(/\bcse[\s_-]*(\d{3})/g, ' $1 ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  // Word endings are cut so that schedule, scheduled and scheduling meet.
  function stem(w) {
    if (w === 'paging') return w; // A topic of its own, not the pages of a file.
    if (w.length < 4 || /\d/.test(w)) return w === 'cts' ? 'ct' : w;
    if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
    else if (/(ss|sh|ch|x|z)es$/.test(w)) w = w.slice(0, -2);
    else if (/[^sui]s$/.test(w)) w = w.slice(0, -1);
    const cut = w.match(/^(.{4,}?)(izations?|isations?|ations?|ized?|ised?|ating|ated?|ions?)$/) || w.match(/^(.*[aeiouy].*?)(ing|ed)$/);
    if (cut && cut[1].length > 2) w = cut[1].replace(/([bdgmnprt])\1$/, '$1');
    return w.length > 3 ? w.replace(/e$/, '') : w;
  }
  const split = text => clean(text).split(' ').filter(Boolean), words = text => split(text).map(stem);

  // Each line lists ways to say the same thing. Whichever one is typed, files with any of them are found.
  // The first lines name kinds of files, so they look at a file's labels and never inside it.
  const [KINDS, SAME] = `ct|class test
final|term final|tf
past question|previous question|past year question|previous year question|old question|question bank|pyq|final|class test
question|final|class test|quiz
solution|solve|solved|answer|solved question
slide|lecture|ppt|pptx
note|handnote|hand note|class note|khata|chotha
offline|assignment
online|lab test|lab exam
outline|syllabus
-
os|operating system
ai|artificial intelligence
ml|machine learning
stat|statistics|301
math|mathematics
bash|shell|shell script
syscall|system call
scheduler|scheduling
parser|parsing
lexer|lexical analysis|lexical analyzer|scanner|tokenizer
cfg|context free grammar
sdt|syntax directed translation
sdd|syntax directed definition
icg|intermediate code generation|intermediate code
tac|3ac|three address code
maximum likelihood|mle
confidence interval|ci
central limit theorem|clt
law of large numbers|lln
moment generating function|mgf
random variable|rv
bayes|bayesian
queueing|queuing|queue theory
constraint satisfaction|csp
markov decision process|mdp
hidden markov model|hmm
bayesian network|bayes net|belief network
genetic algorithm|ga|evolutionary
travelling salesman|traveling salesman|tsp
simulated annealing|annealing
n puzzle|8 puzzle|15 puzzle|npuzzle
alpha beta|alphabeta|alpha beta pruning
minimax|min max|adversarial search
breadth first|bfs
depth first|dfs
uniform cost|ucs
inter process communication|interprocess communication|ipc
round robin|rr
shortest job first|sjf
multi level feedback queue|multilevel feedback queue|mlfq
least recently used|lru
translation lookaside buffer|tlb
virtual memory|vm
hard disk|hdd|disk drive
fast file system|ffs
log structured file system|lfs
analog to digital|adc
pulse width modulation|pwm
serial communication|uart|usart
twi|i2c
interrupt service routine|isr
pthread|posix thread`.split('\n-\n').map(half => half.split('\n').map(line => line.split('|').map(words)));
  const GROUPS = [...KINDS.map(list => ({ list, kind: true })), ...SAME.map(list => ({ list }))];
  const SKIP = new Set(words('the of for in on to and or with sir sirs maam madam mam miss pdf doc docs find give show me i need want about what whats is are how which do does where from any all please some please topic topics related it my our by'));

  const has = (list, part, at) => part.every((w, i) => list[at + i] === w);
  // Splits a search into terms. Each term is a list of phrases, and a file needs one of them.
  function parse(text, teachers, courses) {
    const all = split(text).map(raw => ({ raw, word: stem(raw) })), kept = all.filter((x, i) => !SKIP.has(x.word) && x.raw !== 'files' && !(x.raw === 'file' && i === all.length - 1));
    const used = kept.length ? kept : all, list = used.map(x => x.word), terms = [];
    for (let i = 0; i < list.length;) {
      if (courses.has(list[i])) { terms.push({ course: list[i] }); i++; continue; }
      let best = null, size = 0;
      for (const group of GROUPS) for (const phrase of group.list) if (phrase.length > size && has(list, phrase, i)) { best = group; size = phrase.length; }
      const typed = list.slice(i, i + (size || 1));
      const alts = [typed, ...(best?.list || []).filter(p => p.join(' ') !== typed.join(' '))];
      if (typed.length === 1) for (const code of teachers[typed[0]] || []) alts.push([code]);
      terms.push({ alts, kind: best?.kind, long: used[i].raw.length > 5, last: i + typed.length === list.length && !/\s$/.test(text) });
      i += typed.length;
    }
    return terms;
  }

  // Counts typing mistakes: a wrong, missing, extra or swapped letter each count once.
  function slips(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    let before = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
        low = Math.min(low, next[j]);
      }
      if (low > most) return most + 1;
      before = row; row = next;
    }
    return row[b.length];
  }

  const PARTS = [['title', 12], ['type', 7], ['section', 7], ['part', 7], ['note', 6], ['detail', 6], ['course', 6], ['folder', 3], ['file', 3]];
  // topics: { files: [Drive ids], words: { word: "file.weight.page.page file.weight" } }, or null while it loads.
  function make(files, names, topics, people = []) {
    const number = new Map((topics?.files || []).map((id, i) => [id, i])), inside = topics?.words || {};
    const docs = files.map(r => {
      const text = { ...r, course: r.course ? `${r.course} ${names[r.course] || ''}` : 'others' }, found = new Map();
      for (const [part, worth] of PARTS) for (const w of words(text[part])) if ((found.get(w) || 0) < worth) found.set(w, worth);
      const id = (r.link || '').match(/(?:\/d\/|[?&]id=)([\w-]+)/)?.[1];
      return { r, found, code: r.course.slice(3), title: ` ${words(r.title).join(' ')} `, n: number.get(id) };
    });
    const teachers = Object.create(null);
    for (const t of people) for (const w of words(t.name)) if (w.length > 3) (teachers[w] ||= []).push(stem(t.initials.toLowerCase()));
    const vocabulary = new Set([...Object.keys(inside), ...docs.flatMap(d => [...d.found.keys()])]);
    const courses = new Set(files.map(r => r.course.slice(3)).filter(Boolean));
    const named = new Set(docs.flatMap(d => d.title.split(' ').filter(Boolean)));
    const opened = new Map();
    const pagesOf = word => {
      if (!opened.has(word)) opened.set(word, new Map((Object.hasOwn(inside, word) ? inside[word] : '').split(' ').filter(Boolean).map(x => { const [f, w, ...pages] = x.split('.').map(Number); return [f, { w, pages }]; })));
      return opened.get(word);
    };
    // Every known word that a typed word can stand for, with how much each counts.
    const meant = new Map();
    function meanings(word, last, long) {
      const key = [word, last, long].join();
      if (!meant.has(key)) {
        const list = []; let guess = false;
        if (vocabulary.has(word)) list.push([word, 1]);
        // A word still being typed matches what it may become. One or two letters only look at titles.
        if (!/\d/.test(word) && (word.length > 2 || last)) for (const v of word.length > 2 ? vocabulary : named) if (v !== word && v.startsWith(word)) list.push([v, word.length > 3 ? .75 : .5]);
        if (!list.length && word.length > 3 && !/\d/.test(word)) {
          const most = long ? 2 : 1, near = [];
          for (const v of vocabulary) {
            if (v.length < 4 || /\d/.test(v)) continue;
            const n = slips(word, v, most); if (n <= most) near.push([v, n + (v[0] === word[0] ? 0 : .5)]);
          }
          near.sort((a, b) => a[1] - b[1] || pagesOf(b[0]).size - pagesOf(a[0]).size);
          for (const [v, n] of near.slice(0, 8)) list.push([v, n < 1.5 ? .6 : .4]);
          guess = near.length > 0;
        }
        meant.set(key, { list: list.slice(0, 60), guess });
      }
      return meant.get(key);
    }

    return function find(text, allow = () => true) {
      const terms = parse(text, teachers, courses); let guess = false;
      if (!terms.length) return { hits: [], close: false, guess };
      for (const t of terms) if (!t.course) t.ready = t.alts.map((alt, i) => alt.map(w => { if (i) return vocabulary.has(w) ? [[w, .95]] : []; const m = meanings(w, t.last && w === alt.at(-1), t.long); guess ||= m.guess; return m.list; })).filter(alt => alt.every(w => w.length));
      // A file's own words count most. Words inside it count by how much the file is about them.
      const wordIn = (doc, choices, kind) => {
        let score = 0, pages = null, label = false, title = false;
        for (const [v, sure] of choices) {
          const own = (doc.found.get(v) || 0) * sure, page = kind || doc.n === undefined ? null : pagesOf(v).get(doc.n);
          const deep = page ? (1 + page.w * .6) * sure : 0;
          if (own > score) { score = own; label = true; title = doc.title.includes(` ${v} `); }
          if (deep > score) { score = deep; label = false; }
          if (page?.pages.length) pages = [...new Set([...(pages || []), ...page.pages])];
        }
        return score && { score, pages: label && !title ? null : pages, label };
      };
      const both = (a, b) => a && b ? a.filter(p => b.includes(p)) : a || b;
      const scored = [];
      for (const doc of docs) {
        if (!allow(doc.r)) continue;
        let score = 0, met = 0, spots = null;
        for (const t of terms) {
          if (t.course) { if (doc.code === t.course) { met++; score += 12; } continue; }
          let best = null;
          for (const alt of t.ready) {
            // A two-letter short form that was not typed, like rr for round robin, is too vague to trust inside a file.
            const vague = alt !== t.ready[0] && alt.length === 1 && alt[0][0][0].length < 3;
            const got = alt.map(w => wordIn(doc, w, t.kind || vague));
            if (got.some(g => !g)) continue;
            // The words of a phrase must meet on a page, or sit in the file's own labels.
            const inText = got.filter(g => !g.label), together = inText.reduce((p, g) => both(p, g.pages), null);
            if (got.length > 1 && inText.length > 1 && together && !together.length) continue;
            const value = got.reduce((n, g) => n + g.score, 0) / got.length * (1 + .2 * (got.length - 1));
            if (!best || value > best.value) best = { value, pages: together || got.reduce((p, g) => both(p, g.pages), null) };
          }
          if (!best) continue;
          met += t.kind ? .5 : 1; score += best.value;
          if (best.pages?.length) { const shared = spots ? both(spots, best.pages) : best.pages; if (spots && shared.length) score += 2; spots = shared.length ? shared : spots; }
        }
        if (!met) continue;
        if (terms.length > 1 && doc.title.includes(` ${terms.map(t => t.course || t.alts[0].join(' ')).join(' ')} `)) score += 8;
        if (doc.r.set === '2027') score += 1; // Our own file wins a tie.
        if (/in one file/i.test(doc.r.title)) score -= 1.5;
        scored.push({ r: doc.r, score, met, pages: (spots || []).slice(0, 3).sort((a, b) => a - b) });
      }
      const most = Math.max(0, ...scored.map(s => s.met)), close = most < terms.reduce((n, t) => n + (t.kind ? .5 : 1), 0);
      const hits = scored.filter(s => s.met === most).sort((a, b) => b.score - a.score), top = hits[0]?.score || 0;
      return { hits: hits.filter(h => h.score >= top * .22), close, guess };
    };
  }
  return { words, make };
})();
if (typeof module !== 'undefined') module.exports = Search;
