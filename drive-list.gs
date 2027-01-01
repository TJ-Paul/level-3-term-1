// Runs in the class representative's Google account (script.google.com), not on the website.
// It lists the files in the public 2027 folder so the site can show them. It only reads, and only that folder.
const FOLDER = '1w18CZewtZpFQm5LmyzzK52MC6jbNj-gw';
const KEEP = 300; // Seconds before the folder is read again.

function doGet() {
  const cache = CacheService.getScriptCache();
  let text = cache.get('list');
  if (!text) {
    const files = [];
    collect(DriveApp.getFolderById(FOLDER), [], files);
    text = JSON.stringify({ files });
    try { cache.put('list', text, KEEP); } catch (e) {} // A very long list is simply read again next time.
  }
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

// Shortcuts are skipped, so the seniors' folder and anything outside this folder stay out of the list.
function collect(folder, path, files) {
  const inside = folder.getFiles();
  while (inside.hasNext()) {
    const f = inside.next(), mime = f.getMimeType();
    if (f.isTrashed() || mime === 'application/vnd.google-apps.shortcut') continue;
    files.push({ id: f.getId(), name: f.getName(), path, mime, added: Utilities.formatDate(f.getDateCreated(), 'Asia/Dhaka', 'yyyy-MM-dd') });
  }
  const folders = folder.getFolders();
  while (folders.hasNext()) {
    const next = folders.next();
    if (!next.isTrashed()) collect(next, path.concat(next.getName()), files);
  }
}
