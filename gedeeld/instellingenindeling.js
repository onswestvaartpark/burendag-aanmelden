// De indeling van het scherm Instellingen naar taak (fase 4c): zes groepen, in de volgorde van het jaar, met onderdelen die de commissie in de volgorde van het
// aanmeldformulier ziet. Puur; draait in de browser, in Apps Script en in Node. Alleen function/var op het hoogste niveau. Namen beginnen met instv / INSTV_.
// Dit is alleen de indeling op het scherm. Wat er wordt opgeslagen blijft per sectie zoals in instellingenvelden.js (INSTV_SECTIES): een onderdeel
// zegt in welke sectie het hoort (sectie), zodat opslaan, vergrendelen, controleren en de vingerafdruk niet veranderen.
// Vereist: instellingenvelden.js (INSTV_MAILNAMEN).
//
// Een onderdeel: { id, sectie, titel, zie ("Zie je terug: ..."), woorden (zoekwoorden, ook los van de titel), veld (waar een melding of de checklist naartoe springt: 'sectie:pad') }.

var INSTV_GROEPEN = [
  { naam: 'feest', titel: 'Het feest', uitleg: 'Naam, datum, plek en tijdlijn', delen: [
    { id: 'editie', sectie: 'editie', titel: 'Naam, datum en plek', veld: 'editie:naam',
      zie: 'de kop van de aanmeldpagina en elke mail',
      woorden: 'naam kop datum locatie plek adres contact mailadres e-mail commissie soort type feest burendag' },
    { id: 'tijdlijn', sectie: 'editie', titel: 'Tijdlijn', veld: 'editie:open',
      zie: 'wanneer aanmelden open en dicht gaat en tot wanneer er nog betaald kan worden',
      woorden: 'tijdlijn datums open sluit dicht opgave cateraar uiterste betaling deadline' }
  ] },
  { naam: 'formulier', titel: 'Aanmeldformulier', uitleg: 'Straten, bedragen, eten, hulp en spullen', delen: [
    { id: 'straten', sectie: 'straten', titel: 'Straten', veld: 'straten:straten',
      zie: 'de keuzelijst "Straat" op het formulier',
      woorden: 'straten straat wijk afkorting adrescode kleur' },
    { id: 'groepen', sectie: 'bedragen', titel: 'Leeftijdsgroepen en bedragen', veld: 'bedragen:groepen',
      zie: 'bij elke persoon en in het totaalbedrag',
      woorden: 'leeftijd leeftijdsgroep groepen prijs prijzen bedrag bedragen kind volwassene kosten geboortemaand cateraar maaltijd eet mee' },
    { id: 'zonderEten', sectie: 'bedragen', titel: 'Bijdrage voor wie niet mee-eet', veld: 'bedragen:zonderEtenKeuze',
      zie: 'de keuze "Eet niet mee" op het formulier',
      woorden: 'bijdrage zonder eten niet mee-eet niet mee eten gratis korting prijs bedrag' },
    { id: 'eten', sectie: 'dieet', titel: 'Eten', veld: 'dieet:keuzes',
      zie: 'per persoon op het formulier en in de opgave aan de cateraar',
      woorden: 'eten dieet dieetwens dieetkeuzes vegetarisch veganistisch halal koosjer allergie allergieen allergenen cateraar lijst' },
    { id: 'hulp', sectie: 'hulp', titel: 'Hulpblokken', veld: 'hulp:blokken',
      zie: 'de stap "Meehelpen" op het formulier',
      woorden: 'hulp hulpblokken helpen meehelpen opbouw afbouw taart vrijwilligers' },
    { id: 'spullen', sectie: 'hulp', titel: 'Spullen om te lenen', veld: 'hulp:spullen',
      zie: 'de stap "Meehelpen" op het formulier',
      woorden: 'spullen lenen uitlenen statafel tent bank verlengsnoer materiaal' }
  ] },
  { naam: 'betalen', titel: 'Betalen', uitleg: 'Betaallinks en herinneringen', delen: [
    { id: 'betaallinks', sectie: 'betaallinks', titel: 'Betaallinks', veld: 'betaallinks:links',
      zie: 'de betaalregel in de bevestigingsmail en op de klaarpagina',
      woorden: 'betaallinks betaallink link betalen tikkie bedrag url geldig' },
    { id: 'zoektekst', sectie: 'bedragen', titel: 'Betalingen herkennen', veld: 'bedragen:zoektekst',
      zie: 'welke bankregels bij de burendag horen (scherm Betalingen)',
      woorden: 'zoektekst bank omschrijving betalingen herkennen afschrift' },
    { id: 'herinneringen', sectie: 'bedragen', titel: 'Herinneringen', veld: 'bedragen:herinnerNaDagen',
      zie: 'wanneer en hoe vaak de herinneringsmail gaat',
      woorden: 'herinnering herinneringen herinneren dagen maximum mail betaald' },
    { id: 'kas', sectie: 'bedragen', titel: 'Beginsaldo kas', veld: 'bedragen:beginsaldo',
      zie: 'het saldo van de kas in het scherm Kas',
      woorden: 'kas beginsaldo saldo contant geld' }
  ] },
  { naam: 'mails', titel: 'Mails', uitleg: 'Wat buren van ons krijgen', delen: [
    { id: 'mail', sectie: 'mail', titel: 'Mailteksten', veld: 'mail:teksten',
      zie: 'de mails die buren krijgen, met voorbeeldgegevens eronder',
      woorden: 'mail mails mailteksten tekst onderwerp plaatshouder' }
  ] },
  { naam: 'afsluiten', titel: 'Jaar afsluiten', uitleg: 'Op slot en nieuwe editie', delen: [
    { id: 'slot', sectie: 'slot', titel: 'Editie op slot', veld: 'slot:opSlot',
      zie: 'of kas, bonnen, begroting en deze instellingen nog gewijzigd kunnen worden',
      woorden: 'slot op slot afsluiten kascontrole vergrendelen editie' },
    { id: 'nieuweEditie', sectie: null, titel: 'Nieuwe editie', veld: null,
      zie: 'komt binnenkort',
      woorden: 'nieuwe editie volgend jaar klaarzetten kopieren' }
  ] },
  { naam: 'technisch', titel: 'Technisch', uitleg: 'Alleen voor de beheerder', delen: [
    { id: 'technisch', sectie: 'technisch', titel: 'Testmodus en mappen', veld: 'technisch:testModus',
      zie: 'of mails naar buren gaan of naar de commissie, en waar bonnen en verslagen komen',
      woorden: 'technisch testmodus test mappen drive bonnen verslagen beheerder' }
  ] }
];

