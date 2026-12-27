// LA TREMPE APP – mode coach : consultation seulement (retours des 7 derniers jours, semaine, graphiques).
// Ouvert par le lien personnel du coach (?coach=<code>). Rien ne s'écrit dans les classeurs depuis ce mode.
(function () {
  var CFG = window.TREMPE_CONFIG;
  var CLE_CODE = 'trempe_coach';
  var CLE_DONNEES = 'trempe_coach_donnees';
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var esc = function (v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  function lire(cle, defaut) { try { var v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) {} }

  var JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  var dateIso = function (s) { var p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; };
  var jour = function (iso) { var d = dateIso(iso); return d ? JOURS[d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : ''; };
  var GAUCHE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var DROITE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  var OEIL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var ACTU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';

  function demo() { return /[?&]demo=1/.test(location.search) && /[?&]coach=1/.test(location.search); }
  function code() {
    var m = location.search.match(/[?&]coach=([A-Za-z0-9_-]{20,})/);
    if (m) { ecrire(CLE_CODE, m[1]); }
    return lire(CLE_CODE, '');
  }

  var etat = { d: null, client: -1, onglet: 'retours', charge: false, erreur: '', vue: 'clients' };

  function charger() {
    if (demo()) { return Promise.resolve(donneesDemo()); }
    var url = CFG.urlScript + '?api=coach&code=' + encodeURIComponent(code()) + '&v=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.ok !== true) { throw new Error((d && d.erreur) || 'Réponse illisible'); }
      ecrire(CLE_DONNEES, d);
      return d;
    });
  }

  function demarrer() {
    document.body.classList.add('mode-coach');
    $('#app').innerHTML = '<div class="ecran co-ecran" id="co-liste"><div id="co-tete"></div>' +
      '<div class="co-onglets" role="tablist" id="co-vues"></div><div class="contenu" id="co-clients"></div><div class="contenu co-masque" id="co-calc"></div></div>' +
      '<div class="ecran co-ecran cache" id="co-fiche" aria-hidden="true"></div>';
    $('#app').addEventListener('click', clic);
    $('#app').addEventListener('input', calcChange);
    $('#app').addEventListener('change', calcChange);
    dessinerVues();
    etat.d = demo() ? null : lire(CLE_DONNEES, null);
    dessiner();
    actualiser();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { actualiser(); } });
    if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
  }

  function actualiser() {
    if (etat.charge) { return; }
    etat.charge = true; etat.erreur = '';
    dessinerListe();
    charger().then(function (d) { etat.d = d; }).catch(function (e) { etat.erreur = e.message || 'Connexion impossible'; })
      .then(function () { etat.charge = false; dessiner(); });
  }

  function dessiner() { dessinerListe(); if (etat.client >= 0) { dessinerFiche(); } }

  // ---------- Liste des clients ----------
  function resume(c) {
    // 06/12 : seules les séances datées comptent (un programme muscu non planifié dans la semaine n'est pas une séance prévue)
    var s = (c.seances || []).filter(function (x) { return !!x.date; }), faites = s.filter(function (x) { return x.statut === 'Fait'; }).length;
    var manquees = s.filter(function (x) { return x.statut === 'Manquée'; }).length;
    // 23/12 : % de retours reçus = séances avec retour (« Fait ») ÷ séances de la semaine déjà passées ; null si aucune
    var attendus = faites + manquees, pct = attendus ? Math.round(faites / attendus * 100) : null;
    var r = c.retours || [];
    var douleurs = r.filter(function (x) { return x.douleur; }).length;
    var dur = r.filter(function (x) { return Number(String(x.rpe).replace(',', '.')) >= 9; }).length;
    var fat = (c.charge || []).slice(-2).some(function (x) { return x.fatigue; });
    return { faites: faites, total: s.length, manquees: manquees, pct: pct, prochaine: prochaine(c, s), douleurs: douleurs, dur: dur, fatigue: fat, dernier: r[0] };
  }

  // Prochaine séance : envoyée par le script (semaine suivante comprise) ; sinon, d'après les séances de la semaine.
  function prochaine(c, s) {
    if (c.prochaine !== undefined) { return c.prochaine; }
    return s.filter(function (x) { return x.statut === 'Aujourd\'hui' || x.statut === 'À faire'; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })[0] || null;
  }

  function dessinerListe() {
    var d = etat.d, calc = etat.vue === 'calcul';
    $('#co-tete').innerHTML = '<header class="bandeau co-bandeau"><div class="ligne"><span>LA TREMPE APP</span><span>Vue coach</span></div>' +
      '<h1>' + (calc ? 'Calories' : 'Mes clients') + '</h1><div class="co-maj">' + (calc ? 'Calcul rapide, pour n’importe qui' : (etat.charge ? 'Mise à jour…' : (d && d.genereLe ? 'Mis à jour à ' + heure(d.genereLe) : ''))) + '</div>' +
      (calc ? '' : '<button type="button" class="co-actu press" data-co="actu" aria-label="Actualiser">' + ACTU + '</button>') + '</header>';
    var h = '';
    if (etat.erreur) { h += '<div class="co-erreur">' + esc(etat.erreur) + '</div>'; }
    if (!d) { h += '<div class="chargement">' + (etat.charge ? 'Chargement des classeurs…' : 'Aucune donnée.') + '</div>'; $('#co-clients').innerHTML = h; return; }
    (d.clients || []).forEach(function (c, i) {
      if (c.erreur) { h += '<div class="bloc"><b>' + esc(c.nom) + '</b><span class="co-erreur">' + esc(c.erreur) + '</span></div>'; return; }
      var r = resume(c), signaux = [];
      if (r.douleurs) { signaux.push('<span class="co-sig rouge">Douleur ×' + r.douleurs + '</span>'); }
      if (r.manquees) { signaux.push('<span class="co-sig rouge">Manquée ×' + r.manquees + '</span>'); }
      if (r.dur) { signaux.push('<span class="co-sig or">RPE 9-10 ×' + r.dur + '</span>'); }
      if (r.fatigue) { signaux.push('<span class="co-sig or">Fatigue !</span>'); }
      h += '<button type="button" class="co-client press" data-co="client" data-i="' + i + '">' +
        '<span class="co-c-tete"><span class="co-nom">' + esc(c.prenom || c.nom) + '</span><span class="etiquette ' + (c.variante === 'Muscu' ? 'muscu' : 'course') + '">' + esc(c.variante) + '</span></span>' +
        '<span class="co-c-chiffres"><span><b>' + r.faites + '/' + r.total + '</b> séances faites</span><span><b>' + (r.pct === null ? '–' : r.pct + ' %') + '</b> ' + (r.pct === null ? 'retours reçus' : 'de retours reçus') + '</span></span>' +
        '<span>' + (r.prochaine ? 'Prochaine séance : <b>' + esc(jour(r.prochaine.date)) + '</b> · ' + esc(r.prochaine.nom) : 'Aucune séance planifiée') + '</span>' +
        (r.dernier ? '<span class="doux">Dernier retour : ' + esc(jour(r.dernier.date)) + ' · ' + esc(r.dernier.nom) + '</span>' : '<span class="doux">Aucun retour sur 7 jours</span>') +
        (c.femme && c.phase ? '<span class="doux">Phase : ' + esc(c.phase) + '</span>' : '') +
        (c.bloc ? '<span class="doux">' + esc(texteBloc(c.bloc)) + '</span>' : '') +
        (signaux.length ? '<span class="co-sigs">' + signaux.join('') + '</span>' : '') +
        '<span class="co-fleche">' + DROITE + '</span></button>';
    });
    h += '<p class="doux co-pied">Consultation seulement : la programmation se fait dans les classeurs.</p>';
    $('#co-clients').innerHTML = h;
  }

  function dessinerVues() {
    $('#co-vues').innerHTML = [['clients', 'Mes clients'], ['calcul', 'Calories']].map(function (x) {
      return '<button type="button" role="tab" class="press' + (etat.vue === x[0] ? ' actif' : '') + '" aria-selected="' + (etat.vue === x[0]) + '" data-co="vue" data-v="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    $('#co-clients').classList.toggle('co-masque', etat.vue !== 'clients');
    $('#co-calc').classList.toggle('co-masque', etat.vue !== 'calcul');
    if (etat.vue === 'calcul' && !$('#co-calc').innerHTML) { dessinerCalc(); }
  }

  // ---------- Calculateur de calories (indépendant des clients, rien n'est écrit dans les classeurs) ----------
  // Mêmes formules et mêmes tableaux que l'onglet Macronutriments des classeurs.
  var CLE_CALC = 'trempe_coach_calcul';
  var NIVEAUX = [
    ['Sédentaire', 1.2, 'Travail de bureau, trajets en voiture, moins de 5 000 pas par jour, pas de sport.'],
    ['Légèrement actif', 1.375, '1 à 3 séances par semaine (2 footings de 30-45 min, 2 séances de muscu, yoga, vélo tranquille), ou métier debout (vente, enseignement, coiffure), 5 000 à 7 500 pas.'],
    ['Modérément actif', 1.55, '3 à 5 séances par semaine (course, muscu, natation, vélo, sport collectif), 7 500 à 10 000 pas.'],
    ['Très actif', 1.725, '6 à 7 séances par semaine, ou métier physique (bâtiment, manutention, soignant) avec 3 ou 4 séances, plus de 10 000 pas.'],
    ['Extrêmement actif', 1.9, '2 séances par jour (préparation Hyrox, triathlon ou marathon), ou métier très physique et sport tous les jours.']];
  var OBJECTIFS = [['Déficit 500 kcal', -500], ['Déficit 200 kcal', -200], ['Maintien', 0], ['Surplus 200 kcal', 200], ['Surplus 500 kcal', 500]];
  var CALC_DEFAUT = { sexe: 'Homme', age: null, taille: null, poids: null, mg: null, activite: 'Modérément actif', objectif: 'Maintien', proteines: 1.8, lipides: 1, glucides: null };
  var nombre = function (v) { var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? null : n; };
  var fr = function (v, dec) { return v === null || v === undefined || isNaN(v) ? '–' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); };
  var arrondi = function (v, dec) { var k = Math.pow(10, dec || 0); return Math.round(v * k) / k; };
  var calc = null;
  function calcReglages() {
    if (!calc) { calc = Object.assign({}, CALC_DEFAUT, lire(CLE_CALC, {})); }
    return calc;
  }

  function calcul(r) {
    var p = r.poids, t = r.taille, a = r.age, coef = null, ajust = 0;
    NIVEAUX.forEach(function (x) { if (x[0] === r.activite) { coef = x[1]; } });
    OBJECTIFS.forEach(function (x) { if (x[0] === r.objectif) { ajust = x[1]; } });
    var o = { coef: coef, ajust: ajust };
    o.mifflin = p !== null && t !== null && a !== null ? Math.round(10 * p + 6.25 * t - 5 * a + (r.sexe === 'Homme' ? 5 : -161)) : null;
    // Masse grasse estimée (facultative) : Katch-McArdle sur la masse maigre ; sinon Mifflin-St Jeor.
    var mg = r.mg !== null && r.mg !== undefined && r.mg > 0 && r.mg < 70 ? r.mg : null;
    o.katch = p !== null && mg !== null ? Math.round(370 + 21.6 * p * (1 - mg / 100)) : null;
    o.maigre = p !== null && mg !== null ? arrondi(p * (1 - mg / 100), 1) : null;
    o.basale = o.katch !== null ? o.katch : o.mifflin;
    o.maintien = o.basale !== null && coef !== null ? Math.round(coef * o.basale) : null;
    o.cibles = o.maintien !== null ? o.maintien + ajust : null;
    o.scenarios = OBJECTIFS.map(function (x) { return [x[0], o.maintien !== null ? o.maintien + x[1] : null]; });
    var g = function (k) { return p !== null && r[k] !== null ? Math.round(r[k] * p) : null; };
    o.gP = g('proteines'); o.gL = g('lipides'); o.gG = g('glucides');
    o.kP = o.gP !== null ? o.gP * 4 : null; o.kL = o.gL !== null ? o.gL * 9 : null; o.kG = o.gG !== null ? o.gG * 4 : null;
    var ks = [o.kP, o.kL, o.kG].filter(function (v) { return v !== null; });
    o.total = ks.length ? ks.reduce(function (s, v) { return s + v; }, 0) : null;
    var gs = [o.gP, o.gL, o.gG].filter(function (v) { return v !== null; });
    o.gTotal = gs.length ? gs.reduce(function (s, v) { return s + v; }, 0) : null;
    o.pct = function (k) { return k !== null && o.total ? Math.round(k / o.total * 100) : null; };
    o.ecart = o.total !== null && o.cibles !== null && o.kG !== null ? o.total - o.cibles : null;
    o.glucCible = o.cibles !== null && p && o.kP !== null && o.kL !== null ? arrondi(Math.max(0, (o.cibles - o.kP - o.kL) / 4) / p, 1) : null;
    o.fibres = o.total !== null ? Math.round(o.total / 1000 * 14) : null;
    o.eau = p !== null ? arrondi(p * 0.035, 1) : null;
    return o;
  }

  function dessinerCalc() {
    var r = calcReglages();
    var choix = function (champ, liste) {
      return '<select data-calc="' + champ + '">' + liste.map(function (x) { return '<option' + (x[0] === r[champ] ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join('') + '</select>';
    };
    var saisie = function (champ, pas, ph) { return '<input type="number" inputmode="decimal" step="' + pas + '" min="0" placeholder="' + ph + '" data-calc="' + champ + '" value="' + (r[champ] === null || r[champ] === undefined ? '' : r[champ]) + '">'; };
    $('#co-calc').innerHTML = '<section class="bloc"><h2 class="rubrique">La personne</h2><div class="co-calc-champs">' +
        '<label><span>Sexe</span>' + choix('sexe', [['Homme'], ['Femme']]) + '</label>' +
        '<label><span>Âge (ans)</span>' + saisie('age', '1', '30') + '</label>' +
        '<label><span>Taille (cm)</span>' + saisie('taille', '1', '175') + '</label>' +
        '<label><span>Poids (kg)</span>' + saisie('poids', '0.1', '70') + '</label>' +
        '<label><span>Masse grasse (%)</span>' + saisie('mg', '1', 'facultatif') + '</label>' +
      '</div></section>' +
      '<section class="bloc"><h2 class="rubrique">Niveau d’activité</h2><p class="doux co-note">Touche le niveau qui correspond à la personne.</p><div id="co-calc-niv"></div></section>' +
      '<section class="bloc"><h2 class="rubrique">Macros (g par kg de poids)</h2><div class="co-calc-champs trois">' +
        '<label><span>Protéines</span>' + saisie('proteines', '0.1', '1,8') + '</label>' +
        '<label><span>Lipides</span>' + saisie('lipides', '0.1', '1') + '</label>' +
        '<label><span>Glucides</span>' + saisie('glucides', '0.1', 'auto') + '</label>' +
      '</div><div class="co-calc-boutons"><button type="button" class="press" data-co="calc-gluc">Glucides pour coller à la cible</button>' +
        '<button type="button" class="press" data-co="calc-raz">Tout effacer</button></div></section>' +
      '<div id="co-calc-res"></div>' +
      '<p class="doux co-pied">Calcul rapide : rien n’est écrit dans les classeurs. Dépense basale : Mifflin-St Jeor (comme l’onglet Macronutriments) ; Katch-McArdle si la masse grasse estimée est saisie.</p>';
    calcResultats();
  }

  function calcResultats() {
    var r = calcReglages(), o = calcul(r), ec = o.ecart;
    $('#co-calc-niv').innerHTML = NIVEAUX.map(function (x) {
      var on = x[0] === r.activite, m = o.basale !== null ? Math.round(o.basale * x[1]) : null;
      return '<button type="button" class="co-calc-niv press' + (on ? ' actif' : '') + '" data-co="calc-niv" data-n="' + esc(x[0]) + '" aria-pressed="' + on + '">' +
        '<span class="co-calc-niv-tete"><b>' + (on ? '● ' : '○ ') + esc(x[0]) + '</b><span>' + (m !== null ? fr(m) + ' kcal' : '× ' + String(x[1]).replace('.', ',')) + '</span></span>' +
        '<span class="co-calc-niv-ex">' + esc(x[2]) + '</span></button>';
    }).join('');
    var ligne = function (nom, gkg, g, k) { return '<tr><th>' + nom + '</th><td>' + fr(gkg, 1) + '</td><td>' + fr(g) + '</td><td>' + fr(k) + '</td><td>' + (o.pct(k) === null ? '–' : o.pct(k) + ' %') + '</td></tr>'; };
    if (o.basale === null) { $('#co-calc-res').innerHTML = '<div class="vide">Renseigne l’âge, la taille et le poids (ou le poids et la masse grasse).</div>'; return; }
    $('#co-calc-res').innerHTML = '<section class="bloc"><h2 class="rubrique">Calories</h2>' +
      '<div class="co-calc-cible"><b>' + fr(o.cibles) + '</b><span>kcal / jour · ' + esc(r.objectif) + '</span></div>' +
      '<div class="co-puces">' + puce('Dépense basale · ' + (o.katch !== null ? 'Katch-McArdle' : 'Mifflin-St Jeor'), fr(o.basale) + ' kcal') +
        (o.katch !== null ? puce('Masse maigre', fr(o.maigre, 1) + ' kg') : '') + '</div>' +
        (o.katch !== null && o.mifflin !== null ? '<p class="doux co-note">Sans la masse grasse (Mifflin-St Jeor) : ' + fr(o.mifflin) + ' kcal.</p>' : '') +
        '<p class="doux co-note">Touche un objectif pour calculer les macros dessus.</p>' +
      '<table class="co-calc-tab"><tbody>' + o.scenarios.map(function (x) {
        return '<tr class="press' + (x[0] === r.objectif ? ' actif' : '') + '" data-co="calc-obj" data-o="' + esc(x[0]) + '" role="button" aria-pressed="' + (x[0] === r.objectif) + '"><th>' + (x[0] === r.objectif ? '● ' : '○ ') + esc(x[0]) + '</th><td>' + fr(x[1]) + ' kcal</td></tr>';
      }).join('') + '</tbody></table></section>' +
      '<section class="bloc"><h2 class="rubrique">Apports journaliers</h2><table class="co-calc-tab"><thead><tr><th></th><td>g/kg</td><td>g</td><td>kcal</td><td>%</td></tr></thead><tbody>' +
        ligne('Protéines', r.proteines, o.gP, o.kP) + ligne('Lipides', r.lipides, o.gL, o.kL) + ligne('Glucides', r.glucides, o.gG, o.kG) +
        '<tr class="total"><th>Total</th><td></td><td>' + fr(o.gTotal) + '</td><td>' + fr(o.total) + '</td><td>' + (o.total ? '100 %' : '–') + '</td></tr></tbody></table></section>' +
      '<section class="bloc"><h2 class="rubrique">Contrôle</h2><div class="co-puces">' +
        puce('Écart avec la cible', ec === null ? '–' : (ec > 0 ? '+' : '') + fr(ec) + ' kcal') +
        puce('Glucides pour la cible', fr(o.glucCible, 1) + ' g/kg') + puce('Fibres (repère)', fr(o.fibres) + ' g / jour') + puce('Eau (repère)', fr(o.eau, 1) + ' L / jour') + '</div>' +
        (ec !== null ? '<div class="co-ecart ' + (Math.abs(ec) <= 100 ? 'vert">Écart dans les ±100 kcal.' : 'rouge">Écart de plus de 100 kcal avec la cible.') + '</div>' : '') + '</section>';
  }

  function calcChange(e) {
    var el = e.target.closest('[data-calc]');
    if (!el || (e.type === 'change' && el.tagName !== 'SELECT')) { return; }   // un champ déjà traité à la frappe : pas de second dessin (il volerait le clic suivant)
    var r = calcReglages(), k = el.getAttribute('data-calc');
    r[k] = el.tagName === 'SELECT' ? el.value : nombre(el.value);
    ecrire(CLE_CALC, r);
    calcResultats();
  }

  // ---------- Fiche d'un client ----------
  // 20/12 : blocs de 4 semaines (« Bloc 2 · semaine 3/4 · grosse semaine »)
  function texteBloc(b) {
    var t = { montee: 'montée', grosse: 'grosse semaine', allegee: 'semaine allégée' }[b.type] || '';
    return 'Bloc ' + b.numero + ' · semaine ' + b.semaine + '/' + (b.nb || 4) + (t ? ' · ' + t : '');
  }
  function dessinerFiche() {
    var c = etat.d && etat.d.clients[etat.client];
    if (!c) { return; }
    var o = etat.onglet;
    var h = '<header class="co-fiche-tete"><button type="button" class="co-retour press" data-co="fermer" aria-label="Retour">' + GAUCHE + '</button>' +
      '<div><div class="co-nom">' + esc(c.prenom || c.nom) + '</div><div class="doux">' + esc(c.variante) + (c.semaine ? ' · ' + esc(c.semaine) : '') + (c.femme && c.phase ? ' · ' + esc(c.phase) : '') + (c.bloc ? ' · ' + esc(texteBloc(c.bloc)) : '') + '</div></div>' + boutonApercu(c) + '</header>' +
      '<div class="co-onglets" role="tablist">' +
      [['retours', 'Retours 7 j'], ['semaine', 'Semaine'], ['graphiques', 'Graphiques']].map(function (x) {
        return '<button type="button" role="tab" class="press' + (o === x[0] ? ' actif' : '') + '" aria-selected="' + (o === x[0]) + '" data-co="onglet" data-o="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div><div class="contenu">';
    if (o === 'retours') { h += vueRetours(c); }
    if (o === 'semaine') { h += vueSemaine(c); }
    if (o === 'graphiques') { h += vueGraphiques(c); }
    $('#co-fiche').innerHTML = h + '</div>';
  }

  // Bouton « Voir son appli » : ouvre l'appli du client en aperçu (consultation seulement, voir apercu.js).
  function boutonApercu(c) {
    if (!c.code && !demo()) { return ''; }
    return '<button type="button" class="co-apercu press" data-co="apercu" aria-label="Voir l’appli de ' + esc(c.prenom || c.nom) + '">' + OEIL + '<span>Voir son appli</span></button>';
  }
  function ouvrirApercu(c) {
    if (!c) { return; }
    var p = { code: c.code || 'demo', prenom: c.prenom || c.nom || '' };
    if (demo()) { p.demo = true; }
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('apercu_') === 0) { localStorage.removeItem(k); } }
      sessionStorage.setItem('trempe_apercu', JSON.stringify(p));
    } catch (e) { return; }
    var profil = /muscu/i.test(c.variante) ? 'muscu' : (/course/i.test(c.variante) ? 'course' : 'mixte');
    location.replace(location.pathname + (demo() ? '?demo=1&profil=' + profil : ''));
  }

  function puce(lib, val) { return val === '' || val === null || val === undefined ? '' : '<span class="co-puce"><small>' + lib + '</small>' + esc(val) + '</span>'; }

  function vueRetours(c) {
    var r = c.retours || [];
    if (!r.length) { return '<div class="vide">Aucun retour sur les 7 derniers jours.</div>'; }
    return r.map(function (x) {
      var muscu = /muscu/i.test(x.type);
      return '<article class="bloc co-retour-c">' +
        '<div class="co-r-tete"><span class="etiquette ' + (muscu ? 'muscu' : 'course') + '">' + esc(jour(x.date)) + '</span>' + (x.objectif ? '<span class="co-obj' + (/^non/i.test(x.objectif) ? ' non' : '') + '">Objectif : ' + esc(x.objectif) + '</span>' : '') + '</div>' +
        '<div class="co-r-nom">' + esc(x.nom || 'Séance') + '</div>' +
        (x.prevue && !/^autre/i.test(x.prevue) ? '<div class="doux">Prévue : ' + esc(x.prevue) + '</div>' : (x.prevue ? '<div class="doux">Séance non prévue</div>' : '')) +
        '<div class="co-puces">' + puce('Durée', x.duree ? x.duree + ' min' : '') + puce('RPE', x.rpe) + puce('Sommeil', x.sommeil) +
          puce('Distance', x.distance ? x.distance + ' km' : '') + puce('D+', x.dplus ? x.dplus + ' m' : '') +
          puce('FC moy.', x.fcMoy) + puce('FC max', x.fcMax) + '</div>' +
        (x.douleur ? '<div class="co-douleur">Douleur' + (x.ou ? ' : ' + esc(x.ou) : '') + (x.intensite ? ' (' + esc(x.intensite) + '/10)' : '') + '</div>' : '') +
        (x.commentaire ? '<p class="co-com">' + esc(x.commentaire) + '</p>' : '') +
        '</article>';
    }).join('');
  }

  function vueSemaine(c) {
    var s = c.seances || [];
    if (!s.length) { return '<div class="vide">Pas de séance programmée cette semaine.</div>'; }
    return s.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).map(function (x) {
      var st = x.statut || '', cls = st === 'Fait' ? 'fait' : (st === 'Manquée' ? 'manquee' : (st === "Aujourd'hui" ? 'auj' : ''));
      var corps = '';
      if (x.type === 'course') {
        corps = (x.zone ? '<div class="doux">' + esc(x.zone) + (x.cible ? ' · ' + esc(x.cible) : '') + '</div>' : '') +
          (x.contenu ? '<div class="co-txt">' + esc(x.contenu) + '</div>' : '');
      } else {
        corps = '<ul class="co-exos">' + (x.exercices || []).map(function (e) {
          return '<li' + (e.fait ? ' class="ok"' : '') + '><span>' + esc(e.exercice) + '</span><span class="doux">' + esc([e.volume, e.charge ? e.charge + ' kg' : ''].filter(String).join(' · ')) + '</span></li>';
        }).join('') + '</ul>';
      }
      return '<article class="bloc"><div class="co-r-tete"><span class="etiquette ' + (x.type === 'course' ? 'course' : 'muscu') + '">' + esc(x.date ? jour(x.date) : 'Semaine') + '</span>' +
        '<span class="co-statut ' + cls + '">' + esc(st) + '</span></div><div class="co-r-nom">' + esc(x.nom) + '</div>' + corps + '</article>';
    }).join('');
  }

  // ---------- Graphiques ----------
  function vueGraphiques(c) {
    var h = '<section class="bloc"><h2 class="rubrique">Charge d’entraînement</h2>' + graphCharge(c.charge || []) + '</section>';
    if (c.variante !== 'Muscu') { h += '<section class="bloc"><h2 class="rubrique">Tests course (2,4 km)</h2>' + graphTests(c.tests) + '</section>'; }
    return h;
  }

  function graphCharge(l) {
    if (!l.length) { return '<div class="vide">Pas encore de charge calculée.</div>'; }
    var W = 340, H = 200, g = 30, dr = 30, b = 34, t = 10, n = l.length, pas = (W - g - dr) / n;
    var max = 1, maxJ = 1;
    l.forEach(function (x) {
      max = Math.max(max, (x.endurance || 0) + (x.muscu || 0), x.prevue || 0);
      maxJ = Math.max(maxJ, x.aigue || 0, x.chronique || 0);
    });
    var yb = function (v) { return t + (H - t - b) * (1 - v / max); };
    var yl = function (v) { return t + (H - t - b) * (1 - v / maxJ); };
    var s = '<svg class="co-graph" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Charge par semaine">';
    [0, .5, 1].forEach(function (k) {
      var y = yb(max * k);
      s += '<line x1="' + g + '" x2="' + (W - dr) + '" y1="' + y + '" y2="' + y + '" class="grille"/><text x="' + (g - 4) + '" y="' + (y + 3) + '" text-anchor="end">' + Math.round(max * k) + '</text>';
      s += '<text x="' + (W - dr + 4) + '" y="' + (yl(maxJ * k) + 3) + '" class="droite">' + Math.round(maxJ * k) + '</text>';
    });
    var pa = [], pc = [];
    l.forEach(function (x, i) {
      var x0 = g + i * pas + pas * .18, w = pas * .64, e = x.endurance || 0, m = x.muscu || 0;
      if (x.prevue && !e && !m) { s += '<rect x="' + x0 + '" y="' + yb(x.prevue) + '" width="' + w + '" height="' + (yb(0) - yb(x.prevue)) + '" class="prevue"/>'; }
      if (e) { s += '<rect x="' + x0 + '" y="' + yb(e) + '" width="' + w + '" height="' + (yb(0) - yb(e)) + '" class="endu"/>'; }
      if (m) { s += '<rect x="' + x0 + '" y="' + yb(e + m) + '" width="' + w + '" height="' + (yb(e) - yb(e + m)) + '" class="mus"/>'; }
      var cx = g + i * pas + pas / 2;
      if (x.aigue !== null && x.aigue !== undefined) { pa.push(cx + ',' + yl(x.aigue)); }
      if (x.chronique !== null && x.chronique !== undefined) { pc.push(cx + ',' + yl(x.chronique)); }
      if (i % Math.ceil(n / 7) === 0 || i === n - 1) { s += '<text x="' + cx + '" y="' + (H - b + 14) + '" text-anchor="middle">' + esc(x.semaine) + '</text>'; }
      if (x.douleur) { s += '<circle cx="' + cx + '" cy="' + (H - b + 24) + '" r="4" class="pt-douleur"/>'; }
      if (x.fatigue) { s += '<text x="' + cx + '" y="' + (yb(e + m) - 4) + '" text-anchor="middle" class="fatigue">!</text>'; }
    });
    if (pa.length > 1) { s += '<polyline points="' + pa.join(' ') + '" class="aigue"/>'; }
    if (pc.length > 1) { s += '<polyline points="' + pc.join(' ') + '" class="chronique"/>'; }
    s += '</svg>';
    return s + '<div class="co-legende"><span><i class="endu"></i>Endurance</span><span><i class="mus"></i>Musculation</span>' +
      (pa.length > 1 ? '<span><i class="l-aigue"></i>Aiguë 7 j</span><span><i class="l-chron"></i>Chronique 28 j</span>' : '') +
      '<span><i class="rond"></i>Douleur</span><span><b class="fatigue">!</b> Fatigue</span></div>' +
      (pa.length > 1 ? '<p class="doux co-note">Barres : charge de la semaine (durée × RPE, échelle de gauche). Courbes : charge par jour (échelle de droite).</p>' : '');
  }

  function graphTests(t) {
    if (!t || !t.lignes || !t.lignes.length) { return '<div class="vide">Aucun test enregistré.</div>'; }
    var ci = function (re) { for (var j = 0; j < t.titres.length; j++) { if (re.test(t.titres[j])) { return j; } } return -1; };
    var cD = ci(/^Date/i), cV = ci(/^VMA/i), cT = ci(/^Temps/i), cE = ci(/^Écart/i), cP = ci(/^Phase/i),
        cFm = ci(/^FC moy/i), cFx = ci(/^FC max/i), cC = ci(/^Commentaire/i), cR = ci(/^RPE/i);
    var val = function (l, j) { return j >= 0 ? l[j] : ''; };
    var pts = t.lignes.slice().reverse().map(function (l) { return { d: val(l, cD).slice(0, 5), v: parseFloat(String(val(l, cV)).replace(',', '.')) }; })
      .filter(function (p) { return !isNaN(p.v); });
    var s = '';
    if (pts.length) {
      var W = 340, H = 150, g = 34, b = 26, t0 = 12, min = 10, max = 20;
      pts.forEach(function (p) { min = Math.min(min, Math.floor(p.v - 1)); max = Math.max(max, Math.ceil(p.v + 1)); });
      var pas = pts.length > 1 ? (W - g - 20) / (pts.length - 1) : 0;
      var y = function (v) { return t0 + (H - t0 - b) * (1 - (v - min) / (max - min)); };
      var x = function (i) { return pts.length > 1 ? g + i * pas : (W + g) / 2; };
      s = '<svg class="co-graph" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="VMA par test">';
      [min, max].forEach(function (v) { s += '<line x1="' + g + '" x2="' + (W - 10) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grille"/><text x="' + (g - 6) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>'; });
      if (pts.length > 1) { s += '<polyline points="' + pts.map(function (p, i) { return x(i) + ',' + y(p.v); }).join(' ') + '" class="vma"/>'; }
      pts.forEach(function (p, i) {
        s += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="5" class="pt-vma"/><text x="' + x(i) + '" y="' + (y(p.v) - 9) + '" text-anchor="middle" class="etq">' + String(p.v).replace('.', ',') + '</text>' +
          '<text x="' + x(i) + '" y="' + (H - b + 15) + '" text-anchor="middle">' + esc(p.d) + '</text>';
      });
      s += '</svg><p class="doux co-note">VMA estimée en km/h (échelle fixe de 10 à 20).</p>';
    }
    s += t.lignes.map(function (l) {
      var ecart = val(l, cE), cls = /rapide/.test(ecart) ? ' vert' : (/lent/.test(ecart) ? ' rouge' : '');
      var ph = val(l, cP), clsPh = /^Règles/.test(ph) ? 'regles' : /^Folliculaire/.test(ph) ? 'foll' : /^Ovulation/.test(ph) ? 'ovul' : /^Lutéale/.test(ph) ? 'lut' : '';
      return '<div class="co-test"><div class="co-r-tete"><b>' + esc(val(l, cD)) + '</b><span class="co-test-temps">' + esc(val(l, cT)) + '</span></div>' +
        (ecart ? '<div class="co-ecart' + cls + '">' + esc(ecart) + '</div>' : '') +
        '<div class="co-puces">' + puce('VMA', val(l, cV)) + puce('FC moy.', val(l, cFm)) + puce('FC max', val(l, cFx)) + puce('RPE', val(l, cR)) + '</div>' +
        (ph ? '<span class="co-phase ' + clsPh + '">' + esc(ph) + '</span>' : '') +
        (val(l, cC) ? '<p class="co-com">' + esc(val(l, cC)) + '</p>' : '') + '</div>';
    }).join('');
    return s;
  }

  // ---------- Gestes ----------
  function clic(e) {
    var b = e.target.closest('[data-co]');
    if (!b) { return; }
    var a = b.getAttribute('data-co');
    if (a === 'actu') { actualiser(); }
    if (a === 'client') {
      etat.client = Number(b.getAttribute('data-i')); etat.onglet = 'retours';
      dessinerFiche();
      var f = $('#co-fiche'); f.scrollTop = 0; f.classList.remove('cache'); f.classList.add('dessus'); f.setAttribute('aria-hidden', 'false');
      $('#co-liste').classList.add('fond');
      history.pushState({ coFiche: 1 }, '');
    }
    if (a === 'fermer') { history.back(); }
    if (a === 'apercu') { ouvrirApercu(etat.d && etat.d.clients[etat.client]); }
    if (a === 'vue') { etat.vue = b.getAttribute('data-v'); dessinerListe(); dessinerVues(); $('#co-liste').scrollTop = 0; }
    if (a === 'calc-gluc') { var o = calcul(calcReglages()); if (o.glucCible !== null) { calc.glucides = o.glucCible; ecrire(CLE_CALC, calc); dessinerCalc(); } }
    if (a === 'calc-niv') { calcReglages().activite = b.getAttribute('data-n'); ecrire(CLE_CALC, calc); calcResultats(); }
    if (a === 'calc-obj') { calcReglages().objectif = b.getAttribute('data-o'); ecrire(CLE_CALC, calc); calcResultats(); }
    if (a === 'calc-raz') { calc = Object.assign({}, CALC_DEFAUT); ecrire(CLE_CALC, calc); dessinerCalc(); }
    if (a === 'onglet') { etat.onglet = b.getAttribute('data-o'); dessinerFiche(); $('#co-fiche').scrollTop = 0; }
  }
  window.addEventListener('popstate', function () {
    if (etat.client < 0) { return; }
    etat.client = -1;
    var f = $('#co-fiche'); f.classList.add('cache'); f.classList.remove('dessus'); f.setAttribute('aria-hidden', 'true');
    $('#co-liste').classList.remove('fond');
  });

  function heure(iso) { var d = new Date(iso); return isNaN(d) ? '' : String(d.getHours()).padStart(2, '0') + ' h ' + String(d.getMinutes()).padStart(2, '0'); }

  // ---------- Démo (données fictives) ----------
  function donneesDemo() {
    var auj = new Date(), iso = function (k) { var d = new Date(auj); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var sem = function (k) { var d = new Date(auj); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7 * k); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
    var charge = function (endu, mus) {
      return endu.map(function (e, i) { var k = i - endu.length + 1; return { semaine: sem(k), endurance: e, muscu: mus[i], aigue: Math.round((e + mus[i]) / 7 * (0.9 + i * 0.03)), chronique: Math.round((e + mus[i]) / 7 * 0.95), prevue: null, douleur: i === 3, fatigue: i === endu.length - 1 }; });
    };
    return {
      ok: true, genereLe: new Date().toISOString(),
      clients: [
        { nom: 'Client Course', prenom: 'Client Course', variante: 'Course', femme: true, phase: 'Lutéale', semaine: 'Semaine du ' + sem(0),
          seances: [{ date: iso(-2), nom: 'Endurance fondamentale', type: 'course', statut: 'Fait', zone: 'Z2 – Endurance fondamentale', cible: '135 – 149 bpm', contenu: '45 min en aisance respiratoire' },
            { date: iso(0), nom: 'Test contre-la-montre', type: 'course', statut: "Aujourd'hui", zone: 'Mixte', cible: '', contenu: '2,4 km le plus vite possible' },
            { date: iso(2), nom: 'Seuil', type: 'course', statut: 'À faire', zone: 'Z4 – Seuil', cible: '163 – 171 bpm · 4:59 – 4:37 /km', contenu: '3 × 10 min en Z4, récupération 2 min' }],
          retours: [{ date: iso(0), nom: 'Test contre-la-montre', prevue: 'Test contre-la-montre', type: 'Course', duree: '11', rpe: '10', sommeil: '6', douleur: false, distance: '2.4', dplus: '0', fcMoy: '188', fcMax: '191', objectif: 'Oui', commentaire: '' },
            { date: iso(-2), nom: 'Endurance fondamentale', prevue: 'Endurance fondamentale', type: 'Course', duree: '30', rpe: '1', sommeil: '6', douleur: true, ou: 'Genou gauche', intensite: '2', distance: '4.09', dplus: '16', fcMoy: '139', fcMax: '145', objectif: 'Oui', commentaire: 'Malade la veille' }],
          charge: charge([0, 240, 270, 667, 190, 730, 360], [0, 0, 0, 0, 0, 0, 0]),
          tests: { titres: ['Date du test', 'Temps', 'Écart avec le test précédent', 'VMA (km/h)', 'VO2max (ml/kg/min)', 'FC moyenne (retour)', 'FC max (bpm)', 'RPE', 'Sommeil', 'Phase du cycle', 'Commentaire'],
            lignes: [['26/11/2026', '11:01', '+20 s (plus lent)', '13,5', '47,3', '188', '191', '10', '6', 'Lutéale (J22, estimée)', ''], ['14/10/2026', '10:41', '1er test', '13,9', '48,7', '178', '193', '10', '7', 'Folliculaire', 'Partie rapide seulement']] } },
        { nom: 'Client Mixte', prenom: 'Client Mixte', variante: 'Mixte', femme: false, phase: '', semaine: 'Semaine du ' + sem(0),
          seances: [{ date: iso(-1), nom: 'Poids mobilité', type: 'muscu', statut: 'Manquée', exercices: [{ exercice: 'Squat bulgare', volume: '4 × 8', charge: '12', fait: false }, { exercice: 'RDL haltère', volume: '4 × 12', charge: '18', fait: false }] },
            { date: iso(1), nom: 'Endurance fondamentale', type: 'course', statut: 'À faire', zone: 'Z2 – Endurance fondamentale', cible: '132 – 145 bpm', contenu: '50 min' }],
          retours: [{ date: iso(-3), nom: 'Endurance fondamentale', prevue: 'Endurance fondamentale', type: 'Course à pied', duree: '90', rpe: '7', sommeil: '6', douleur: false, distance: '13.06', dplus: '76', fcMoy: '159', fcMax: '189', objectif: 'Oui', commentaire: 'Constant sur le fractionné' }],
          charge: charge([755, 117, 194, 500, 465, 730, 360], [751, 490, 1210, 1025, 1480, 600, 0]),
          tests: { titres: ['Date du test', 'Temps', 'Écart avec le test précédent', 'VMA (km/h)', 'Phase du cycle', 'Commentaire'], lignes: [['25/11/2026', '10:56', '+3 s (plus lent)', '13,6', '', 'Terrain en légère montée'], ['17/10/2026', '10:53', '1er test', '13,7', '', '']] } },
        { nom: 'Client Muscu', prenom: 'Client Muscu', variante: 'Muscu', femme: false, phase: '', semaine: 'Semaine du ' + sem(0),
          bloc: { numero: 2, semaine: 3, nb: 4, type: 'grosse', prochaine: { numero: 2, semaine: 4, type: 'allegee' } },
          seances: [{ date: iso(-1), nom: 'Haut du corps 1', type: 'muscu', statut: 'Fait', exercices: [{ exercice: 'Développé couché', volume: '4 × 8', charge: '60', fait: true }, { exercice: 'Tractions', volume: '4 × max', charge: '', fait: true }] }],
          prochaine: { date: iso(5), nom: 'Bas du corps 1', type: 'muscu' },
          retours: [{ date: iso(0), nom: 'Rattrapage', prevue: 'Rattrapage', type: 'Musculation', duree: '65', rpe: '6', sommeil: '6', douleur: true, ou: 'Bas du dos', intensite: '6', objectif: '', commentaire: '' }],
          charge: charge([0, 0, 0, 0, 0, 0, 0], [420, 455, 390, 480, 455, 520, 390]), tests: null }
      ]
    };
  }

  window.TrempeCoach = {
    actif: function () {
      if (window.TrempeApercu) { return false; }   // aperçu de l'appli d'un client
      if (demo() || /[?&]coach=[A-Za-z0-9_-]{20,}/.test(location.search)) { return true; }
      if (/[?&](code|demo)=/.test(location.search)) { return false; }   // lien d'un client ou démo client : mode client
      return !!lire(CLE_CODE, '');
    },
    demarrer: demarrer
  };
})();
