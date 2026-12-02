// Omzetten tussen formuliervelden en het verzoek aan het script. Alleen function/var op het hoogste niveau:
// dit bestand draait via een <script>-tag in de browser en via test/hulp/laad.js in Node.
// Vereist: gedeeld/adrescode.js (isElders).

// Geboortemaand of -jaar van een kind als geheel getal; leeg of onzin wordt NaN, zodat valideerVerzoek
// een fout geeft in plaats van het kind stilletjes als volwassene te tellen.
function verzoekGetal_(w) {
  var t = (w === undefined || w === null) ? '' : String(w).trim();
  return /^\d{1,4}$/.test(t) ? parseInt(t, 10) : NaN;
}

// De dieetcodes zonder de oude code '-' ("Eet niet mee"): dat is nu de vraag "Eet mee?", geen dieetwens.
function verzoekDieetZonderEetNietMee_(dieet) {
  return (dieet || []).filter(function (c) { return c !== '-'; });
}

// Het formulier kent een dieetwens per persoon. Had een bestaande aanmelding of een uitnodiging er meer dan een, dan zegt dit welke er niet in de keuzelijst
// staan (de eerste blijft gekozen), zodat er niets stilletjes verdwijnt. Geeft '' als er niets extra is.
// De eerste code die in de keuzelijst staat blijft gekozen; de andere (ook een code die niet meer bestaat) staan in de notitie.
// codes = de dieetcodes van de persoon, keuzes = [{ code, naam }] uit de instellingen (de oude code '-' telt niet mee).
function dieetExtraNotitie(codes, keuzes) {
  var lijst = (codes || []).filter(function (c) { return c !== '-'; });
  var staat = function (c) { return (keuzes || []).some(function (k) { return k.code === c; }); };
  var gekozen = lijst.filter(staat)[0];
  var extra = lijst.filter(function (c) { return c !== gekozen; }); // ook een code die niet meer in de keuzelijst staat valt hieronder
  if (extra.length === 0 || (lijst.length < 2 && gekozen !== undefined)) return '';
  var namen = extra.map(function (c) {
    var k = (keuzes || []).filter(function (x) { return x.code === c; })[0];
    return k && k.naam ? k.naam : c;
  });
  return 'Eerder ook opgegeven: ' + namen.join(', ') + '; kies de belangrijkste en zet de rest in de toelichting.';
}

function verzoekTekst_(w) {
  return (w === undefined || w === null) ? '' : String(w);
}

// Het adres voor het verzoek; bij Elders (andere straat) gaat de getypte straat mee als straatElders.
function verzoekAdres_(v) {
  var adres = { straat: verzoekTekst_(v.straat), huisnummer: verzoekTekst_(v.huisnummer), toevoeging: '' };
  if (isElders(adres.straat)) adres.straatElders = verzoekTekst_(v.straatElders);
  return adres;
}

// velden = { straat, straatElders (alleen bij Elders), huisnummer, voornaam, achternaam, email, telefoon, rekeninghouder,
//   personen: [{ voornaam, kind, maand, jaar, dieet, toelichting, allergenen (codes), allergieAnders, eetMee, ehbo }], hulp, spullen,
//   bewaren, activiteiten, website, token, tweedeHuishouden }
function verzoekUitFormulier(velden) {
  var v = velden || {};
  var personen = [];
  var lijst = v.personen || [];
  for (var i = 0; i < lijst.length; i++) {
    var p = lijst[i] || {};
    var persoon = { voornaam: verzoekTekst_(p.voornaam) };
    if (p.kind === true) {
      persoon.geboortemaand = verzoekGetal_(p.maand);
      persoon.geboortejaar = verzoekGetal_(p.jaar);
    }
    persoon.dieet = (p.dieet || []).slice();
    persoon.dieetToelichting = verzoekTekst_(p.toelichting);
    persoon.allergenen = (p.allergenen || []).slice();
    persoon.allergieAnders = verzoekTekst_(p.allergieAnders);
    persoon.eetMee = p.eetMee !== false;
    persoon.ehbo = p.ehbo === true;
    personen.push(persoon);
  }
  var verzoek = {
    actie: v.token ? 'wijzigen' : 'aanmelden',
    adres: verzoekAdres_(v),
    contact: {
      voornaam: verzoekTekst_(v.voornaam), achternaam: verzoekTekst_(v.achternaam),
      email: verzoekTekst_(v.email), telefoon: verzoekTekst_(v.telefoon)
    },
    personen: personen,
    hulp: (v.hulp || []).slice(),
    spullen: (v.spullen || []).slice(),
    rekeninghouder: verzoekTekst_(v.rekeninghouder),
    toestemming: { bewaren: v.bewaren === true, dieet: v.bewaren === true, activiteiten: v.activiteiten === true },
    website: verzoekTekst_(v.website)
  };
  if (v.token) verzoek.token = v.token;
  else verzoek.tweedeHuishouden = v.tweedeHuishouden === true;
  return verzoek;
}

