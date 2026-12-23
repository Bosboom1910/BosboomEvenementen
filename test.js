// Draaien: node test.js
const assert = require('assert');
const { parseCsv, parseDutchDateTime, priceLabel, photoUrl, parseEvents, parseInfo } = require('./parse.js');

assert.deepStrictEqual(parseDutchDateTime('23-12-2026 9:00:00'), { date: '2026-12-23', time: '09:00' });
assert.deepStrictEqual(parseDutchDateTime('3-1-2027'), { date: '2027-01-03', time: '' });
assert.strictEqual(parseDutchDateTime('onzin'), null);
// 9 uur sorteert voor 10 uur (was: erna)
const a = parseDutchDateTime('23-12-2026 9:00'), b = parseDutchDateTime('23-12-2026 10:00');
assert((a.date + a.time).localeCompare(b.date + b.time) < 0);

assert.strictEqual(priceLabel(''), '');
assert.strictEqual(priceLabel('0'), '');
assert.strictEqual(priceLabel('Gratis'), '');
assert.strictEqual(priceLabel('2,5'), '€ 2,50');
assert.strictEqual(priceLabel('5'), '€ 5');

assert.ok(photoUrl('https://drive.google.com/open?id=ABC123', 400).includes('id=ABC123&sz=w400'));
assert.ok(photoUrl('https://drive.google.com/file/d/XYZ/view?usp=sharing', 400).includes('id=XYZ&'));
assert.strictEqual(photoUrl('geen link', 400), '');

const csv = 'Titel,Wanneer,Plek,Omschrijving,Foto,Prijs\r\n"Quiz, met ""komma""",23-12-2026 20:00:00,Zaal,"regel 1\nregel 2",,2.5\r\n,24-12-2026,,,,\r\nZonder datum,,,,,\r\n';
assert.deepStrictEqual(parseCsv(csv).length, 4); // kopregel meegeteld
const events = parseEvents(csv);
assert.strictEqual(events.length, 1); // rij zonder titel en rij zonder datum vallen af
assert.strictEqual(events[0].title, 'Quiz, met "komma"');
assert.strictEqual(events[0].description, 'regel 1\nregel 2');
assert.strictEqual(events[0].price, '€ 2,50');
const extra = parseEvents('k,l\nQuiz,23-12-2026 20:00,Zaal,omschr,,,Huisgenoten & Vrienden,"Bier, Wijn"\n');
assert.strictEqual(extra[0].audience, 'Huisgenoten & Vrienden');
assert.strictEqual(extra[0].drinks, 'Bier, Wijn');
assert.strictEqual(events[0].drinks, ''); // oude rijen zonder de extra kolommen blijven werken
// Kolommen in de volgorde van het formulierblad (A tijdstempel, B pincode leeg, ...): gevonden op koptekst
const mirrored = parseEvents('Tijdstempel,Pincode,Voor wie is het?,Wat is het?,In welke ruimte is het evenement?,Wanneer is het evenement?,Dranken voor het evenement,Omschrijving van evenement,Foto van het evenement,Prijs\nx,,Huisgenoten,Quiz,Boven,23-12-2026 9:00:00,Thee,Leuk,,3\n');
assert.deepStrictEqual([mirrored[0].title, mirrored[0].place, mirrored[0].time, mirrored[0].audience, mirrored[0].drinks, mirrored[0].price], ['Quiz', 'Boven', '09:00', 'Huisgenoten', 'Thee', '€ 3']);
const { audienceLabel } = require('./parse.js');
assert.strictEqual(audienceLabel('Vrienden, Aanhang'), 'Huisgenoten\nVrienden\nAanhang');
assert.strictEqual(audienceLabel('Oud-Bosbomers'), 'Huisgenoten\nOud-Bosbomers');
assert.strictEqual(audienceLabel('Vrienden, Aanhang, Oud-Bosbomers'), 'Huisgenoten\nVrienden\nAanhang\nOud-Bosbomers');
assert.strictEqual(audienceLabel(''), '');
assert.strictEqual(audienceLabel('Huisgenoten & Vrienden'), 'Huisgenoten & Vrienden');
assert.deepStrictEqual(parseEvents('<html>foutpagina</html>'), []);
const info = parseInfo('Tabblad,Tekst\nHet huis,"Regel 1\n\nRegel 2"\nLeeg,\n,Zonder naam\nHuisregels,Geen lawaai\n');
assert.deepStrictEqual(info, [{ title: 'Het huis', text: 'Regel 1\n\nRegel 2' }, { title: 'Huisregels', text: 'Geen lawaai' }]);
assert.deepStrictEqual(parseInfo('<html>fout</html>'), []);
console.log('alle tests ok');