// Zonder accenten, kleine letters. 'allergieën' en 'allergieen' zoeken hetzelfde.
function instvPlat_(tekst) {
  var t = String(tekst === undefined || tekst === null ? '' : tekst).toLowerCase();
  return (t.normalize ? t.normalize('NFD').replace(/[̀-ͯ]/g, '') : t);
}

function instvDeel(id) {
  for (var g = 0; g < INSTV_GROEPEN.length; g++) {
    for (var d = 0; d < INSTV_GROEPEN[g].delen.length; d++) if (INSTV_GROEPEN[g].delen[d].id === id) return INSTV_GROEPEN[g].delen[d];
  }
  return null;
}

// De groep waar een onderdeel in staat (naam), of null.
function instvGroepVan(deelId) {
  for (var g = 0; g < INSTV_GROEPEN.length; g++) {
    for (var d = 0; d < INSTV_GROEPEN[g].delen.length; d++) if (INSTV_GROEPEN[g].delen[d].id === deelId) return INSTV_GROEPEN[g].naam;
  }
  return null;
}

// Het onderdeel waar een veld ('sectie:pad', zoals bij een melding) hoort, of null. Het langste passende begin wint niet: de eerste die het veld noemt.
function instvDeelVanVeld(veld) {
  for (var g = 0; g < INSTV_GROEPEN.length; g++) {
    for (var d = 0; d < INSTV_GROEPEN[g].delen.length; d++) if (INSTV_GROEPEN[g].delen[d].veld === veld) return INSTV_GROEPEN[g].delen[d];
  }
  return null;
}

// Alles wat het zoekveld kan vinden: de onderdelen en elke mail apart (zodat "herinnering" ook de herinneringsmail vindt).
function instvZoekLijst_() {
  var lijst = [];
  INSTV_GROEPEN.forEach(function (g) {
    g.delen.forEach(function (d) {
      lijst.push({ groep: g.naam, groepTitel: g.titel, deel: d.id, mail: null, titel: d.titel, zie: d.zie, veld: d.veld, tekst: instvPlat_([d.titel, g.titel, d.woorden].join(' ')) });
      if (d.id === 'mail') {
        Object.keys(INSTV_MAILNAMEN).forEach(function (sleutel) {
          var m = INSTV_MAILNAMEN[sleutel];
          lijst.push({ groep: g.naam, groepTitel: g.titel, deel: d.id, mail: sleutel, titel: m[0] + ' (mail)', zie: m[1], veld: 'mail:teksten',
            tekst: instvPlat_([m[0], m[1], sleutel.replace(/_/g, ' '), 'mail', g.titel].join(' ')) });
        });
      }
    });
  });
  return lijst;
}