// Het omgekeerde: een aanmelding zoals GET ?actie=huishouden die teruggeeft, als formuliervelden.
// De rekeninghouder komt niet terug van de server en blijft dus leeg; bij wijzigen houdt het script dan de opgeslagen naam.
function veldenUitAanmelding(aanmelding, token) {
  var h = aanmelding.huishouden || {};
  var personen = (aanmelding.personen || []).map(function (p) {
    var kind = p.geboortejaar !== null && p.geboortejaar !== undefined && p.geboortejaar !== '';
    return {
      voornaam: verzoekTekst_(p.voornaam), kind: kind,
      maand: kind ? verzoekTekst_(p.geboortemaand) : '', jaar: kind ? verzoekTekst_(p.geboortejaar) : '',
      dieet: verzoekDieetZonderEetNietMee_(p.dieet), toelichting: verzoekTekst_(p.dieetToelichting),
      allergenen: (p.allergenen || []).slice(), allergieAnders: verzoekTekst_(p.allergieAnders),
      eetMee: p.eetMee !== false, ehbo: p.ehbo === true
    };
  });
  return {
    straat: verzoekTekst_(h.straat), straatElders: verzoekTekst_(h.straatElders), huisnummer: verzoekTekst_(h.huisnummer) + verzoekTekst_(h.toevoeging),
    voornaam: verzoekTekst_(h.voornaam), achternaam: verzoekTekst_(h.achternaam),
    email: verzoekTekst_(h.email), telefoon: verzoekTekst_(h.telefoon), rekeninghouder: '',
    personen: personen,
    hulp: (aanmelding.hulp || []).slice(), spullen: (aanmelding.spullen || []).slice(),
    bewaren: h.toestemmingBewaren === true,
    activiteiten: h.toestemmingActiviteiten === true, website: '', token: token
  };
}

// Fase 2d: het antwoord van uitnodigingLezen ({ adres, contact, bewoners, spullen }) als formuliervelden, met dezelfde vulling als een aanmelding (veldenUitAanmelding).
// Zonder token (het wordt een gewone aanmelding), met de hulpblokken (codes) van het register, en met beide toestemmingen uit: de buur vinkt 'bewaren' zelf opnieuw aan; dat is de vernieuwing van de toestemming.
function veldenUitUitnodiging(antwoord) {
  var a = antwoord.adres || {};
  var c = antwoord.contact || {};
  var aanmelding = {
    huishouden: {
      straat: a.straat, straatElders: a.straatElders, huisnummer: a.huisnummer, toevoeging: a.toevoeging,
      voornaam: c.voornaam, achternaam: c.achternaam, email: c.email, telefoon: c.telefoon,
      toestemmingBewaren: false, toestemmingActiviteiten: false
    },
    personen: (antwoord.bewoners || []).map(function (b) {
      var dieet = (b.dieet || []).slice();
      // het register van voor fase 4c bewaarde "niet mee-eten" als dieetcode '-': dat blijft dan zo meekomen, maar de code zelf is geen dieet meer
      return {
        voornaam: b.voornaam, geboortemaand: b.geboortemaand, geboortejaar: b.geboortejaar,
        dieet: verzoekDieetZonderEetNietMee_(dieet), dieetToelichting: b.dieetToelichting, allergenen: (b.allergenen || []).slice(), allergieAnders: b.allergieAnders, eetMee: dieet.indexOf('-') === -1, ehbo: b.ehbo === true
      };
    }),
    hulp: (antwoord.hulp || []).slice(),
    spullen: (antwoord.spullen || []).map(function (s) { return { wat: s.wat, aantal: s.aantal, opmerking: s.opmerking || '' }; })
  };
  return veldenUitAanmelding(aanmelding, '');
}

// De url zonder de parameter uitnodiging (andere parameters blijven): pad is location.pathname, zoek is location.search, hash is location.hash.
function adresZonderUitnodiging(pad, zoek, hash) {
  var delen = String(zoek || '').replace(/^\?/, '').split('&').filter(function (d) { return d !== '' && d.split('=')[0] !== 'uitnodiging'; });
  return pad + (delen.length > 0 ? '?' + delen.join('&') : '') + (hash || '');
}

