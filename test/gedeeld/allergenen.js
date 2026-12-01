// De 14 allergenen van de EU (voedselinformatie, bijlage II) met vaste codes, plus een vrije tekst "anders" van hooguit 60 tekens.
// Puur; draait in Apps Script, op de aanmeldpagina, op de beheerpagina en in Node. Alleen function/var op het hoogste niveau.
//
// Een keuze ("waarde") is { codes: [codes in de volgorde van kiezen], anders: tekst of '' }. De codes staan in de Sheet (kolom allergenen, door komma's
// gescheiden) en blijven altijd gelijk, ook als het label ooit verandert. De lijst staat vast en is niet te bewerken in Instellingen.
// De opbouw van het keuzeveld in de browser staat in allergenenkiezer.js (site en beheer); de regels (zoeken, toevoegen, verwijderen) staan hier.

var ALLERGEEN_ANDERS_MAX = 60;

var ALLERGENEN = [
  { code: 'gluten', label: 'Gluten' },
  { code: 'schaaldieren', label: 'Schaaldieren' },
  { code: 'ei', label: 'Ei' },
  { code: 'vis', label: 'Vis' },
  { code: 'pinda', label: 'Pinda' },
  { code: 'soja', label: 'Soja' },
  { code: 'melk', label: 'Melk' },
  { code: 'noten', label: 'Noten' },
  { code: 'selderij', label: 'Selderij' },
  { code: 'mosterd', label: 'Mosterd' },
  { code: 'sesam', label: 'Sesam' },
  { code: 'sulfiet', label: 'Sulfiet' },
  { code: 'lupine', label: 'Lupine' },
  { code: 'weekdieren', label: 'Weekdieren' }
];

function allergeenCodes() {
  return ALLERGENEN.map(function (a) { return a.code; });
}

// Het label bij een code, of '' bij een onbekende code.
function allergeenLabel(code) {
  for (var i = 0; i < ALLERGENEN.length; i++) if (ALLERGENEN[i].code === code) return ALLERGENEN[i].label;
  return '';
}

// Kleine letters zonder accenten, zodat "Ei" ook "éi" en "SOJA" vindt.
function allergeenPlat_(tekst) {
  var t = String(tekst === undefined || tekst === null ? '' : tekst).toLowerCase();
  return t.normalize ? t.normalize('NFD').replace(/[̀-ͯ]/g, '') : t;
}

// Een vrije tekst "anders" in nette vorm: geen stuurtekens of < >, losse spaties samengevoegd, getrimd en hooguit 60 tekens.
function allergeenAndersSchoon(tekst) {
  var t = String(tekst === undefined || tekst === null ? '' : tekst).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > ALLERGEEN_ANDERS_MAX ? t.slice(0, ALLERGEEN_ANDERS_MAX).trim() : t;
}

// Een lege keuze, of een kopie van deze waarde in vaste vorm.
function allergeenWaarde(waarde) {
  var w = waarde && typeof waarde === 'object' ? waarde : {};
  var codes = [];
  (Array.isArray(w.codes) ? w.codes : []).forEach(function (c) { if (allergeenLabel(c) !== '' && codes.indexOf(c) === -1) codes.push(c); });
  return { codes: codes, anders: allergeenAndersSchoon(w.anders) };
}

// Schone codes en anders uit opgeslagen of ingestuurde waarden, voor de validatie en het opslaan. codes mag een lijst of een tekst met komma's zijn.
// Geeft { codes (in de volgorde van de lijst van 14, zonder dubbelen), anders, onbekend: [codes die niet bestaan], teLang: true als anders te lang was }.
function allergenenSchoon(codes, anders) {
  var lijst = Array.isArray(codes) ? codes : String(codes === undefined || codes === null ? '' : codes).split(',');
  var gekozen = {}; var onbekend = [];
  lijst.forEach(function (c) {
    var code = String(c === undefined || c === null ? '' : c).trim();
    if (code === '') return;
    if (allergeenLabel(code) === '') { if (onbekend.indexOf(code) === -1) onbekend.push(code); return; }
    gekozen[code] = true;
  });
  var ruw = String(anders === undefined || anders === null ? '' : anders).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    codes: allergeenCodes().filter(function (c) { return gekozen[c] === true; }),
    anders: allergeenAndersSchoon(ruw), onbekend: onbekend, teLang: ruw.length > ALLERGEEN_ANDERS_MAX
  };
}

// Zoeken in de 14: de invoer mag overal in het label voorkomen, zonder letter- of accentverschil. Al gekozen allergenen staan er niet meer bij.
// Labels die met de invoer beginnen komen eerst, dan de rest in de volgorde van de lijst. Zonder invoer: alle nog niet gekozen.
// Geeft [{ code, label, voor, treffer, na }] (voor + treffer + na is het label; treffer is leeg zonder invoer).
function allergeenZoek(invoer, gekozen) {
  var zoek = allergeenPlat_(invoer).trim();
  var al = Array.isArray(gekozen) ? gekozen : [];
  var begin = []; var overig = [];
  ALLERGENEN.forEach(function (a) {
    if (al.indexOf(a.code) !== -1) return;
    var plat = allergeenPlat_(a.label);
    var plek = zoek === '' ? 0 : plat.indexOf(zoek);
    if (plek === -1) return;
    var rij = { code: a.code, label: a.label, voor: a.label.slice(0, plek), treffer: a.label.slice(plek, plek + zoek.length), na: a.label.slice(plek + zoek.length) };
    (plek === 0 ? begin : overig).push(rij);
  });
  return begin.concat(overig);
}