// Zoekt in de onderdelen. Elk woord van de zoekterm moet ergens in een onderdeel voorkomen (zonder letter- of accentverschil); een woord van een of twee
// letters telt alleen als begin van een woord. Geeft [{ groep, groepTitel, deel, mail (sleutel of null), titel, zie, veld }] in de volgorde van het scherm. Lege zoekterm: [].
function instvZoek(zoekterm) {
  var woorden = instvPlat_(zoekterm).split(/\s+/).filter(function (w) { return w !== ''; });
  if (woorden.length === 0) return [];
  return instvZoekLijst_().filter(function (item) {
    var delen = item.tekst.split(/[^a-z0-9]+/).filter(function (w) { return w !== ''; });
    return woorden.every(function (w) {
      return delen.some(function (x) { return w.length <= 2 ? x.indexOf(w) === 0 : x.indexOf(w) !== -1; });
    });
  }).map(function (item) {
    return { groep: item.groep, groepTitel: item.groepTitel, deel: item.deel, mail: item.mail, titel: item.titel, zie: item.zie, veld: item.veld };
  });
}

// De opslagsecties (INSTV_SECTIES) waar een groep op het scherm uit bestaat, zonder dubbelen, in de volgorde van het scherm.
function instvSectiesVanGroep(groepNaam) {
  var uit = [];
  INSTV_GROEPEN.forEach(function (g) {
    if (g.naam !== groepNaam) return;
    g.delen.forEach(function (d) { if (d.sectie !== null && uit.indexOf(d.sectie) < 0) uit.push(d.sectie); });
  });
  return uit;
}

// De eerste groep die een opslagsectie laat zien (voor een melding bij een sectie die niet is opgeslagen), of null.
function instvGroepVanSectie(sectie) {
  for (var g = 0; g < INSTV_GROEPEN.length; g++) {
    for (var d = 0; d < INSTV_GROEPEN[g].delen.length; d++) if (INSTV_GROEPEN[g].delen[d].sectie === sectie) return INSTV_GROEPEN[g].naam;
  }
  return null;
}

// Welke velden van een opslagsectie bij een onderdeel horen, voor onderdelen die een sectie delen. Een onderdeel dat hier niet staat, bezit de hele sectie.
var INSTV_DEEL_VELDEN = {
  editie: ['naam', 'kop', 'datum', 'locatie', 'contactEmail', 'type'],
  tijdlijn: ['open', 'sluit', 'opgaveCateraar', 'uiterste'],
  groepen: ['groepen'],
  zonderEten: ['zonderEtenKeuze', 'zonderEtenBedrag', 'zonderEtenVastgesteld'],
  zoektekst: ['zoektekst'],
  herinneringen: ['herinnerNaDagen', 'maxHerinneringen'],
  kas: ['beginsaldo'],
  hulp: ['blokken'],
  spullen: ['spullen']
};

// Welke onderdelen (id's) een wijziging bevatten: basis en concept zijn { sectie: inhoud } (de opgeslagen stand en de stand op het scherm).
// Een onderdeel telt alleen mee voor de velden die het zelf toont: een wijziging van het beginsaldo is dus geen wijziging van Leeftijdsgroepen en bedragen.
function instvDelenVuil(basis, concept) {
  var uit = [];
  INSTV_GROEPEN.forEach(function (g) {
    g.delen.forEach(function (d) {
      if (d.sectie === null || !basis || !concept || basis[d.sectie] === undefined || concept[d.sectie] === undefined) return;
      var velden = Object.prototype.hasOwnProperty.call(INSTV_DEEL_VELDEN, d.id) ? INSTV_DEEL_VELDEN[d.id] : null;
      var verschilt = velden === null
        ? JSON.stringify(basis[d.sectie]) !== JSON.stringify(concept[d.sectie])
        : velden.some(function (v) { return JSON.stringify(basis[d.sectie][v]) !== JSON.stringify(concept[d.sectie][v]); });
      if (verschilt) uit.push(d.id);
    });
  });
  return uit;
}

// Welke groepen een wijziging bevatten (via de onderdelen hierboven), in de volgorde van het scherm.
function instvGroepenVuil(basis, concept) {
  var delen = instvDelenVuil(basis, concept);
  return INSTV_GROEPEN.filter(function (g) { return g.delen.some(function (d) { return delen.indexOf(d.id) >= 0; }); }).map(function (g) { return g.naam; });
}

// De naam van een opslagsectie voor in een melding: de titels van de groepen die haar laten zien ("Aanmeldformulier en Betalen").
function instvSectieTitel(sectie) {
  var titels = [];
  INSTV_GROEPEN.forEach(function (g) {
    if (g.delen.some(function (d) { return d.sectie === sectie; }) && titels.indexOf(g.titel) < 0) titels.push(g.titel);
  });
  return titels.length > 0 ? titels.join(' en ') : String(sectie);
}