// De publieke config (GET ?actie=config) in de vorm die valideerVerzoek en berekenBedrag verwachten.
// De config bevat alleen straatnamen; de afkorting is in de browser niet nodig en krijgt een plaatshouder.
function instellingenUitConfig(config) {
  var e = config.evenement || {};
  return {
    evenement: { naam: e.naam, datum: e.datum, locatie: e.locatie, contactEmail: e.contactEmail },
    bedragen: { zonderEtenCenten: typeof config.zonderEtenCenten === 'number' ? config.zonderEtenCenten : null },
    datums: config.datums || {},
    leeftijdsgroepen: config.leeftijdsgroepen || [],
    dieetkeuzes: config.dieetkeuzes || [],
    straten: (config.straten || []).map(function (naam) { return { naam: naam, afkorting: 'XXX' }; }),
    hulpblokken: config.hulpblokken || [],
    spullen: config.spullen || []
  };
}

// Spullen uit het formulier: rijen uit de Spullenlijst (lijst = [{ wat, aantal }]) tellen mee als er een aantal
// boven 0 staat; rijen "Iets anders" (anders = [{ wat, aantal }]) als er tekst of een aantal staat. Een rij met
// een aantal maar zonder tekst gaat ook mee, zodat valideerVerzoek om de tekst vraagt in plaats van hem stil te negeren.
function spullenUitInvoer(lijst, anders) {
  var uit = [];
  var i, aantal;
  for (i = 0; i < (lijst || []).length; i++) {
    aantal = verzoekTekst_(lijst[i].aantal).trim();
    if (aantal !== '' && aantal !== '0') uit.push({ wat: verzoekTekst_(lijst[i].wat), aantal: aantal, opmerking: '' });
  }
  for (i = 0; i < (anders || []).length; i++) {
    var wat = verzoekTekst_(anders[i].wat).trim();
    aantal = verzoekTekst_(anders[i].aantal).trim();
    if (wat !== '' || (aantal !== '' && aantal !== '0')) uit.push({ wat: wat, aantal: aantal, opmerking: '' });
  }
  return uit;
}

// Het omgekeerde bij wijzigen: opgeslagen spullen met een naam uit de Spullenlijst (namen) gaan naar die rij,
// al het andere (eigen tekst, of een naam die de commissie uit de lijst haalde) naar "Iets anders".
function verdeelSpullen(spullen, namen) {
  var uit = { lijst: [], anders: [] };
  for (var i = 0; i < (spullen || []).length; i++) {
    var s = { wat: verzoekTekst_(spullen[i].wat), aantal: verzoekTekst_(spullen[i].aantal) };
    if ((namen || []).indexOf(s.wat) !== -1) uit.lijst.push(s); else uit.anders.push(s);
  }
  return uit;
}

// Kop boven het bedrag op het formulier: één persoon betaalt 'Jouw bijdrage', meer personen 'Jullie bijdrage'.
function bijdrageKop(aantalPersonen) {
  return aantalPersonen >= 2 ? 'Jullie bijdrage' : 'Jouw bijdrage';
}

// Wat de klaarpagina over betalen zegt, met dezelfde betekenis als de betaalregel in de mail (sjabloon.js maakBetaalregel).
// antwoord = het ok-antwoord van het script. -> { soort, openstaand, link }; soort is
// 'betalen' (knop), 'volgt' (link volgt per mail), 'betaald', 'terug' (te veel betaald) of 'geen' (niets tonen).
// De afmeldmail heeft geen betaalregel, dus bij afmelden toont de pagina ook niets.
function betaalWeergave(antwoord, actie) {
  var a = antwoord || {};
  var openstaand = Number(a.openstaand) || 0;
  var link = typeof a.betaallink === 'string' && /^https?:\/\//i.test(a.betaallink) ? a.betaallink : null;
  var soort = 'geen';
  if (actie === 'afmelden') soort = 'geen';
  else if (a.betaalstatus === 'betaald') soort = 'betaald';
  else if (a.betaalstatus === 'terug te betalen') soort = 'terug';
  else if (openstaand > 0) soort = link ? 'betalen' : 'volgt';
  return { soort: soort, openstaand: openstaand, link: soort === 'betalen' ? link : null };
}

// Kop en eerste regel van de klaarpagina. betaal = uitkomst van betaalWeergave; standaardKop = de gewone kop van de actie.
// Alleen als er nog betaald moet worden met een veilige link (soort 'betalen') is betalen de laatste stap van het aanmelden:
// kop 'Bijna klaar!' en een regel met het openstaande bedrag, direct gevolgd door de betaalknop. Anders: gewone kop, geen regel.
// -> { kop, regel, laatsteStap }
function klaarBetaalstap(betaal, standaardKop) {
  var b = betaal || {};
  if (b.soort !== 'betalen') return { kop: standaardKop, regel: null, laatsteStap: false };
  var n = Number(b.openstaand) || 0;
  var bedrag = '\u20AC ' + (n % 1 ? n.toFixed(2).replace('.', ',') : String(n));
  return { kop: 'Bijna klaar!', regel: 'Rond je aanmelding af door nu ' + bedrag + ' te betalen.', laatsteStap: true };
}