// De opties onder het keuzeveld: de gevonden allergenen en, zodra er tekst is, "Anders: “tekst” toevoegen" (als er nog geen anders-tekst is).
// Geeft [{ soort: 'allergeen', code, label, voor, treffer, na } of { soort: 'anders', tekst, label }].
function allergeenOpties(invoer, waarde) {
  var w = allergeenWaarde(waarde);
  var opties = allergeenZoek(invoer, w.codes).map(function (r) {
    return { soort: 'allergeen', code: r.code, label: r.label, voor: r.voor, treffer: r.treffer, na: r.na };
  });
  var tekst = allergeenAndersSchoon(invoer);
  if (tekst !== '' && w.anders === '') opties.push({ soort: 'anders', tekst: tekst, label: 'Anders: “' + tekst + '” toevoegen' });
  return opties;
}

// Voegt een gekozen optie toe. Geeft een nieuwe waarde; een allergeen dat er al is of een tweede anders-tekst verandert niets.
function allergeenToevoegen(waarde, optie) {
  var w = allergeenWaarde(waarde);
  if (!optie) return w;
  if (optie.soort === 'allergeen' && allergeenLabel(optie.code) !== '' && w.codes.indexOf(optie.code) === -1) w.codes.push(optie.code);
  else if (optie.soort === 'anders' && w.anders === '') w.anders = allergeenAndersSchoon(optie.tekst);
  return w;
}

// Haalt een allergeen (code) of de anders-tekst ('anders') weg.
function allergeenVerwijder(waarde, wat) {
  var w = allergeenWaarde(waarde);
  if (wat === 'anders') w.anders = '';
  else w.codes = w.codes.filter(function (c) { return c !== wat; });
  return w;
}

// De chips in de volgorde waarin ze staan: [{ wat: code of 'anders', label }].
function allergeenChips(waarde) {
  var w = allergeenWaarde(waarde);
  var chips = w.codes.map(function (c) { return { wat: c, label: allergeenLabel(c) }; });
  if (w.anders !== '') chips.push({ wat: 'anders', label: 'Anders: ' + w.anders });
  return chips;
}

// Backspace in een leeg veld haalt de laatste chip weg. Geeft { waarde, verwijderd: wat of null }; bij tekst in het veld verandert er niets (de browser wist een letter).
function allergeenBackspace(waarde, invoer) {
  var w = allergeenWaarde(waarde);
  if (String(invoer === undefined || invoer === null ? '' : invoer) !== '') return { waarde: w, verwijderd: null };
  var chips = allergeenChips(w);
  if (chips.length === 0) return { waarde: w, verwijderd: null };
  var laatste = chips[chips.length - 1].wat;
  return { waarde: allergeenVerwijder(w, laatste), verwijderd: laatste };
}

// Pijltjestoetsen in de lijst: huidige plek (-1 = niets gekozen), aantal opties, stap +1 (omlaag) of -1 (omhoog). Loopt rond. -1 bij een lege lijst.
function allergeenPijl(huidig, aantal, stap) {
  if (!(aantal > 0)) return -1;
  if (huidig < 0 || huidig >= aantal) return stap > 0 ? 0 : aantal - 1;
  return (huidig + stap + aantal) % aantal;
}

// Tekst voor een lijst of kaart: "Pinda, Melk, anders: sesamolie". Leeg als er niets is.
function allergenenTekst(codes, anders) {
  var s = allergenenSchoon(codes, anders);
  var delen = s.codes.map(allergeenLabel);
  if (s.anders !== '') delen.push('anders: ' + s.anders);
  return delen.join(', ');
}

// Tekst in het zoekveld die nog niet als allergie is toegevoegd mag nooit stilletjes verloren gaan: het formulier gaat dan niet weg met deze melding.
var ALLERGEEN_ONGEVOEGD_MELDING = 'Je hebt een allergie getypt maar nog niet toegevoegd. Kies hem uit de lijst of voeg hem toe als \u2018anders\u2019.';

// Is er getypte tekst die nog niet is toegevoegd?
function allergeenOngevoegd(invoer) {
  return allergeenAndersSchoon(invoer) !== '' || String(invoer === undefined || invoer === null ? '' : invoer).trim() !== '';
}

// De zin voor de schermlezer bij het typen: hoeveel opties er zijn.
function allergeenAantalTekst(aantal) {
  return aantal === 0 ? 'Geen opties gevonden' : (aantal === 1 ? '1 optie beschikbaar' : aantal + ' opties beschikbaar');
}
