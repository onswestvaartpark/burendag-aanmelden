// Het keuzeveld voor allergieën (combobox met chips), gedeeld door de aanmeldpagina en de beheerpagina. Alleen function/var op het hoogste niveau.
// De regels (zoeken, toevoegen, verwijderen, pijltjes) staan in allergenen.js en zijn daar getest; hier staat alleen het tekenen en de toetsen.
// Vereist: allergenen.js. Tekst gaat nooit via innerHTML, alleen via textContent.
//
// Toegankelijk zonder muis: typen filtert de 14 allergenen (overal in het woord, zonder letter- of accentverschil), pijl omlaag/omhoog kiest in de lijst,
// Enter voegt toe, Backspace in een leeg veld haalt de laatste chip weg, Escape sluit de lijst. Elke chip heeft een knop "Verwijder …".
// role=combobox op het invoerveld (aria-expanded, aria-controls, aria-activedescendant), role=listbox en role=option in de lijst. Doelen zijn minstens 44px hoog.

var allergeenKiezerTeller_ = 0;

function allergeenKiezerEl_(tag, eigenschappen, kinderen) {
  var e = document.createElement(tag);
  Object.keys(eigenschappen || {}).forEach(function (k) {
    var w = eigenschappen[k];
    if (w === null || w === undefined || w === false) return;
    if (k === 'tekst') e.textContent = w;
    else e.setAttribute(k, w === true ? '' : String(w));
  });
  (kinderen || []).forEach(function (kind) { if (kind) e.appendChild(kind); });
  return e;
}

function allergeenKiezerZet_(e, kinderen) {
  while (e.firstChild) e.removeChild(e.firstChild);
  kinderen.forEach(function (k) { e.appendChild(k); });
}

