// Leesfuncties voor de Sheet-gegevens; los bestand zodat test.js ze kan laden

// CSV met aanhalingstekens, komma's en regeleinden in cellen; eerste rij is de kopregel
function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// "23-12-2026 9:00:00" -> { date: "2026-12-23", time: "09:00" }; null als de datum niet te lezen is
// Verwacht dag-maand-jaar (Sheet op Nederlandse taalinstelling); bij een andere volgorde verdwijnen alle rijen
function parseDutchDateTime(text) {
  const match = (text || '').match(/(\d+)-(\d+)-(\d+)\s*(\d+:\d+)?/);
  if (!match) return null;
  const [, day, month, year, time] = match;
  return { date: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, time: time ? time.padStart(5, '0') : '' };
}

// "" of 0 -> geen label (geen prijs betekent gratis), 2,5 -> "€ 2,50"
function priceLabel(text = '') {
  if (!text.trim()) return '';
  const amount = Number(text.replace(',', '.'));
  if (Number.isNaN(amount)) return /^gratis$/i.test(text.trim()) ? '' : text;
  return amount === 0 ? '' : '€ ' + amount.toLocaleString('nl-NL', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
}

// Drive-link -> afbeelding die de browser kan tonen (uploadmap moet gedeeld zijn via link)
function photoUrl(link, width) {
  const id = (link.match(/[?&]id=([^&]+)/) || link.match(/\/d\/([^/?#]+)/) || [])[1];
  return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${width}` : '';
}

// 'Voor wie': het formulier heeft selectievakjes (antwoord: 'Vrienden, Aanhang'), de vraag zegt 'Huisgenoten + ...'.
// Dus altijd huisgenoten erbij, tenzij de tekst ze zelf al noemt (oude antwoorden); elke keuze op een eigen regel.
function audienceLabel(text) {
  const items = text.split(',').map(item => item.trim()).filter(Boolean);
  if (!items.length) return '';
  if (!items.some(item => /huisgenoten/i.test(item))) items.unshift('Huisgenoten');
  return items.join('\n');
}

// Kolommen worden gezocht op de koptekst (de vragen uit het formulier), dus de volgorde in de Sheet maakt niet uit.
// Zijn titel of datum niet te vinden, dan geldt de oude vaste volgorde: titel, wanneer, ruimte, omschrijving, foto, prijs, voor wie, dranken
function parseEvents(csvText) {
  const [header = [], ...rows] = parseCsv(csvText);
  const find = word => header.findIndex(name => name.toLowerCase().includes(word));
  let column = { title: find('wat is het'), when: find('wanneer'), place: find('ruimte'), description: find('omschrijving'), photo: find('foto'), price: find('prijs'), audience: find('voor wie'), drinks: find('dranken') };
  if (column.title < 0 || column.when < 0) column = { title: 0, when: 1, place: 2, description: 3, photo: 4, price: 5, audience: 6, drinks: 7 };
  const cell = (row, name) => (column[name] >= 0 && row[column[name]]) || '';
  return rows.flatMap(row => {
    const title = cell(row, 'title'), moment = parseDutchDateTime(cell(row, 'when'));
    return title && moment ? [{ title, ...moment, place: cell(row, 'place'), description: cell(row, 'description'), photo: cell(row, 'photo'),
      price: priceLabel(cell(row, 'price')), audience: audienceLabel(cell(row, 'audience')), drinks: cell(row, 'drinks').trim() }] : [];
  });
}

// Tabblad "Huisinfo": kolom 1 = naam van het tabblad, kolom 2 = tekst (kopregel eerst); rijen zonder naam of tekst vallen af
function parseInfo(csvText) {
  return parseCsv(csvText).slice(1).flatMap(([title = '', text = '']) => title.trim() && text.trim() ? [{ title: title.trim(), text: text.trim() }] : []);
}

if (typeof module !== 'undefined') module.exports = { parseCsv, parseDutchDateTime, priceLabel, photoUrl, parseEvents, parseInfo, audienceLabel };
