/**
 * Brand Set Go: saves website forms to this Google Sheet and emails you.
 * Setup steps are in google-sheet/README.md.
 */

// Where alerts go. Leave empty to use the Google account that owns this script.
var ALERT_EMAIL = '';

var FORMS = {
  brand: { tab: 'Brand enquiries', fields: ['name', 'company', 'email', 'phone', 'service', 'budget', 'message'] },
  creator: { tab: 'Creators', fields: ['name', 'city', 'email', 'phone', 'instagram', 'youtube', 'niche', 'followers', 'message'] },
  career: { tab: 'Job applications', fields: ['name', 'role', 'email', 'phone', 'portfolio', 'message'] }
};
var STATUSES = ['New', 'Contacted', 'Won', 'Closed', 'Spam'];

/** Run this once from the editor. It creates the tabs and asks for permission. */
function setup() {
  Object.keys(FORMS).forEach(function (k) { tabFor_(FORMS[k]); });
  MailApp.sendEmail(alertEmail_(), 'Website forms are connected', 'New form responses will be added to: ' + SpreadsheetApp.getActive().getUrl());
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.website) return reply_({ ok: true }); // hidden field that only spam bots fill in
  var form = Object.prototype.hasOwnProperty.call(FORMS, p._form) ? FORMS[p._form] : null;
  if (!form || !clean_(p.name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean_(p.email))) return reply_({ ok: false });

  var values = form.fields.map(function (f) { return clean_(p[f]); });
  var source = source_(p);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // The leading apostrophe stores text as text, so nobody can plant a formula in your sheet.
    var row = [new Date(), 'New'].concat(values, [source, clean_(p._landing), '']).map(function (v) { return typeof v === 'string' && v && v !== 'New' ? "'" + v : v; });
    var sheet = tabFor_(form);
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: alertEmail_(),
      replyTo: clean_(p.email),
      subject: (form.tab + ': ' + clean_(p.name)).replace(/\s+/g, ' ').slice(0, 150),
      body: form.fields.map(function (f, i) { return label_(f) + ': ' + (values[i] || '-'); }).join('\n') + '\n\nCame from: ' + source + '\n\nOpen the sheet: ' + SpreadsheetApp.getActive().getUrl()
    });
  } catch (err) {
    console.error('Saved, but the alert email failed: ' + err); // for example, the daily email limit
  }
  return reply_({ ok: true });
}

function doGet() { return ContentService.createTextOutput('The Brand Set Go form receiver is working.'); }

function tabFor_(form) {
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getSheetByName(form.tab);
  if (sheet) return sheet;
  sheet = ss.insertSheet(form.tab);
  var head = ['Received', 'Status'].concat(form.fields.map(label_), ['Came from', 'First page', 'Notes']);
  sheet.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#ff4a1c');
  sheet.setFrozenRows(1);
  sheet.getRange('A2:A').setNumberFormat('d mmm yyyy, h:mm am/pm');
  sheet.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  return sheet;
}
function source_(p) {
  var utm = clean_(p._channel).split('|')[0];
  if (utm) return utm;
  var m = /^https?:\/\/(?:www\.)?([^\/?#]+)/.exec(clean_(p._ref));
  return m ? m[1] : 'Direct';
}
function clean_(v) { return String(v == null ? '' : v).trim().slice(0, 4000); }
function label_(f) { return f.charAt(0).toUpperCase() + f.slice(1); }
function alertEmail_() { return ALERT_EMAIL || Session.getEffectiveUser().getEmail(); }
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