// Maakt het veld. o = { waarde: { codes, anders } (de start), bijWijziging(waarde) (mag ontbreken), label (standaard 'Allergieën'), hint (tekst onder het veld, mag ontbreken),
// id (voorvoegsel voor de id's, mag ontbreken), foutId (id van een foutmelding die bij het veld hoort, mag ontbreken) }.
// Geeft het element; element.allergenenWaarde() geeft de huidige keuze { codes, anders }, element.allergenenZet(waarde) vervangt hem.
function maakAllergenenKiezer(o) {
  o = o || {};
  var n = ++allergeenKiezerTeller_;
  var basis = (o.id || 'allergie') + '-' + n;
  var invoerId = basis + '-veld', lijstId = basis + '-lijst', statusId = basis + '-status', hintId = basis + '-hint';
  var staat = { waarde: allergeenWaarde(o.waarde), invoer: '', open: false, actief: -1, opties: [] };

  var chips = allergeenKiezerEl_('div', { class: 'allergeen-chips' });
  var invoer = allergeenKiezerEl_('input', { type: 'text', id: invoerId, class: 'allergeen-invoer', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false',
    'aria-controls': lijstId, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: String(ALLERGEEN_ANDERS_MAX), 'aria-describedby': hintId + (o.foutId ? ' ' + o.foutId : '') });
  var lijst = allergeenKiezerEl_('ul', { id: lijstId, class: 'allergeen-lijst', role: 'listbox', 'aria-label': 'Allergenen', hidden: true });
  var status = allergeenKiezerEl_('p', { id: statusId, class: 'allergeen-status', role: 'status', 'aria-live': 'polite' });
  var hint = allergeenKiezerEl_('p', { id: hintId, class: 'hint allergeen-hint', tekst: o.hint || 'Typ om te zoeken in de 14 allergenen.' });
  var label = allergeenKiezerEl_('label', { for: invoerId, class: 'allergeen-label', tekst: o.label || 'Allergieën' });
  var wrapper = allergeenKiezerEl_('div', { class: 'allergeen-kiezer' }, [label, chips, allergeenKiezerEl_('div', { class: 'allergeen-veld' }, [invoer, lijst]), hint, status]);

  function melding(tekst) { status.textContent = tekst; }
  function gewijzigd() { if (typeof o.bijWijziging === 'function') o.bijWijziging({ codes: staat.waarde.codes.slice(), anders: staat.waarde.anders }); }

  function tekenChips() {
    allergeenKiezerZet_(chips, allergeenChips(staat.waarde).map(function (c) {
      var knop = allergeenKiezerEl_('button', { type: 'button', class: 'allergeen-weg', 'aria-label': 'Verwijder ' + c.label, tekst: '×' });
      knop.addEventListener('click', function () {
        staat.waarde = allergeenVerwijder(staat.waarde, c.wat);
        tekenChips(); tekenLijst(); gewijzigd(); melding(c.label + ' verwijderd');
        invoer.focus();
      });
      return allergeenKiezerEl_('span', { class: 'allergeen-chip' }, [allergeenKiezerEl_('span', { tekst: c.label }), knop]);
    }));
  }

  function optieId(i) { return basis + '-optie-' + i; }

  function tekenLijst() {
    staat.opties = allergeenOpties(staat.invoer, staat.waarde);
    if (staat.actief >= staat.opties.length) staat.actief = staat.opties.length - 1;
    var tonen = staat.open && staat.opties.length > 0;
    allergeenKiezerZet_(lijst, tonen ? staat.opties.map(function (opt, i) {
      var li = allergeenKiezerEl_('li', { id: optieId(i), role: 'option', class: 'allergeen-optie' + (opt.soort === 'anders' ? ' allergeen-anders' : ''), 'aria-selected': i === staat.actief ? 'true' : 'false' });
      if (opt.soort === 'allergeen') {
        if (opt.voor) li.appendChild(document.createTextNode(opt.voor));
        if (opt.treffer) li.appendChild(allergeenKiezerEl_('b', { tekst: opt.treffer }));
        if (opt.na) li.appendChild(document.createTextNode(opt.na));
      } else {
        li.textContent = opt.label;
      }
      // mousedown houdt de focus in het invoerveld; de keuze volgt bij het klikken
      li.addEventListener('mousedown', function (e) { if (e && e.preventDefault) e.preventDefault(); });
      li.addEventListener('click', function () { kies(opt); });
      return li;
    }) : []);
    lijst.hidden = !tonen;
    invoer.setAttribute('aria-expanded', tonen ? 'true' : 'false');
    if (tonen && staat.actief >= 0) invoer.setAttribute('aria-activedescendant', optieId(staat.actief)); else invoer.removeAttribute('aria-activedescendant');
  }

  function sluit() { staat.open = false; staat.actief = -1; tekenLijst(); }

  function kies(opt) {
    if (!opt) return;
    var voor = staat.waarde;
    staat.waarde = allergeenToevoegen(staat.waarde, opt);
    var tekst = opt.soort === 'anders' ? 'Anders: ' + opt.tekst : opt.label;
    staat.invoer = ''; invoer.value = ''; staat.open = false; staat.actief = -1;
    tekenChips(); tekenLijst();
    if (JSON.stringify(voor) !== JSON.stringify(staat.waarde)) { gewijzigd(); melding(tekst + ' toegevoegd'); }
    invoer.focus();
  }

  invoer.addEventListener('input', function () {
    staat.invoer = invoer.value; staat.open = true; staat.actief = -1; tekenLijst();
    if (staat.invoer.trim() !== '') melding(allergeenAantalTekst(staat.opties.length));
  });
  invoer.addEventListener('click', function () { if (!staat.open) { staat.open = true; tekenLijst(); } });
  invoer.addEventListener('blur', function () { staat.open = false; staat.actief = -1; tekenLijst(); });
  invoer.addEventListener('keydown', function (e) {
    var toets = e.key;
    if (toets === 'ArrowDown' || toets === 'ArrowUp') {
      e.preventDefault();
      if (!staat.open) { staat.open = true; staat.actief = -1; tekenLijst(); }
      staat.actief = allergeenPijl(staat.actief, staat.opties.length, toets === 'ArrowDown' ? 1 : -1);
      tekenLijst();
    } else if (toets === 'Enter') {
      // Enter mag het formulier nooit versturen vanuit dit veld
      e.preventDefault();
      var gekozen = staat.actief >= 0 ? staat.opties[staat.actief] : (staat.invoer.trim() !== '' ? staat.opties[0] : null);
      if (gekozen) kies(gekozen);
    } else if (toets === 'Escape') {
      if (staat.open) { e.preventDefault(); sluit(); }
    } else if (toets === 'Backspace') {
      var r = allergeenBackspace(staat.waarde, invoer.value);
      if (r.verwijderd !== null) {
        e.preventDefault();
        staat.waarde = r.waarde; tekenChips(); tekenLijst(); gewijzigd();
        melding((r.verwijderd === 'anders' ? 'Anders' : allergeenLabel(r.verwijderd)) + ' verwijderd');
      }
    }
  });

  wrapper.allergenenWaarde = function () { return { codes: staat.waarde.codes.slice(), anders: staat.waarde.anders }; };
  // de tekst die is getypt maar nog niet is toegevoegd (leeg als er niets openstaat), en de focus naar het veld
  wrapper.allergenenOpenTekst = function () { return invoer.value.trim(); };
  wrapper.allergenenFocus = function () { invoer.focus(); };
  wrapper.allergenenZet = function (w) { staat.waarde = allergeenWaarde(w); tekenChips(); tekenLijst(); };
  tekenChips();
  tekenLijst();
  return wrapper;
}
