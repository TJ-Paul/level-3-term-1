// Writes data/topics.json, the words search knows from inside the files. It stores only words and page numbers, never the text.
// Usage: node tools/topics.cjs text.json   where text.json is [{ id: Drive id, title, pages: ["text", ...], read: [pages read from a picture] }]
const fs = require('fs'), path = require('path'), { words } = require('../search.js');
const files = JSON.parse(fs.readFileSync(process.argv[2])).filter(f => f.id && f.pages.some(p => p.trim()));
const english = new Set(words(fs.readFileSync('/usr/share/dict/words', 'utf8')));
const COMMON = new Set(words(`a an the of and or to in is are was were be been being it its this that these those for on at by with as from into than then there here
  we you they he she i our your their his her them us me my if else not no so but can could will would shall should may might must do does did done have has had
  which what when where who whom why how all any each every some such same other another more most many much few less least also only just very too both either
  next last new use used using uses get got let see say make made take give given go going come like well now again still even
  up down out over under about after before between through during without within because while until however therefore thus hence
  example figure shown show note page slide chapter section buet dept department cse bangladesh university engineering technology copyright reserved
  edition pearson prof professor dr lecture question answer mark time date total part book www http https com org pdf`));
const counts = files.map(f => {
  const typed = new Map(), all = new Map(), read = new Set(f.read || []);
  f.pages.forEach((text, i) => {
    for (const w of words(text)) {
      if (w.length < 2 || w.length > 24 || COMMON.has(w) || /^\d+$/.test(w) && !/^(8086|8088|80[1-4]86|802\d\d)$/.test(w) || /\d.*[a-z].*\d|^\d+[a-z]/.test(w) && w.length > 4) continue;
      if (!all.has(w)) all.set(w, new Map());
      all.get(w).set(i + 1, (all.get(w).get(i + 1) || 0) + 1);
      if (!read.has(i)) typed.set(w, true);
    }
  });
  return { all, typed };
});
const seen = new Map(), trusted = new Set();
for (const { all, typed } of counts) { for (const w of all.keys()) seen.set(w, (seen.get(w) || 0) + 1); for (const w of typed.keys()) trusted.add(w); }
const index = Object.create(null); // Words such as "constructor" must not meet built-in names.
files.forEach((f, n) => {
  const title = new Set(words(f.title)), rows = [];
  for (const [w, pages] of counts[n].all) {
    const times = [...pages.values()].reduce((a, b) => a + b, 0);
    // Misread handwriting is dropped: a word must be English or typed somewhere, and rare ones must repeat.
    if (!english.has(w) && !trusted.has(w) || seen.get(w) < 2 && times < 4 || w.length < 3 && times < 3) continue;
    rows.push([w, (1 + Math.log(times)) * Math.log(1 + files.length / seen.get(w)) * (title.has(w) ? 1.5 : 1), pages]);
  }
  rows.sort((a, b) => b[1] - a[1]);
  const top = rows[0]?.[1] || 1;
  for (const [w, score, pages] of rows.slice(0, Math.min(650, 90 + f.pages.length * 5))) {
    const best = f.pages.length < 4 ? [] : [...pages].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 6).map(p => p[0]);
    (index[w] ||= []).push([n, Math.max(1, Math.round(score / top * 9)), ...best].join('.'));
  }
});
const out = { files: files.map(f => f.id), words: Object.fromEntries(Object.keys(index).sort().map(w => [w, index[w].join(' ')])) };
const to = path.join(__dirname, '../data/topics.json');
fs.writeFileSync(to, JSON.stringify(out));
console.log(files.length, 'files', Object.keys(index).length, 'words', Math.round(fs.statSync(to).size / 1024), 'KB,', Math.round(require('zlib').gzipSync(fs.readFileSync(to)).length / 1024), 'KB zipped');
