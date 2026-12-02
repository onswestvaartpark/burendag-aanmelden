// Bedrag, betaalstatus en betaallink. Alleen function/var op het hoogste niveau (draait in Apps Script, browser en Node).
// Vereist bepaalGroep uit leeftijd.js.

// De bijdrage voor wie niet mee-eet in hele centen (0 = gratis), of null als die keuze niet wordt aangeboden (dan eet iedereen mee).
// Staat in instellingen.bedragen.zonderEtenCenten (Instellingen-sleutel bedragen.zonder_eten).
function zonderEtenCenten(instellingen) {
  var b = instellingen && instellingen.bedragen;
  return b && typeof b.zonderEtenCenten === 'number' && isFinite(b.zonderEtenCenten) && b.zonderEtenCenten >= 0 ? b.zonderEtenCenten : null;
}

// Berekent het bedrag per persoon en in totaal. Wie niet mee-eet (eetMee === false) betaalt de bijdrage zonder eten (hoogstens de prijs van de eigen groep), maar alleen als die wordt aangeboden
// (zonderEtenCenten); wordt ze niet aangeboden, dan telt iedereen als mee-etend en geldt de prijs van de leeftijdsgroep.
// aantallen telt elke persoon per groepnaam, ook wie niet mee-eet.
function berekenBedrag(personen, instellingen) {
  var zonder = zonderEtenCenten(instellingen);
  var regels = [];
  var aantallen = {};
  var totaal = 0;
  for (var i = 0; i < personen.length; i++) {
    var persoon = personen[i];
    var groep = bepaalGroep(persoon, instellingen);
    var zonderEten = persoon.eetMee === false && zonder !== null;
    var prijs = zonderEten ? Math.min(groep.prijs, zonder / 100) : groep.prijs; // nooit meer dan de eigen prijs: een peuter van € 0 blijft € 0
    regels.push({ voornaam: persoon.voornaam, groep: groep.naam, prijs: prijs });
    aantallen[groep.naam] = (aantallen[groep.naam] || 0) + 1;
    totaal += prijs;
  }
  return { totaal: totaal, regels: regels, aantallen: aantallen };
}

// 'vrijgesteld' | 'open' | 'betaald' | 'te weinig' | 'terug te betalen'
function bepaalBetaalstatus(bedrag, betaald) {
  var verschuldigd = Math.round(Number(bedrag) * 100);
  var ontvangen = Math.round(Number(betaald) * 100);
  if (verschuldigd === 0) return ontvangen > 0 ? 'terug te betalen' : 'vrijgesteld';
  if (ontvangen === 0) return 'open';
  if (ontvangen === verschuldigd) return 'betaald';
  return ontvangen < verschuldigd ? 'te weinig' : 'terug te betalen';
}

// De url van de betaallink met precies dit bedrag (gelijk in hele centen), anders null. Een rij zonder url telt niet mee.
// Met vandaag ('JJJJ-MM-DD') wordt een verlopen link (geldigTot < vandaag) overgeslagen; zonder vandaag geen controle.
function zoekBetaallink(bedrag, betaallinks, vandaag) {
  var gezocht = Math.round(Number(bedrag) * 100);
  for (var i = 0; i < (betaallinks || []).length; i++) {
    var l = betaallinks[i];
    if (!l.url || Math.round(Number(l.bedrag) * 100) !== gezocht) continue;
    if (vandaag && l.geldigTot && String(l.geldigTot) < vandaag) continue;
    return l.url;
  }
  return null;
}
