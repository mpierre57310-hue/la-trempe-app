// LA TREMPE APP – mode coach, onglet « Programme » (29/12/2026) : volume de course par semaine jusqu'à une échéance.
// Indépendant des clients : rien n'est lu ni écrit dans les classeurs. Seul l'envoi du PDF par mail passe par le script (AppliProgramme.js).
(function () {
  var CLE = 'trempe_coach_programme', JOUR = 864e5, MAX = 58;
  var esc = function (v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var deux = function (n) { return String(n).padStart(2, '0'); };
  // Dates à midi, heure du téléphone : jamais décalées par l'heure d'été.
  var iso = function (d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); };
  var lireDate = function (t) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t); return m ? new Date(+m[1], m[2] - 1, +m[3], 12) : null; };
  var plus = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); };
  var lundi = function (d) { return plus(d, -((d.getDay() + 6) % 7)); };
  var jj = function (d) { return deux(d.getDate()) + '/' + deux(d.getMonth() + 1); };
  var long = function (d) { return d.toLocaleDateString('fr-FR', { weekday: 'long' }) + ' ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };
  var num = function (t) { var n = parseFloat(String(t).replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };

  // ---------- Calcul (mêmes règles que le Plan annuel des classeurs) ----------
  var POURCENTS = { 3: [1, 1.15, .7], 4: [1, 1.1, 1.2, .7], 5: [1, 1.1, 1.15, 1.2, .7] };
  // o : { n semaines, bloc 3|4, hausse % entre les blocs, aff semaines d'affûtage, ref, pas d'arrondi, cycle null | { ecart, lc } }
  // cycle.ecart : jours entre le premier lundi et le 1er jour des dernières règles ; cycle.lc : durée du cycle.
  // Arrondis en chaîne : chaque pourcentage part de la valeur affichée. Semaine de course : comprise dans n, après l'affûtage.
  function calculer(o) {
    var ar = function (x) { return Math.round(+(x / o.pas).toFixed(6)) * o.pas; };
    // La semaine des règles doit être la dernière du bloc (allégée) : la grosse semaine tombe juste avant.
    var cale = function (i, nb) { var m = o.cycle.lc; return (((o.cycle.ecart - 7 * (i + nb - 1)) % m) + m) % m < 7; };
    var taille = function (i) { return o.cycle ? [4, 3, 5].filter(function (nb) { return cale(i, nb); })[0] || 3 : o.bloc; };
    var debut = Math.max(0, o.n - 1 - o.aff), S = [], s1 = o.ref, grosse = null, no = 0, r = 0, nb = 0, faites = 0, rates = [];
    for (var i = 0; i < o.n; i++) {
      if (!nb || r === nb - 1) { no++; r = 0; nb = taille(i); if (o.cycle && i < debut && !cale(i, nb)) { rates.push(no); } } else { r++; }
      if (i === debut) { faites = r; }
      var v, type, c = '';
      if (i < debut) {
        if (r === 0 && no > 1) { s1 = ar(s1 * (1 + o.hausse / 100)); }
        v = ar(s1 * POURCENTS[nb][r]);
        type = r === nb - 1 ? 'Allégée' : r === nb - 2 ? 'Grosse semaine' : 'Montée';
        if (r === nb - 2) { grosse = v; c = 'gros'; } else if (r === nb - 1) { c = 'leger'; }
      } else {
        var course = i === o.n - 1;
        v = ar((grosse === null ? o.ref : grosse) * (!course && i === debut ? .7 : .6));
        type = course ? 'Semaine de course' : 'Affûtage'; c = 'fin';
      }
      S.push({ i: i, bloc: no, nb: nb, v: v, type: type, c: c, course: i === o.n - 1 });
    }
    return { S: S, s1: s1, rates: rates, sansGrosse: grosse === null, coupe: grosse !== null && faites > 0 && faites < S[debut].nb - 1 ? S[debut].bloc : 0 };
  }

  // ---------- État ----------
  var racine = null, opt = null, E = null, P = null, envoi = { cle: '', id: '' }, enCours = false;
  var $ = function (id) { return racine.querySelector('#pgm-' + id); };
  var CHAMPS = ['debut', 'date', 'dr', 'lc', 'h', 'mn', 'km', 'vit', 'nom', 'obj', 'mail', 'mot'];
  var GARDES = ['debut', 'date', 'bloc', 'hausse', 'aff', 'unite', 'h', 'mn', 'km', 'vit', 'pdf'];   // ni nom, ni mail, ni cycle sur le téléphone
  function defaut() {
    var d = plus(lundi(new Date()), 7);
    return { debut: iso(d), date: iso(plus(d, 83)), sexe: 'Homme', contra: 'Non', dr: '', lc: '28', bloc: 4, hausse: 10, aff: 1, unite: 'duree',
      h: '', mn: '', km: '', vit: '', pdf: '', nom: '', obj: '', mail: '', mot: 'Voici ton volume de course jusqu’à l’échéance. On ajuste ensemble selon ta forme.' };
  }
  function relire() {
    var g = {}, e = defaut();
    try { g = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (x) {}
    if (!(g.date >= iso(new Date()))) { delete g.date; delete g.debut; }   // échéance passée : on repart de lundi prochain
    GARDES.forEach(function (k) { if (g[k] !== undefined) { e[k] = g[k]; } });
    return e;
  }
  function garder() { var g = {}; GARDES.forEach(function (k) { g[k] = E[k]; }); try { localStorage.setItem(CLE, JSON.stringify(g)); } catch (x) {} }

  function nbSemaines() { var a = lireDate(E.debut), b = lireDate(E.date); return a && b ? Math.round((lundi(b) - lundi(a)) / (7 * JOUR)) + 1 : 0; }
  function poserSemaines(n) { var a = lireDate(E.debut), b = lireDate(E.date); if (a) { E.date = iso(plus(lundi(a), 7 * (n - 1) + (b ? (b.getDay() + 6) % 7 : 6))); } }
  // null (homme), { non: raison } ou { ecart, lc }
  function cycle() {
    if (E.sexe !== 'Femme') { return null; }
    var d = lireDate(E.dr), a = lireDate(E.debut), l = Math.round(num(E.lc));
    if (E.contra === 'Oui') { return { non: 'Pas de calage avec une contraception hormonale : choisis le format du bloc.' }; }
    if (!d || !a) { return { non: 'Sans date de règles, pas de calage : choisis le format du bloc.' }; }
    if (l < 21 || l > 45) { return { non: 'Cycle hors de 21 à 45 jours, pas de calage : choisis le format du bloc.' }; }
    return { ecart: Math.round((d - lundi(a)) / JOUR), lc: l };
  }
  function calage() { var c = cycle(); return c && !c.non ? c : null; }

  function plan() {
    var a = lireDate(E.debut), n = nbSemaines(), ref = E.unite === 'km' ? num(E.km) : num(E.h) * 60 + num(E.mn);
    if (!a || !lireDate(E.date)) { return { erreur: 'Renseigne la date de l’échéance et le premier lundi.' }; }
    if (n < 1) { return { erreur: 'L’échéance doit tomber après le premier lundi du plan.' }; }
    if (n > MAX) { return { erreur: 'Le plan est limité à ' + MAX + ' semaines, comme le Plan annuel.' }; }
    if (!ref) { return { erreur: 'Renseigne ta dernière donnée de référence.' }; }
    var cy = calage(), p = calculer({ n: n, bloc: E.bloc, hausse: E.hausse, aff: E.aff, ref: ref, pas: E.unite === 'km' ? .5 : 5, cycle: cy }), l = lundi(a);
    p.S.forEach(function (s) {
      s.lundi = plus(l, 7 * s.i);
      if (cy) { var j = (((cy.ecart - 7 * s.i) % cy.lc) + cy.lc) % cy.lc; if (j < 7 && 7 * s.i + j >= cy.ecart) { s.regles = plus(s.lundi, j); } }
    });
    p.n = n; p.ref = ref;
    p.total = p.S.reduce(function (t, s) { return t + s.v; }, 0);
    p.max = Math.max.apply(null, p.S.map(function (s) { return s.v; }));
    return p;
  }

  var heures = function (m) { m = Math.round(m); return Math.floor(m / 60) + 'h' + deux(m % 60); };
  var ecrireVal = function (v, km) { return km ? v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km' : heures(v); };
  var valeur = function (v) { return ecrireVal(v, E.unite === 'km'); };
  // L'autre unité, d'après la vitesse : km effort -> minutes (à 5 près) ou minutes -> km effort (à 0,5 près). null sans vitesse.
  var convertir = function (v) { var k = num(E.vit); return k > 0 ? (E.unite === 'km' ? Math.round(v / k * 12) * 5 : Math.round(v / 60 * k * 2) / 2) : null; };
  var autre = function (v) { var c = convertir(v); return c === null ? '' : '≈ ' + ecrireVal(c, E.unite !== 'km'); };
  // Ce que le PDF affiche : 'km', 'duree' ou 'mixte'. Tant que le coach n'a rien coché : l'unité de calcul.
  var pdfVoulu = function () { return E.pdf || E.unite; };
  var manqueVitesse = function () { return pdfVoulu() !== E.unite && !(num(E.vit) > 0) ? 'Saisis la vitesse moyenne : elle sert à convertir entre km effort et durée dans le PDF.' : ''; };
  var titreBloc = function (s) { return s.c === 'fin' ? 'Vers la course' : 'Bloc ' + s.bloc; };

  // ---------- Écran ----------
  function choix(cle, l) { return '<div class="pgm-seg" data-pgm-c="' + cle + '">' + l.map(function (x) { return '<button type="button" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function champ(id, titre, attr) { return '<div><label for="pgm-' + id + '">' + titre + '</label><input id="pgm-' + id + '" autocomplete="off" ' + (attr || '') + '></div>'; }
  function squelette() {
    var entier = 'inputmode="numeric"', decimal = 'inputmode="decimal"';
    return '<section class="bloc"><h2 class="rubrique">Échéance</h2><div class="pgm-duo large">' + champ('date', 'Date de l’échéance', 'type="date"') +
        '<div><label for="pgm-nb">Semaines</label><div class="pgm-pas"><button type="button" data-pgm="moins" aria-label="Une semaine de moins">−</button><input id="pgm-nb" ' + entier + '><button type="button" data-pgm="plus" aria-label="Une semaine de plus">+</button></div></div></div>' +
        champ('debut', 'Premier lundi du plan', 'type="date"') +
        '<p class="doux co-note">La semaine de la course est comprise. Changer la date recalcule les semaines, et inversement.</p></section>' +
      '<section class="bloc"><h2 class="rubrique">La personne</h2>' + choix('sexe', [['Homme', 'Homme'], ['Femme', 'Femme']]) +
        '<div id="pgm-cycle"><div class="pgm-duo large">' + champ('dr', '1er jour des dernières règles', 'type="date"') + champ('lc', 'Durée du cycle (jours)', entier) + '</div>' +
        '<span class="pgm-lab">Contraception hormonale</span>' + choix('contra', [['Non', 'Non'], ['Oui', 'Oui']]) + '<p class="doux co-note" id="pgm-cycle-note"></p></div></section>' +
      '<section class="bloc"><h2 class="rubrique">Blocs</h2><div id="pgm-format"><span class="pgm-lab">Format du bloc</span>' + choix('bloc', [[3, '3 semaines'], [4, '4 semaines']]) + '</div>' +
        '<p class="doux co-note" id="pgm-regle"></p><span class="pgm-lab">Hausse à chaque nouveau bloc</span>' + choix('hausse', [[0, '0 %'], [5, '+5 %'], [10, '+10 %']]) +
        '<span class="pgm-lab">Semaines d’affûtage</span>' + choix('aff', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']]) +
        '<p class="doux co-note">Avant la semaine de la course, qui s’ajoute à −40 % (course non comprise). Affûtage : −30 % la 1re semaine, puis −40 %, par rapport à la dernière grosse semaine.</p></section>' +
      '<section class="bloc"><h2 class="rubrique">Dernière donnée de référence</h2>' + choix('unite', [['duree', 'Durée'], ['km', 'Distance (km effort)']]) +
        '<div class="pgm-duo" id="pgm-duree">' + champ('h', 'Heures', entier) + champ('mn', 'Minutes', entier) + '</div>' +
        '<div id="pgm-dist">' + champ('km', 'Km effort', decimal) + '<p class="doux co-note">Km effort = km + dénivelé positif (m) ÷ 100.</p></div>' +
        champ('vit', 'Vitesse moyenne (km effort par heure)', decimal) + '<p class="doux co-note" id="pgm-vit-note"></p>' +
        '<p class="doux co-note">Volume d’une semaine normale : il devient la semaine 1 du bloc 1.</p></section>' +
      '<section class="bloc"><h2 class="rubrique">Le plan</h2><div id="pgm-res"></div></section>' +
      '<section class="bloc"><h2 class="rubrique">' + (opt.mail ? 'Envoyer le plan' : 'Aperçu du plan') + '</h2>' + champ('nom', 'Pour qui', 'maxlength="80"') + champ('obj', 'Nom de l’échéance', 'maxlength="100"') +
        '<div><span class="pgm-lab">Le PDF affiche</span>' + choix('pdf', [['km', 'Km effort'], ['duree', 'Durée'], ['mixte', 'Les deux']]) + '</div>' + '<div id="pgm-envoi">' + champ('mail', 'Adresse mail', 'type="email" maxlength="200"') +
        '<div><label for="pgm-mot">Ton message</label><textarea id="pgm-mot" rows="3" maxlength="3000"></textarea></div></div><p class="pgm-err" id="pgm-err" role="alert"></p>' +
        '<button type="button" class="btn clair centre press" data-pgm="voir">Voir le PDF</button><button type="button" class="btn centre press" data-pgm="envoyer" id="pgm-envoyer">Envoyer par mail</button></section>' +
      '<p class="doux co-pied">Rien n’est écrit dans les classeurs.</p>' +
      '<dialog class="pgm-dialogue" id="pgm-pdf" aria-label="Aperçu du PDF"><div class="pgm-barre"><span>Aperçu du PDF</span><button type="button" data-pgm="fermer">Fermer</button></div><div class="pgm-a4" id="pgm-a4"></div></dialog>' +
      '<dialog class="pgm-dialogue" id="pgm-conf" aria-label="Envoi par mail"><div class="pgm-conf" id="pgm-conf-txt"></div></dialog>';
  }

  // sauf : champ en cours de frappe, jamais réécrit sous les doigts
  function dessiner(sauf) {
    CHAMPS.forEach(function (c) { if (c !== sauf) { $(c).value = E[c]; } });
    if (sauf !== 'nb') { $('nb').value = nbSemaines() > 0 ? nbSemaines() : ''; }
    Array.prototype.forEach.call(racine.querySelectorAll('[data-pgm-c]'), function (g) {
      Array.prototype.forEach.call(g.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === String(g.getAttribute('data-pgm-c') === 'pdf' ? pdfVoulu() : E[g.getAttribute('data-pgm-c')]))); });
    });
    var km = E.unite === 'km', cy = cycle(), auto = !!calage();
    $('duree').hidden = km; $('dist').hidden = !km; $('cycle').hidden = !cy; $('format').hidden = auto;
    $('vit-note').textContent = num(E.vit) > 0 ? (km ? 'Temps = km effort ÷ vitesse.' : 'Km effort = temps × vitesse.') : 'Facultative : pour voir aussi ' + (km ? 'le temps' : 'les km effort') + ' de chaque semaine.';
    $('cycle-note').textContent = cy ? cy.non || 'La grosse semaine de chaque bloc tombe juste avant la semaine des règles. Dates estimées : moins sûres quand l’échéance est loin.' : '';
    $('regle').textContent = auto ? 'Format automatique : 4 semaines si le cycle le permet, sinon 3 ou 5. Blocs de 3 : base, +15 %, −30 %. De 4 : base, +10 %, +20 %, −30 %. De 5 : base, +10 %, +15 %, +20 %, −30 %.'
      : E.bloc === 3 ? 'Base, +15 %, puis −30 %.' : 'Base, +10 %, +20 %, puis −30 %.';
    P = plan();
    if (P.erreur) { $('res').innerHTML = '<p class="pgm-al">' + P.erreur + '</p>'; return; }
    var al = [], h, avant = '';
    if (P.sansGrosse) { al.push('<b>Plan trop court.</b> Aucune grosse semaine avant l’affûtage : les baisses partent de ta référence.'); }
    if (P.coupe) { al.push('<b>Bloc ' + P.coupe + ' coupé.</b> L’affûtage commence avant sa grosse semaine. Tu peux changer ' + (auto ? '' : 'le format, ') + 'l’affûtage ou le premier lundi.'); }
    if (P.rates.length) { al.push('<b>' + (P.rates.length > 1 ? 'Blocs ' + P.rates.join(', ') + ' non calés' : 'Bloc ' + P.rates[0] + ' non calé') + '.</b> Aucun format de 3, 4 ou 5 semaines ne place la grosse semaine juste avant les règles : bloc de 3 par défaut, comme dans le Plan annuel.'); }
    if (P.s1 >= P.ref * 1.5) { al.push('<b>Hausse cumulée.</b> Le dernier bloc démarre à ' + valeur(P.s1) + ', soit +' + Math.round((P.s1 / P.ref - 1) * 100) + ' % par rapport à ta référence.'); }
    h = '<div class="pgm-tri"><div><b>' + P.n + '</b><span>semaine' + (P.n > 1 ? 's' : '') + '</span></div><div><b>' + valeur(P.max) + '</b><span>plus grosse semaine</span></div><div><b>' + valeur(P.total) + '</b><span>total (' + (km ? 'km effort' : 'durée') + ')</span></div></div>' +
      al.map(function (a) { return '<p class="pgm-al">' + a + '</p>'; }).join('');
    P.S.forEach(function (s) {
      var t = titreBloc(s);
      if (t !== avant) { avant = t; h += '<h3>' + t + (auto && s.c !== 'fin' ? ' · ' + s.nb + ' semaines' : '') + '</h3>'; }
      h += '<div class="pgm-s ' + s.c + '"><span>S' + (s.i + 1) + '<small>' + jj(s.lundi) + '</small></span><div><small>' + s.type + (s.regles ? ' <em>· règles vers le ' + jj(s.regles) + '</em>' : '') + '</small><div class="pgm-b" style="width:' + Math.max(3, s.v / P.max * 100) + '%"></div></div>' +
        '<b>' + valeur(s.v) + (s.course ? '<small>+ course</small>' : '') + (autre(s.v) ? '<small class="pgm-t">' + autre(s.v) + '</small>' : '') + '</b></div>';
    });
    $('res').innerHTML = h;
  }

  // ---------- PDF et mail ----------
  // Ce que le PDF contient : un tableau par bloc et une courbe. Jamais les règles ni la référence.
  function contenu() {
    var blocs = [], u = pdfVoulu(), mixte = u === 'mixte', km = mixte ? E.unite === 'km' : u === 'km', conv = !mixte && u !== E.unite, somme = 0;   // conv : tout dans l'autre unité ; mixte : unité de calcul, l'autre dessous
    var total = function (v) { return ecrireVal(conv ? v.a : v.p, km) + (mixte ? ' (≈\u00a0' + ecrireVal(v.a, !km).replace(' ', '\u00a0') + ')' : ''); }, tout = { p: 0, a: 0 };
    P.S.forEach(function (s) {
      var t = titreBloc(s), b = blocs[blocs.length - 1];
      if (!b || b.nom !== t) { b = { nom: t, somme: { p: 0, a: 0 }, semaines: [] }; blocs.push(b); }
      var a = convertir(s.v); b.somme.p += s.v; b.somme.a += a; tout.p += s.v; tout.a += a;   // totaux = somme des valeurs affichées
      b.semaines.push({ num: s.i + 1, lundi: jj(s.lundi), type: s.type, valeur: ecrireVal(conv ? a : s.v, km), valeur2: mixte ? '≈ ' + ecrireVal(a, !km) : '', course: s.course });
    });
    blocs.forEach(function (b) { b.total = total(b.somme); delete b.somme; });
    return { mail: E.mail.trim(), nom: E.nom.trim(), echeance: E.obj.trim() || 'Programme de course', date: long(lireDate(E.date)), unite: u, estime: conv || mixte ? (E.unite === 'km' ? 'duree' : 'km') : '', vitesse: conv || mixte ? num(E.vit).toLocaleString('fr-FR') : '', message: E.mot.trim(),
      nb: P.n, total: total(tout), blocs: blocs, courbe: courbe(blocs) };
  }
  var COULEURS = { gros: '#0B0B0C', leger: '#8FA5D8', fin: '#C9A04E' };
  // Courbe à points reliés, en image PNG : la même dans l'aperçu et dans le PDF fabriqué par Google.
  function courbe(blocs) {
    var textes = [].concat.apply([], blocs.map(function (b) { return b.semaines; }));   // valeurs déjà écrites dans l'unité du PDF
    var c = document.createElement('canvas'), W = c.width = 1500, H = c.height = 600, x = c.getContext('2d'), S = P.S, n = S.length;
    var g = 60, dr = W - 60, haut = 95, bas = H - 95, deuxLignes = textes[0].valeur2 ? 24 : 0, vs = S.map(function (s) { return s.v; }), mini = Math.min.apply(null, vs), plage = Math.max(P.max - mini, P.max * .1);
    var pasX = n > 1 ? (dr - g) / (n - 1) : 0, X = function (i) { return n > 1 ? g + i * pasX : W / 2; }, Y = function (v) { return bas - 45 - deuxLignes - (v - mini) / plage * (bas - haut - 75 - 2 * deuxLignes); };
    var police = function (t, gras) { x.font = (gras ? '700 ' : '400 ') + t + 'px Lato, Arial, sans-serif'; };
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); x.textAlign = 'center';
    var d = 0;   // un bloc sur deux sur fond sable, nom du bloc en haut
    for (var i = 1; i <= n; i++) {
      if (i < n && titreBloc(S[i]) === titreBloc(S[d])) { continue; }
      var x0 = d ? X(d) - pasX / 2 : 0, x1 = i < n ? X(i) - pasX / 2 : W, nom = titreBloc(S[d]);
      x.fillStyle = S[d].c === 'fin' ? '#F6ECD6' : S[d].bloc % 2 ? '#F4EFE6' : '#FFFFFF'; x.fillRect(x0, 0, x1 - x0, bas);
      police(26, true); x.fillStyle = '#7E6122';
      if (x.measureText(nom).width > x1 - x0 - 8) { nom = S[d].c === 'fin' ? 'Course' : 'B' + S[d].bloc; police(22, true); }
      x.fillText(nom, (x0 + x1) / 2, 36);
      d = i;
    }
    x.strokeStyle = '#CFC5B0'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, bas); x.lineTo(W, bas); x.stroke();
    x.strokeStyle = '#1A3A85'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath();
    S.forEach(function (s, k) { x[k ? 'lineTo' : 'moveTo'](X(k), Y(s.v)); }); x.stroke();
    var tous = n <= 16, saut = Math.ceil(n / 20);
    S.forEach(function (s, k) {
      x.beginPath(); x.arc(X(k), Y(s.v), n > 30 ? 8 : 12, 0, 7); x.fillStyle = COULEURS[s.c] || '#1A3A85'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#FFFFFF'; x.stroke();
      if (tous || (s.c === 'gros' && n <= 40) || !k || s.course) {   // plan long : départ, grosses semaines et semaine de course seulement
        var creux = s.c === 'leger' || s.course; police(tous ? 26 : 22, true); x.fillStyle = '#1E1C19';
        var cote = s.c === 'fin' && !s.course;   // affûtage : à droite du point, la courbe descend à gauche
        x.textAlign = cote ? 'left' : 'center';
        var dessous = creux || (!k && !tous), w = textes[k], px = X(k) + (cote ? 16 : 0), py = Y(s.v) + (cote ? (w.valeur2 ? -32 : -8) : dessous ? 40 : w.valeur2 ? -48 : -24);
        x.fillText(w.valeur.replace(' km', ''), px, py);
        if (w.valeur2) { police(tous ? 21 : 18); x.fillStyle = '#5E5A52'; x.fillText(w.valeur2.replace('≈ ', '').replace(' km', ''), px, py + 24); }
        x.textAlign = 'center';
      }
      if (k % saut === 0) { police(24, true); x.fillStyle = '#1E1C19'; x.fillText('S' + (k + 1), X(k), bas + 36); police(20); x.fillStyle = '#5E5A52'; x.fillText(jj(s.lundi), X(k), bas + 66); }
    });
    return c.toDataURL('image/png');
  }
  function apercu(d) {
    var col = Math.max.apply(null, d.blocs.map(function (b) { return b.semaines.length; })), l = d.blocs.map(function (b) {
      var h = '<tr><th>' + esc(b.nom) + '<small>' + b.total + '</small></th>';
      for (var k = 0; k < col; k++) {
        var s = b.semaines[k];
        h += s ? '<td class="' + (/^Grosse/.test(s.type) ? 'gros' : s.type === 'Allégée' ? 'leger' : /^Montée/.test(s.type) ? '' : 'fin') + '"><small>' + (s.course ? 'Course' : s.type.replace(' semaine', '')) + '</small><b>' + s.valeur + '</b>' + (s.valeur2 ? '<small>' + s.valeur2 + '</small>' : '') + '<small>S' + s.num + ' · ' + s.lundi + '</small></td>' : '<td class="vide"></td>';
      }
      return h + '</tr>';
    }).join('');
    var pied = [['Total du plan', d.total, 'Course non comprise']];
    if (d.unite !== 'duree') { pied.push(['Km effort', 'km + D+ ÷ 100', '10 km et 500 m D+ = 15 km effort']); }
    if (d.estime) { pied.push([d.estime === 'km' ? 'Km effort estimés' : 'Durées estimées', d.vitesse + ' km effort / h', 'Vitesse moyenne utilisée pour le calcul']); }
    return '<div class="pgm-tete"><span>La Trempe</span><b>' + esc(d.echeance) + '</b><span>' + esc([d.nom, d.date, d.nb + ' semaine' + (d.nb > 1 ? 's' : '')].filter(String).join(' · ')) + '</span></div>' +
      '<div class="pgm-large"><table>' + l + '</table></div><img class="pgm-courbe" src="' + d.courbe + '" alt="Courbe du volume de course par semaine">' +
      '<div class="pgm-pied">' + pied.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b><small>' + x[2] + '</small></div>'; }).join('') + '</div>';
  }
  function bouton(action, texte, clair) { return '<button type="button" class="btn centre press' + (clair ? ' clair' : '') + '" data-pgm="' + action + '">' + texte + '</button>'; }
  function confirmer() {
    var d = contenu();
    $('conf-txt').innerHTML = '<p><b>Envoyer ce plan ?</b></p><p>À : ' + esc(d.mail) + '<br>Objet : ' + esc(d.echeance) + ' : ton programme de course<br>Pièce jointe : le plan en PDF, ' + P.n + ' semaine' + (P.n > 1 ? 's' : '') + '</p>' + bouton('confirmer', 'Envoyer') + bouton('fermer', 'Annuler', true);
    $('conf').showModal();
  }
  function envoyer() {
    if (enCours) { return; }
    var d = contenu(), cle = JSON.stringify(d), t = $('conf-txt');
    // même contenu réessayé = même identifiant : le script n'envoie jamais deux fois le même essai
    if (envoi.cle !== cle) { envoi = { cle: cle, id: 'P' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }; }
    var fini = function (h) { enCours = false; t.innerHTML = h; };
    var rate = function (m) { fini('<p><b>Le mail n’est pas confirmé.</b></p><p>' + esc(m) + '</p>' + bouton('confirmer', 'Réessayer') + bouton('fermer', 'Fermer', true)); };
    if (!opt.demo && navigator.onLine === false) { rate('Pas de réseau : réessaie une fois connecté.'); return; }
    enCours = true;
    t.innerHTML = '<p role="status"><b>Envoi en cours…</b></p><p>Ne ferme pas l’appli.</p>';
    if (opt.demo) { fini('<p><b>Démo : aucun mail n’est parti.</b></p>' + bouton('fermer', 'Fermer')); return; }
    fetch(opt.url, { method: 'POST', body: JSON.stringify({ api: 'programme-mail', code: opt.code(), idLocal: envoi.id, donnees: d }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || r.ok !== true) { rate((r && r.erreur) || 'Réponse illisible.'); return; }
        envoi = { cle: '', id: '' };
        fini('<p><b>Plan envoyé.</b></p><p>À : ' + esc(d.mail) + '</p>' + bouton('fermer', 'Fermer'));
      })
      .catch(function () { rate('Pas de réponse du script : le mail est peut-être déjà parti. Tu peux réessayer, il ne partira pas deux fois.'); });
  }

  // ---------- Gestes ----------
  function saisie(e) {
    var id = String(e.target.id || '').replace(/^pgm-/, '');
    if (id === 'nb') {
      var n = parseInt(e.target.value, 10);
      if (n >= 1 && n <= MAX) { poserSemaines(n); }
      dessiner(e.type === 'change' ? '' : 'nb');
    } else if (CHAMPS.indexOf(id) >= 0) {
      E[id] = e.target.value; $('err').textContent = '';
      if (id === 'debut' && e.type === 'change' && lireDate(E.debut)) { E.debut = iso(lundi(lireDate(E.debut))); dessiner(); } else { dessiner(id); }
    } else { return; }
    garder();
  }
  function clic(e) {
    var b = e.target.closest('button');
    if (!b) { return; }
    var a = b.getAttribute('data-pgm'), c = b.parentNode.getAttribute('data-pgm-c');
    if (c) { $('err').textContent = ''; var v = b.getAttribute('data-v'); E[c] = isNaN(v) ? v : Number(v); dessiner(); garder(); }
    if (a === 'moins' || a === 'plus') { poserSemaines(Math.min(MAX, Math.max(1, nbSemaines() + (a === 'plus' ? 1 : -1)))); dessiner(); garder(); }
    if (a === 'fermer') { b.closest('dialog').close(); }
    if (a === 'voir' || a === 'envoyer') {
      if (P.erreur || manqueVitesse()) { $('err').textContent = P.erreur || manqueVitesse(); return; }
      if (a === 'voir') { $('a4').innerHTML = apercu(contenu()); $('pdf').showModal(); $('pdf').scrollTop = 0; return; }
      if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(E.mail.trim())) { $('err').textContent = 'Vérifie l’adresse mail (une seule adresse).'; return; }
      $('err').textContent = '';
      confirmer();
    }
    if (a === 'confirmer') { envoyer(); }
  }

  window.TrempeProgramme = {
    calculer: calculer,
    // options : { url: adresse du script, code: fonction, demo: vrai/faux, mail: envoi par mail activé }
    demarrer: function (el, options) {
      racine = el; opt = options; E = relire();
      el.innerHTML = squelette();
      el.addEventListener('input', saisie);
      el.addEventListener('change', saisie);
      el.addEventListener('click', clic);
      $('envoi').hidden = $('envoyer').hidden = !opt.mail;   // sans envoi tant que l'autorisation Google n'est pas donnée
      $('conf').addEventListener('cancel', function (ev) { if (enCours) { ev.preventDefault(); } });
      dessiner();
    }
  };
})();
