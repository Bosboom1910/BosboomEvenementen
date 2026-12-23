// Google Apps Script voor het formulier.
// Los project (script.google.com): vul hieronder het ID van het formulier in en voer één keer installeerTrigger uit.
// In het formulier zelf (Apps Script): FORM_ID mag leeg blijven; maak de trigger "Uit formulier / Bij het verzenden" voor onFormSubmit.
const FORM_ID = ''; // het stuk tussen /forms/d/ en /edit in de adresbalk van het formulier

function installeerTrigger() {
  const form = FORM_ID ? FormApp.openById(FORM_ID) : FormApp.getActiveForm(); // in het formulier zelf is het ID niet nodig
  ScriptApp.getProjectTriggers().filter(trigger => trigger.getHandlerFunction() === 'onFormSubmit').forEach(trigger => ScriptApp.deleteTrigger(trigger)); // nooit twee triggers
  ScriptApp.newTrigger('onFormSubmit').forForm(form).onFormSubmit().create();
}

// Geeft elke geüploade foto de naam "<datum van het evenement> <naam van het evenement>", bijvoorbeeld "2026-12-23 Kerstdinner.jpg".
function onFormSubmit(e) {
  const response = e.response;
  let title = '', when = '', fileIds = [];
  response.getItemResponses().forEach(item => {
    const question = item.getItem().getTitle();
    if (/wat is het/i.test(question)) title = item.getResponse();
    if (/wanneer/i.test(question)) when = String(item.getResponse());
    if (/foto/i.test(question)) fileIds = item.getResponse(); // lijst met bestands-id's
  });
  const date = eventDate(when) || Utilities.formatDate(response.getTimestamp(), 'Europe/Amsterdam', 'yyyy-MM-dd'); // geen leesbare datum: dan de datum van plaatsing
  fileIds.forEach((id, index) => {
    const file = DriveApp.getFileById(id);
    const extension = file.getName().includes('.') ? '.' + file.getName().split('.').pop() : '';
    file.setName(date + ' ' + title + (fileIds.length > 1 ? ' ' + (index + 1) : '') + extension);
  });
}

// Haalt jjjj-mm-dd uit "2026-12-23 15:00" of "23-12-2026 15:00"
function eventDate(text) {
  let match = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) return match[1] + '-' + match[2].padStart(2, '0') + '-' + match[3].padStart(2, '0');
  match = text.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  return match ? match[3] + '-' + match[2].padStart(2, '0') + '-' + match[1].padStart(2, '0') : '';
}
