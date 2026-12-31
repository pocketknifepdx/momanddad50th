/**
 * Kathi & Jeff 50th Anniversary Prom — RSVP + Photo Wall backend
 * ---------------------------------------------------------------
 * Lives inside the "Kathi & Jeff 50th Prom — RSVPs" Google Sheet
 * (Extensions → Apps Script). See README.md for the 5-minute setup.
 *
 *  - RSVPs land in the "RSVPs" tab.
 *  - Photos are saved to a Drive folder and logged in the "Photos" tab.
 *    To hide a photo from the website, set its "Show" cell to FALSE.
 */

var PHOTO_FOLDER_NAME = 'Kathi & Jeff 50th — Guest Photos';
var RSVP_HEADERS  = ['Timestamp','Name','Email','Phone','Attending','Total Attending','Guest Names','Song Request','Dietary Notes','Message for Kathi & Jeff'];
var PHOTO_HEADERS = ['Timestamp','From','When','Caption','File ID','File Link','Show'];

/** Run this once from the editor (select "setup" → Run) to create tabs + photo folder. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  prepSheet_(ss, 'RSVPs', RSVP_HEADERS);
  prepSheet_(ss, 'Photos', PHOTO_HEADERS);
  folder_();
  Logger.log('Setup complete. Now Deploy → New deployment → Web app.');
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'photos') return json_({ ok: true, photos: listPhotos_() });
  return json_({ ok: true, hello: 'Kathi & Jeff 50th' });
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.website) return json_({ ok: true }); // honeypot: bots fill hidden fields
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (p.action === 'rsvp')  return json_(saveRsvp_(p));
    if (p.action === 'photo') return json_(savePhoto_(p));
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function saveRsvp_(p) {
  if (!p.name || !(p.email || p.phone) || !p.attending) return { ok: false, error: 'Missing required fields' };
  var sh = prepSheet_(SpreadsheetApp.getActiveSpreadsheet(), 'RSVPs', RSVP_HEADERS);
  var yes = p.attending === 'Yes';
  sh.appendRow([
    new Date(), clean_(p.name), clean_(p.email), clean_(p.phone), p.attending === 'Yes' ? 'Yes' : 'No',
    yes ? Number(p.partySize || 1) : 0, clean_(p.guestNames), clean_(p.song), clean_(p.dietary), clean_(p.message)
  ]);
  return { ok: true };
}

function savePhoto_(p) {
  if (!p.data) return { ok: false, error: 'No photo received' };
  var bytes = Utilities.base64Decode(p.data);
  if (bytes.length > 15 * 1024 * 1024) return { ok: false, error: 'Photo too large' };
  var name = Utilities.formatDate(new Date(), 'GMT', 'yyyyMMdd-HHmmss') + ' ' + clean_(p.by || 'guest') + ' - ' + clean_(p.filename || 'photo.jpg');
  var file = folder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  file.setDescription(clean_(p.caption));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var sh = prepSheet_(SpreadsheetApp.getActiveSpreadsheet(), 'Photos', PHOTO_HEADERS);
  sh.appendRow([new Date(), clean_(p.by), clean_(p.when), clean_(p.caption), file.getId(), file.getUrl(), true]);
  return { ok: true, id: file.getId() };
}

function listPhotos_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Photos');
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, PHOTO_HEADERS.length).getValues()
    .filter(function (r) { return r[4] && r[6] !== false && String(r[6]).toUpperCase() !== 'FALSE'; })
    .map(function (r) { return { ts: r[0], by: r[1], when: r[2], caption: r[3], id: r[4] }; })
    .reverse(); // newest first
}

// ---------- helpers ----------
function prepSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    // reuse an untouched first tab (e.g. the one the sheet was created with)
    var first = ss.getSheets()[0];
    sh = (name === 'RSVPs' && first.getLastRow() <= 1) ? first.setName(name) : ss.insertSheet(name);
  }
  if (sh.getRange(1, 1).getValue() !== headers[0]) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#3B2416').setFontColor('#F6EAD3');
  sh.setFrozenRows(1);
  return sh;
}

function folder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(PHOTO_FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', f.getId());
  return f;
}

function clean_(v) {
  v = String(v == null ? '' : v).trim().slice(0, 1000);
  return /^[=+\-@]/.test(v) ? "'" + v : v; // stop spreadsheet formula injection
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
