// Mannequin de la carte des douleurs (28/12) : dessin et zones, communs à « Mon retour » (client) et à la vue coach.
// Un point = { v: 'face' ou 'dos', x, y } dans un cadre de 240 × 410. La gauche et la droite sont celles du client.
window.TrempeCorps = (function () {
  var ZONES = {
    face: [
      ['Tête', 120, 25], ['Cou', 120, 60], ['Poitrine', 120, 98],
      ['Ventre', 120, 145], ['Bas-ventre', 120, 185], ['Épaule droite', 76, 88],
      ['Épaule gauche', 164, 88], ['Bras droit', 69, 120], ['Bras gauche', 171, 120],
      ['Coude droit', 61, 150], ['Coude gauche', 179, 150], ['Avant-bras droit', 55, 178],
      ['Avant-bras gauche', 185, 178], ['Main droite', 49, 206], ['Main gauche', 191, 206],
      ['Pectoral droit', 97, 98], ['Pectoral gauche', 143, 98], ['Flanc droit', 92, 155],
      ['Flanc gauche', 148, 155], ['Hanche droite', 90, 200], ['Hanche gauche', 150, 200],
      ['Aine droite', 107, 210], ['Aine gauche', 133, 210], ['Cuisse droite', 98, 252],
      ['Cuisse gauche', 142, 252], ['Genou droit', 97, 300], ['Genou gauche', 143, 300],
      ['Tibia droit', 96, 342], ['Tibia gauche', 144, 342], ['Cheville droite', 95, 376],
      ['Cheville gauche', 145, 376], ['Pied droit', 88, 398], ['Pied gauche', 152, 398]
    ],
    dos: [
      ['Arrière de la tête', 120, 25], ['Nuque', 120, 60], ['Haut du dos', 120, 92],
      ['Milieu du dos', 120, 132], ['Bas du dos', 120, 178], ['Épaule gauche', 76, 88],
      ['Épaule droite', 164, 88], ['Bras gauche', 69, 120], ['Bras droit', 171, 120],
      ['Coude gauche', 61, 150], ['Coude droit', 179, 150], ['Avant-bras gauche', 55, 178],
      ['Avant-bras droit', 185, 178], ['Main gauche', 49, 206], ['Main droite', 191, 206],
      ['Omoplate gauche', 98, 104], ['Omoplate droite', 142, 104], ['Flanc gauche', 90, 155],
      ['Flanc droit', 150, 155], ['Fessier gauche', 100, 212], ['Fessier droit', 140, 212],
      ['Ischio-jambier gauche', 98, 257], ['Ischio-jambier droit', 142, 257], ['Arrière du genou gauche', 97, 300],
      ['Arrière du genou droit', 143, 300], ['Mollet gauche', 96, 336], ['Mollet droit', 144, 336],
      ['Tendon d’Achille gauche', 96, 374], ['Tendon d’Achille droit', 144, 374], ['Talon gauche', 90, 398],
      ['Talon droit', 150, 398]
    ]
  };
  var DESSIN = '<g fill="#DDD3BF" stroke="#DDD3BF" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="120" cy="30" rx="19" ry="24" stroke="none"/><path d="M109 46h22v26h-22z" stroke="none"/><path d="M74 82Q98 76 110 66L130 66Q142 76 166 82L158 146Q153 172 162 214L78 214Q87 172 82 146Z" stroke-width="6"/><path d="M75 92L61 150L49 206" fill="none" stroke-width="22"/><path d="M165 92L179 150L191 206" fill="none" stroke-width="22"/><path d="M99 214L97 300" fill="none" stroke-width="37"/><path d="M141 214L143 300" fill="none" stroke-width="37"/><path d="M97 300L96 384" fill="none" stroke-width="26"/><path d="M143 300L144 384" fill="none" stroke-width="26"/><path d="M94 392L86 398" fill="none" stroke-width="16"/><path d="M146 392L154 398" fill="none" stroke-width="16"/></g>';
  function norme(t) { return String(t || '').toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').trim(); }

  /** Nom de la zone la plus proche de l'endroit touché. */
  function zone(v, x, y) {
    var n = '', m = 1e9;
    (ZONES[v] || []).forEach(function (z) { var e = Math.pow(z[1] - x, 2) + Math.pow(z[2] - y, 2); if (e < m) { m = e; n = z[0]; } });
    return n;
  }
  function noms(pts) { return pts.map(function (p) { return zone(p.v, p.x, p.y); }).filter(function (n, i, l) { return l.indexOf(n) === i; }); }
  /** Points <-> texte de la colonne « Endroit exact » : « face 137,306 · dos 116,172 ». */
  function texte(pts) { return pts.map(function (p) { return p.v + ' ' + Math.round(p.x) + ',' + Math.round(p.y); }).join(' · '); }
  function lire(t) {
    var out = [], re = /(face|dos) (\d{1,3}),(\d{1,3})/g, m;
    while ((m = re.exec(String(t || '')))) { out.push({ v: m[1], x: +m[2], y: +m[3] }); }
    return out;
  }
  /** Zones reconnues dans un « Où ? », même écrit à la main (« bas du dos ») ; tableau vide si rien n'est reconnu. */
  function zones(ou) {
    var out = [];
    String(ou || '').split(/[,;\/+]| et /).forEach(function (bout) {
      var b = norme(bout), trouve = /lombaire/.test(b) ? 'Bas du dos' : '';
      ['face', 'dos'].forEach(function (v) { ZONES[v].forEach(function (z) { if (b.indexOf(norme(z[0])) >= 0 && z[0].length > trouve.length) { trouve = z[0]; } }); });
      if (trouve && out.indexOf(trouve) < 0) { out.push(trouve); }
    });
    return out;
  }
  function centre(nom) {
    var r = null;
    ['face', 'dos'].forEach(function (v) { ZONES[v].forEach(function (z) { if (!r && z[0] === nom) { r = { v: v, x: z[1], y: z[2] }; } }); });
    return r;
  }
  /** Le corps vu de face ou de dos ; attr : attributs du svg ; creux = cercles vides (zone connue, endroit exact inconnu). */
  function svg(v, pts, rayon, attr, creux) {
    var rond = function (p, plein) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + rayon + '" fill="#C8102E" fill-opacity="' + (plein ? '.8' : '0') + '" stroke="' + (plein ? '#fff' : '#C8102E') + '" stroke-width="' + (plein ? 1.2 : 2) + '"/>';
    };
    var ici = function (p) { return p.v === v; };
    return '<svg viewBox="0 0 240 410" ' + (attr || '') + '>' + DESSIN + (creux || []).filter(ici).map(function (p) { return rond(p, false); }).join('') +
      pts.filter(ici).map(function (p) { return rond(p, true); }).join('') + '</svg>';
  }
  return { ZONES: ZONES, zone: zone, noms: noms, texte: texte, lire: lire, zones: zones, centre: centre, svg: svg };
})();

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

  var etat = { d: null, client: -1, onglet: 'fiche', semaineFiche: -1, charge: false, erreur: '', vue: 'clients' };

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
      '<div class="co-onglets" role="tablist" id="co-vues"></div><div class="contenu" id="co-clients"></div><div class="contenu co-masque" id="co-calc"></div><div class="contenu co-masque" id="co-prog"></div></div>' +
      '<div class="ecran co-ecran cache" id="co-fiche" aria-hidden="true"></div>';
    $('#app').addEventListener('click', clic);
    $('#app').addEventListener('input', calcChange);
    $('#app').addEventListener('input', function (ev) { if (ev.target.id === 'bi-phrase' && etat.bilan) { etat.bilan.phrase = ev.target.value; dessinerBilan(); } });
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
    return { faites: faites, total: s.length, manquees: manquees, pct: pct, prochaine: prochaine(c, s), douleurs: douleurs, dur: dur, fatigue: fat };
  }

  // Prochaine séance : envoyée par le script (semaine suivante comprise) ; sinon, d'après les séances de la semaine.
  function prochaine(c, s) {
    if (c.prochaine !== undefined) { return c.prochaine; }
    return s.filter(function (x) { return x.statut === 'Aujourd\'hui' || x.statut === 'À faire'; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; })[0] || null;
  }

  function dessinerListe() {
    var d = etat.d, calc = etat.vue !== 'clients', prog = etat.vue === 'programme';   // calc : onglet sans clients
    $('#co-tete').innerHTML = '<header class="bandeau co-bandeau"><div class="ligne"><span>LA TREMPE APP</span><span>Vue coach</span></div>' +
      '<h1>' + (prog ? 'Programme' : calc ? 'Calories' : 'Mes clients') + '</h1><div class="co-maj">' + (prog ? 'Volume de course par semaine' : calc ? 'Calcul rapide, pour n’importe qui' : (etat.charge ? 'Mise à jour…' : (d && d.genereLe ? 'Mis à jour à ' + heure(d.genereLe) : ''))) + '</div>' +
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
        (c.femme && c.phase ? '<span class="doux">Phase : ' + esc(c.phase) + '</span>' : '') +
        (c.bloc ? '<span class="doux">' + esc(texteBloc(c.bloc)) + '</span>' : '') +
        (signaux.length ? '<span class="co-sigs">' + signaux.join('') + '</span>' : '') +
        '<span class="co-fleche">' + DROITE + '</span></button>';
    });
    h += '<p class="doux co-pied">Consultation seulement : la programmation se fait dans les classeurs.</p>';
    $('#co-clients').innerHTML = h;
  }

  function dessinerVues() {
    $('#co-vues').innerHTML = [['clients', 'Mes clients'], ['calcul', 'Calories'], ['programme', 'Programme']].map(function (x) {
      return '<button type="button" role="tab" class="press' + (etat.vue === x[0] ? ' actif' : '') + '" aria-selected="' + (etat.vue === x[0]) + '" data-co="vue" data-v="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    $('#co-clients').classList.toggle('co-masque', etat.vue !== 'clients');
    $('#co-calc').classList.toggle('co-masque', etat.vue !== 'calcul');
    if (etat.vue === 'calcul' && !$('#co-calc').innerHTML) { dessinerCalc(); }
    $('#co-prog').classList.toggle('co-masque', etat.vue !== 'programme');
    if (etat.vue === 'programme' && !$('#co-prog').innerHTML) { window.TrempeProgramme.demarrer($('#co-prog'), { url: CFG.urlScript, code: code, demo: demo(), mail: true }); }   // 29/12 : js/programme.js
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
  // 20/12 : blocs de 3 ou 4 semaines (« Bloc 2 · semaine 3/4 · grosse semaine »)
  function texteBloc(b) {
    var t = { montee: 'montée', grosse: 'grosse semaine', allegee: 'semaine allégée', travail: 'travail', repos: 'repos', test: 'test', coupure: 'coupure', competition: 'compétition' }[b.type] || '';
    return 'Bloc ' + b.numero + ' · semaine ' + b.semaine + '/' + (b.nb || 4) + (t ? ' · ' + t : '');
  }
  function dessinerFiche() {
    var c = etat.d && etat.d.clients[etat.client];
    if (!c) { return; }
    var o = etat.onglet;
    var h = '<header class="co-fiche-tete"><button type="button" class="co-retour press" data-co="fermer" aria-label="Retour">' + GAUCHE + '</button>' +
      '<div><div class="co-nom">' + esc(c.prenom || c.nom) + '</div><div class="doux">' + esc(c.variante) + (c.semaine ? ' · ' + esc(c.semaine) : '') + (c.femme && c.phase ? ' · ' + esc(c.phase) : '') + (c.bloc ? ' · ' + esc(texteBloc(c.bloc)) : '') + '</div></div>' + boutonApercu(c) + '</header>' +
      '<div class="co-onglets" role="tablist">' +
      [['fiche', '30 secondes'], ['retours', 'Retours 7 j'], ['semaine', 'Semaine'], ['graphiques', 'Graphiques']].map(function (x) {
        return '<button type="button" role="tab" class="press' + (o === x[0] ? ' actif' : '') + '" aria-selected="' + (o === x[0]) + '" data-co="onglet" data-o="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div><div class="contenu">';
    if (o === 'fiche') { h += etat.vueBilan && c.bilan ? vueBilan(c) : etat.douleurs && c.douleurs && c.douleurs.fois.length ? vueDouleurs(c) : vueFiche(c); }
    if (o === 'retours') { h += vueRetours(c); }
    if (o === 'semaine') { h += vueSemaine(c); }
    if (o === 'graphiques') { h += vueGraphiques(c); }
    $('#co-fiche').innerHTML = h + '</div>';
    dessinerBilan();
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

  // ---------- « 30 secondes » (28/12) : ce que le coach regarde avant de programmer. Aucune proposition. ----------
  // Du jeudi au dimanche : semaine en cours ; du lundi au mercredi : semaine passée (les coches repartent de zéro le lundi).
  function semaineFiche() {
    if (etat.semaineFiche >= 0) { return etat.semaineFiche; }
    var j = new Date().getDay();
    return j === 0 || j >= 4 ? 0 : 1;
  }
  function jjmm(iso, plus) { var d = dateIso(iso); if (!d) { return ''; } d.setDate(d.getDate() + (plus || 0)); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
  function charge(v) { v = String(v || '').trim(); return /^\d+([.,]\d+)?$/.test(v) ? v.replace('.', ',') + ' kg' : v; }
  var PICTO = {
    ok: '<svg class="fi-p ok" width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Atteint"><path d="M3 8.5l3.5 3.5L13 4.5"/></svg>',
    non: '<svg class="fi-p non" width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Non atteint"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    sans: '<svg class="fi-p sans" width="16" height="16" viewBox="0 0 16 16" role="img" aria-label="Non coché"><path d="M4 8h8"/></svg>'
  };
  function ligneFiche(cls, nom, droite, com, avant) {
    return '<li class="fi-ex ' + cls + '">' + PICTO[cls] + '<div><div class="fi-l"><b>' + esc(nom) + '</b><span>' + esc(droite) + '</span></div>' +
      (com ? '<div class="fi-com">' + esc(com) + '</div>' : '') + (avant ? '<div class="fi-av">' + esc(avant) + '</div>' : '') + '</div></li>';
  }
  function titreFiche(t, d) { return '<div class="fi-t"><h2 class="rubrique">' + esc(t) + '</h2>' + (d ? '<b>' + esc(d) + '</b>' : '') + '</div>'; }

  function vueFiche(c) {
    var f = c.fiche;
    if (!f) { return '<div class="vide">Fiche pas encore reçue. Touche la flèche d’actualisation sur la liste des clients.</div>'; }
    if (f.erreur) { return '<div class="co-erreur">' + esc(f.erreur) + '</div>'; }
    var k = semaineFiche(), s = f.semaines[k], bl = k === 0 ? c.bloc && c.bloc.prochaine : c.bloc;
    var h = '<div class="fi-choix" role="group" aria-label="Semaine regardée">' + [[1, 'Semaine passée'], [0, 'Semaine en cours']].map(function (x) {
      return '<button type="button" class="press' + (k === x[0] ? ' actif' : '') + '" aria-pressed="' + (k === x[0]) + '" data-co="fiche-sem" data-k="' + x[0] + '">' + x[1] + '<small>du ' + jjmm(f.semaines[x[0]].lundi) + '</small></button>';
    }).join('') + '</div>';
    h += '<p class="fi-prep">Pour préparer la <b>semaine du ' + jjmm(s.lundi, 7) + '</b>' + (bl && bl.numero ? '<br>' + esc(texteBloc({ numero: bl.numero, semaine: bl.semaine, nb: bl.nb || (c.bloc && c.bloc.nb), type: bl.type })) : '') + '</p>';
    s.muscu.forEach(function (x) {
      var ex = x.exercices, ok = ex.filter(function (e) { return e.etat === 'Atteint'; }).length;
      var faits = ex.filter(function (e) { return e.etat !== 'Non coché'; }).length;
      h += '<section class="bloc fi-b">' + titreFiche(x.nom + (x.date ? ' · ' + jour(x.date) : ''), faits ? ok + ' sur ' + ex.length : '');
      if (!faits) { h += '<p class="doux co-note">Aucun exercice coché ni commenté.</p></section>'; return; }
      h += '<ul class="fi-liste">' + ex.map(function (e) {
        var cls = e.etat === 'Atteint' ? 'ok' : (e.etat === 'Non atteint' ? 'non' : 'sans'), a = e.avant;
        return ligneFiche(cls, e.exercice, [e.volume, charge(e.charge)].filter(String).join(' · '), e.commentaire,
          cls === 'non' && a ? 'Semaine du ' + jjmm(a.lundi) + ' : ' + a.etat.toLowerCase() + (a.charge ? ', ' + charge(a.charge) : '') : (cls === 'sans' ? 'Non coché' : ''));
      }).join('') + '</ul></section>';
    });
    if (s.course.length) {
      h += '<section class="bloc fi-b">' + titreFiche('Course') + '<ul class="fi-liste">' + s.course.map(function (x) {
        return ligneFiche(/^non/i.test(x.objectif) ? 'non' : (/^oui/i.test(x.objectif) ? 'ok' : 'sans'), jour(x.date).slice(0, 3) + ' · ' + x.nom,
          [x.duree ? x.duree + ' min' : '', x.distance ? String(x.distance).replace('.', ',') + ' km' : ''].filter(String).join(' · '), x.commentaire, '');
      }).join('') + '</ul></section>';
    }
    if (s.manquees.length) {
      h += '<section class="bloc fi-b">' + titreFiche(s.manquees.length > 1 ? 'Séances manquées' : 'Séance manquée') + s.manquees.map(function (x) {
        return '<div class="co-txt"><b>' + esc(x.nom) + '</b>' + (x.date ? ' · ' + esc(jour(x.date)) : '') + '</div>'; }).join('') + '</section>';
    }
    if (!s.muscu.length && !s.course.length && !s.manquees.length) { h += '<div class="vide">Rien d’enregistré cette semaine-là.</div>'; }
    var regles = c.femme ? f.regles : '';
    if (s.douleurs.length || regles) {
      h += '<section class="bloc fi-b">' + titreFiche('À prendre en compte') + s.douleurs.map(function (x) {
        return '<div class="co-douleur">Douleur' + (x.ou ? ' : ' + esc(x.ou) : '') + (x.intensite ? ' (' + esc(x.intensite) + '/10)' : '') + '<span class="fi-av"> ' + esc(jour(x.date) + (x.nom ? ', ' + x.nom : '')) + '</span></div>'; }).join('') +
        (regles ? '<div class="co-txt"><b>Prochaines règles :</b> ' + esc(regles) + (c.phase ? ' · ' + esc(c.phase) : '') + '</div>' : '') + '</section>';
    }
    h += boutonDouleurs(c) + boutonBilan(c);
    return h + (f.classeur ? '<a class="btn centre press fi-btn" href="' + esc(f.classeur) + '" target="_blank" rel="noopener">Ouvrir son classeur</a>' : '');
  }

  // ---------- Carte des douleurs (28/12) : 8 dernières semaines, ouverte depuis la fiche « 30 secondes ». Déclarations du client, sans conseil. ----------
  function groupesDouleur(d) {
    var C = window.TrempeCorps, g = {}, ordre = [];
    d.fois.forEach(function (f) {
      var pts = C.lire(f.endroit), noms = pts.length ? C.noms(pts) : C.zones(f.ou);
      (noms.length ? noms : ['Autre endroit']).forEach(function (n) {
        if (!g[n]) { g[n] = { nom: n, fois: [], pts: [], creux: [] }; ordre.push(g[n]); }
        g[n].fois.push(f);
        var ici = pts.filter(function (p) { return C.zone(p.v, p.x, p.y) === n; });
        if (ici.length) { g[n].pts = g[n].pts.concat(ici); } else if (C.centre(n) && !g[n].creux.length) { g[n].creux = [C.centre(n)]; }
      });
    });
    return ordre.sort(function (a, b) { return b.fois.length - a.fois.length; });   // à égalité : la plus récente d'abord
  }
  function boutonDouleurs(c) {
    var n = c.douleurs && c.douleurs.fois ? c.douleurs.fois.length : 0;
    return n ? '<section class="bloc fi-b"><button type="button" class="btn clair centre press" data-co="douleurs">Carte des douleurs · ' + n + ' en 8 semaines</button></section>' : '';
  }
  function vueDouleurs(c) {
    var C = window.TrempeCorps, d = c.douleurs, gr = groupesDouleur(d);
    var z = gr.filter(function (x) { return x.nom === etat.zoneDouleur; })[0] || gr[0];
    var h = '<button type="button" class="btn clair centre press do-retour" data-co="douleurs">Revenir à la fiche</button><div class="do-zones">' + gr.map(function (x) {
      return '<button type="button" class="press' + (x === z ? ' actif' : '') + '" aria-pressed="' + (x === z) + '" data-co="zone-douleur" data-z="' + esc(x.nom) + '">' + esc(x.nom) + '<small>' + x.fois.length + ' fois</small></button>';
    }).join('') + '</div>';
    var notes = z.fois.map(function (f) { return Number(String(f.intensite).replace(',', '.')) || 0; }).filter(Boolean), min = Math.min.apply(null, notes), max = Math.max.apply(null, notes);
    var compte = {};
    z.fois.forEach(function (f) { String(f.moment || '').split(', ').filter(Boolean).forEach(function (m) { compte[m] = (compte[m] || 0) + 1; }); });
    var moment = Object.keys(compte).sort(function (a, b) { return compte[b] - compte[a]; })[0];
    var resume = [[z.fois.length > 1 ? 'Dernière fois' : 'Seule fois', jour(z.fois[0].date)]];
    if (notes.length) { resume.push(['Intensité', (min === max ? min : min + ' à ' + max) + ' sur 10']); }
    if (moment) { resume.push([z.fois.length > 1 ? 'Le plus souvent' : 'Moment', moment]); }
    var tous = z.pts.concat(z.creux), vues = ['face', 'dos'].filter(function (v) { return tous.some(function (p) { return p.v === v; }); });
    h += '<section class="bloc fi-b"><div class="do-corps">' + vues.map(function (v) {
      return '<div class="do-vue">' + C.svg(v, z.pts, 5.5, 'role="img" aria-label="Endroits touchés, vu de ' + v + '"', z.pts.length ? [] : z.creux) + '<b>' + (v === 'face' ? 'De face' : 'De dos') + '</b></div>';
    }).join('') + '<dl>' + resume.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></div>' +
      (vues.length && !z.pts.length ? '<p class="doux co-note">Cercle vide : zone écrite par le client, sans endroit exact.</p>' : '') + '</section>';
    // intensité la plus forte de chaque semaine
    var lun = dateIso(d.lundi), sem = [];
    for (var k = 7; k >= 0; k--) {
      var a = new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() - 7 * k), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 7), m = 0;
      z.fois.forEach(function (f) { var x = dateIso(f.date); if (x >= a && x < b) { m = Math.max(m, Number(String(f.intensite).replace(',', '.')) || 0); } });
      sem.push([String(a.getDate()).padStart(2, '0') + '/' + String(a.getMonth() + 1).padStart(2, '0'), m]);
    }
    if (notes.length) {
      h += '<section class="bloc fi-b">' + titreFiche('Intensité par semaine, sur 10') + '<div class="do-barres" role="img" aria-label="' + esc(sem.filter(function (x) { return x[1]; }).map(function (x) { return 'semaine du ' + x[0] + ' : ' + x[1]; }).join(', ')) + '">' + sem.map(function (x) {
        return '<div><b>' + (x[1] || '') + '</b><span style="height:' + x[1] * 6 + 'px"></span></div>'; }).join('') + sem.map(function (x) { return '<small>' + x[0] + '</small>'; }).join('') + '</div></section>';
    }
    h += '<section class="bloc fi-b">' + titreFiche('Chaque fois') + '<ul class="fi-liste">' + z.fois.map(function (f) {
      var quand = [f.moment, f.exercice].filter(Boolean).join(' : ') || f.ou || 'Moment non précisé';
      return '<li class="do-fois"><b>' + esc(jour(f.date)) + '</b><div>' + esc(quand) + '<div class="fi-av">' + esc(f.nom) + '</div></div>' + (f.intensite ? '<b class="do-note">' + esc(f.intensite) + '/10</b>' : '') + '</li>';
    }).join('') + '</ul>';
    var parSeance = {};
    z.fois.forEach(function (f) { if (f.nom) { parSeance[f.nom] = (parSeance[f.nom] || 0) + 1; } });
    var s = Object.keys(parSeance).sort(function (a, b) { return parSeance[b] - parSeance[a]; })[0], sans = s ? (d.sans || {})[s] || 0 : 0;
    return h + (sans ? '<p class="co-note">' + esc(s) + ' faite <b>' + sans + ' autre' + (sans > 1 ? 's' : '') + ' fois</b> sans douleur.</p>' : '') + '</section>';
  }

  // ---------- Bilan de fin de bloc (28/12) : une image, le coach choisit les lignes, écrit sa phrase et l'envoie lui-même ----------
  function kg(n) { return String(n).replace('.', ','); }
  function secondes(t) { var m = String(t || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : 0; }
  // Lignes possibles : { cle, bouton, titre, valeur, sous, coche }
  function lignesBilan(c) {
    var b = c.bilan, l = [];
    if (b.prevues) { l.push({ cle: 'seances', bouton: 'Séances faites', titre: 'Séances faites', valeur: b.faites + ' sur ' + b.prevues, sous: b.nb + ' semaines', coche: true }); }
    b.charges.forEach(function (x, i) {
      var e = Math.round((x.fin - x.debut) * 100) / 100;
      l.push({ cle: 'c' + i, bouton: x.exercice, titre: x.exercice, valeur: kg(x.debut) + ' → ' + kg(x.fin) + ' kg',
        sous: (e > 0 ? '+ ' : '- ') + kg(Math.abs(e)) + ' kg' + (x.volumeDebut && x.volumeFin && x.volumeDebut !== x.volumeFin ? ' · ' + x.volumeDebut + ' puis ' + x.volumeFin : ''), coche: i < 2 && e > 0 });
    });
    // Tests course : dernier test du bloc, comparé au test d'avant
    var t = c.tests, iD = -1, iT = -1;
    if (t) { t.titres.forEach(function (x, i) { if (/^date du test/i.test(x)) { iD = i; } if (/^temps/i.test(x)) { iT = i; } }); }
    if (iD >= 0 && iT >= 0) {
      var tests = t.lignes.map(function (x) { var m = String(x[iD]).match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return { iso: m ? m[3] + '-' + m[2] + '-' + m[1] : '', temps: x[iT], s: secondes(x[iT]) }; })
        .filter(function (x) { return x.iso && x.s; }).sort(function (a, z) { return a.iso < z.iso ? 1 : -1; });
      var k = tests.map(function (x) { return x.iso >= b.du && x.iso <= b.au; }).indexOf(true);
      if (k >= 0 && tests[k + 1]) {
        var ec = tests[k + 1].s - tests[k].s;
        l.push({ cle: 'test', bouton: 'Test 2,4 km', titre: 'Test 2,4 km', valeur: tests[k + 1].temps + ' → ' + tests[k].temps,
          sous: ec ? Math.abs(ec) + ' seconde' + (Math.abs(ec) > 1 ? 's' : '') + (ec > 0 ? ' de moins' : ' de plus') : 'même temps', coche: ec > 0 });
      }
    }
    return l;
  }
  function etatBilan(c) {
    if (!etat.bilan) {
      etat.bilan = { phrase: '', coches: {} };
      lignesBilan(c).forEach(function (x) { etat.bilan.coches[x.cle] = x.coche; });
    }
    return etat.bilan;
  }
  function boutonBilan(c) {
    return c.bilan ? '<button type="button" class="btn clair centre press fi-btn" data-co="bilan">Bilan du bloc ' + esc(c.bilan.numero) + '</button>' : '';
  }
  function vueBilan(c) {
    var e = etatBilan(c), l = lignesBilan(c);
    return '<button type="button" class="btn clair centre press do-retour" data-co="bilan">Revenir à la fiche</button>' +
      '<canvas id="bi-image" class="bi-image" width="1080" height="1350" role="img" aria-label="Image du bilan"></canvas>' +
      '<section class="bloc fi-b">' + titreFiche('Ce que tu montres') + '<div class="puces d2">' + l.map(function (x) {
        return '<button type="button" class="puce press puce-texte" data-co="bilan-ligne" data-k="' + x.cle + '" aria-pressed="' + (e.coches[x.cle] ? 'true' : 'false') + '">' + esc(x.bouton) + '</button>'; }).join('') + '</div>' +
      '<p class="doux co-note">4 lignes au plus. Poids, douleurs, sommeil et cycle ne sont jamais sur l’image.</p></section>' +
      '<div class="champ bi-champ"><label for="bi-phrase">Ta phrase</label><textarea id="bi-phrase" rows="3" maxlength="160" placeholder="Écris un mot à ' + esc(c.prenom || c.nom) + '">' + esc(e.phrase) + '</textarea></div>' +
      '<button type="button" class="btn centre press fi-btn" data-co="bilan-envoyer">Envoyer l’image</button>';
  }
  function dessinerBilan() {
    var cv = $('#bi-image'), c = etat.d && etat.d.clients[etat.client];
    if (!cv || !c || !c.bilan) { return; }
    // l'image n'attend pas les polices toute seule : on redessine une fois quand elles sont là
    if (!etat.polices && document.fonts && document.fonts.load) {
      etat.polices = true;
      Promise.all(['900 82px Montserrat', '800 34px Montserrat', '700 34px Lato', 'italic 400 42px Lato'].map(function (p) { return document.fonts.load(p); })).then(dessinerBilan, function () {});
    }
    var e = etatBilan(c), b = c.bilan, x = cv.getContext('2d'), L = 1080 - 160;
    var police = function (gras, t, f) { x.font = gras + ' ' + t + 'px ' + (f || 'Montserrat') + ', sans-serif'; };
    // réduit la taille jusqu'à ce que le texte tienne dans la largeur
    var ecrire = function (t, y, gras, taille, coul, f) { police(gras, taille, f); while (x.measureText(t).width > L && taille > 20) { taille -= 2; police(gras, taille, f); } x.fillStyle = coul; x.fillText(t, 80, y); };
    x.fillStyle = '#0B0B0C'; x.fillRect(0, 0, 1080, 1350);
    ecrire('Bloc ' + b.numero + ' · ' + jjmm(b.du) + ' au ' + jjmm(b.au), 114, '700', 34, '#E4DCCB', 'Lato');
    ecrire(String(c.prenom || c.nom).toUpperCase(), 250, '900', 120, '#C9A04E');
    var l = lignesBilan(c).filter(function (z) { return e.coches[z.cle]; }).slice(0, 4), y = 330, pas = l.length > 3 ? 190 : 230, n = l.length > 3 ? 70 : 82;
    l.forEach(function (z) {
      x.fillStyle = '#C9A04E'; x.fillRect(80, y, L, 4);
      ecrire(z.titre, y + 50, '700', 34, '#E4DCCB', 'Lato');
      ecrire(z.valeur, y + 50 + n, '900', n, '#FFFFFF');
      ecrire(z.sous, y + 100 + n, '700', 32, '#C9A04E', 'Lato');
      y += pas;
    });
    // phrase : 3 lignes au plus, sous les chiffres
    var phrase = String(e.phrase || '').replace(/\s+/g, ' ').trim();
    if (phrase) {
      var taille = 42, lignes;
      do {
        police('italic 400', taille, 'Lato'); lignes = [''];
        ('« ' + phrase + ' »').split(' ').forEach(function (m) { var t = lignes[lignes.length - 1]; if (t && x.measureText(t + ' ' + m).width > L) { lignes.push(m); } else { lignes[lignes.length - 1] = t ? t + ' ' + m : m; } });
        taille -= 2;
      } while (lignes.length > 3 && taille > 24);
      x.fillStyle = '#FFFFFF';
      lignes.forEach(function (t, i) { x.fillText(t, 80, 1246 - (lignes.length - 1 - i) * 48 - 30); });
    }
    ecrire('LA TREMPE', 1296, '800', 34, '#E4DCCB');
    // préparée d'avance : le partage du téléphone doit partir tout de suite au toucher
    etat.bilanImage = null;
    cv.toBlob(function (im) { etat.bilanImage = im; }, 'image/png');
  }
  function envoyerBilan(c) {
    if (!etat.bilanImage) { return; }
    var nom = 'bilan-bloc-' + c.bilan.numero + '.png', f = null;
    try { f = new File([etat.bilanImage], nom, { type: 'image/png' }); } catch (e) {}
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () {}); return; }
    var a = document.createElement('a'), u = URL.createObjectURL(etat.bilanImage);   // ordinateur : l'image est téléchargée
    a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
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
      etat.client = Number(b.getAttribute('data-i')); etat.onglet = 'fiche'; etat.semaineFiche = -1; etat.douleurs = false; etat.zoneDouleur = ''; etat.vueBilan = false; etat.bilan = null;
      dessinerFiche();
      var f = $('#co-fiche'); f.scrollTop = 0; f.classList.remove('cache'); f.classList.add('dessus'); f.setAttribute('aria-hidden', 'false');
      $('#co-liste').classList.add('fond');
      history.pushState({ coFiche: 1 }, '');
    }
    if (a === 'fermer') { history.back(); }
    if (a === 'bilan') { etat.vueBilan = !etat.vueBilan; dessinerFiche(); $('#co-fiche').scrollTop = 0; }
    if (a === 'bilan-ligne') { var kb = b.getAttribute('data-k'); if (!etat.bilan.coches[kb] && Object.keys(etat.bilan.coches).filter(function (k) { return etat.bilan.coches[k]; }).length >= 4) { return; } etat.bilan.coches[kb] = !etat.bilan.coches[kb]; b.setAttribute('aria-pressed', etat.bilan.coches[kb] ? 'true' : 'false'); dessinerBilan(); }
    if (a === 'bilan-envoyer') { envoyerBilan(etat.d.clients[etat.client]); }
    if (a === 'douleurs') { etat.douleurs = !etat.douleurs; dessinerFiche(); $('#co-fiche').scrollTop = 0; }
    if (a === 'zone-douleur') { etat.zoneDouleur = b.getAttribute('data-z'); dessinerFiche(); }
    if (a === 'fiche-sem') { etat.semaineFiche = Number(b.getAttribute('data-k')); dessinerFiche(); }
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
    // Fiche « 30 secondes » de démonstration (données inventées)
    var lun = function (k) { var d = new Date(auj); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var ficheDemo = function (v) {
      var ex = function (n, vol, ch, e, com, av) { return { exercice: n, volume: vol, charge: ch, etat: e, commentaire: com || '', avant: av || null }; };
      var sem = function (k) {
        var muscu = v === 'Course' ? [] : [{ nom: 'Full body 1', date: lun(k), exercices: [ex('Back squat', '4 × 8', '70', 'Atteint', '72.5kg'), ex('Développé couché haltère', '3 séries : 1 × 6 à 38 kg / 1 × 8 à 36 kg / 1 × 10 à 34 kg', '', 'Atteint'), ex('Gainage', '4 × 1\'', '', 'Atteint')] },
          { nom: 'Full body 2', date: lun(k + 3), exercices: [ex('Squat bulgare', '4 × 8', '12', 'Non atteint', '8x8x8x6', { lundi: lun(k - 7), etat: 'Atteint', charge: '10' }), ex('Hip thrust', '4 × 10', '70', 'Atteint'), ex('Curl biceps', '1 × 15+3*5', '14', 'Non coché')] }];
        var course = v === 'Muscu' ? [] : [{ nom: 'Endurance fondamentale', date: lun(k + 1), duree: '45', distance: '6.2', objectif: 'Oui', commentaire: '' }, { nom: 'Seuil', date: lun(k + 4), duree: '40', distance: '6.5', objectif: 'Non', commentaire: 'Dernier bloc trop dur' }];
        return { lundi: lun(k), muscu: muscu, course: course, manquees: v === 'Muscu' ? [] : [{ nom: 'Sortie longue', date: lun(k + 6) }], douleurs: [{ date: lun(k + 3), nom: v === 'Course' ? 'Seuil' : 'Full body 2', ou: 'Genou gauche', intensite: '4' }] };
      };
      return { classeur: 'https://docs.google.com/spreadsheets/', regles: v === 'Course' ? '02/01/2027' : '', semaines: [sem(0), sem(-7)] };
    };
    // Carte des douleurs de démonstration (données inventées)
    var douleursDemo = function (v) {
      var f = function (k, nom, ou, note, endroit, moment, exo) { return { date: iso(k), nom: nom, ou: ou, intensite: note, endroit: endroit, moment: moment, exercice: exo }; };
      var course = v === 'Course', s2 = course ? 'Seuil' : 'Full body 2', e2 = course ? 'À la fin' : 'Squat bulgare';
      return { lundi: lun(0), sans: v === 'Course' ? { 'Seuil': 3 } : { 'Full body 2': 4 }, fois: [f(-4, s2, 'Genou gauche', '4', 'face 137,306', 'Pendant', e2), f(-11, s2, 'Genou gauche', '4', 'face 135,302 · face 140,309', 'Pendant, Juste après', e2),
        f(-22, course ? 'Sortie longue' : 'Full body 1', 'Bas du dos', '3', 'dos 116,172', 'Juste après', ''), f(-39, s2, 'genou gauche un peu raide', '3', '', '', ''), f(-46, s2, 'derrière la jambe', '2', '', '', '')] };
    };
    var bilanDemo = function (v) {   // données inventées
      return { numero: 2, nb: 4, du: lun(-28), au: lun(-1), faites: 17, prevues: 19, charges: v === 'Course' ? [] : [{ exercice: 'Back squat', debut: 60, fin: 67.5, volumeDebut: '4 × 8', volumeFin: '4 × 8' }, { exercice: 'Développé couché haltère', debut: 20, fin: 22, volumeDebut: '4 × 10', volumeFin: '4 × 8' }, { exercice: 'Hip thrust', debut: 80, fin: 70, volumeDebut: '4 × 8', volumeFin: '4 × 10' }] };
    };
    return {
      ok: true, genereLe: new Date().toISOString(),
      clients: [
        { nom: 'Client Course', prenom: 'Client Course', variante: 'Course', femme: true, phase: 'Lutéale', fiche: ficheDemo('Course'), douleurs: douleursDemo('Course'), bilan: bilanDemo('Course'), semaine: 'Semaine du ' + sem(0),
          seances: [{ date: iso(-2), nom: 'Endurance fondamentale', type: 'course', statut: 'Fait', zone: 'Z2 – Endurance fondamentale', cible: '135 – 149 bpm', contenu: '45 min en aisance respiratoire' },
            { date: iso(0), nom: 'Test contre-la-montre', type: 'course', statut: "Aujourd'hui", zone: 'Mixte', cible: '', contenu: '2,4 km le plus vite possible' },
            { date: iso(2), nom: 'Seuil', type: 'course', statut: 'À faire', zone: 'Z4 – Seuil', cible: '163 – 171 bpm · 4:59 – 4:37 /km', contenu: '3 × 10 min en Z4, récupération 2 min' }],
          retours: [{ date: iso(0), nom: 'Test contre-la-montre', prevue: 'Test contre-la-montre', type: 'Course', duree: '11', rpe: '10', sommeil: '6', douleur: false, distance: '2.4', dplus: '0', fcMoy: '188', fcMax: '191', objectif: 'Oui', commentaire: '' },
            { date: iso(-2), nom: 'Endurance fondamentale', prevue: 'Endurance fondamentale', type: 'Course', duree: '30', rpe: '1', sommeil: '6', douleur: true, ou: 'Genou gauche', intensite: '2', distance: '4.09', dplus: '16', fcMoy: '139', fcMax: '145', objectif: 'Oui', commentaire: 'Malade la veille' }],
          charge: charge([0, 240, 270, 667, 190, 730, 360], [0, 0, 0, 0, 0, 0, 0]),
          tests: { titres: ['Date du test', 'Temps', 'Écart avec le test précédent', 'VMA (km/h)', 'VO2max (ml/kg/min)', 'FC moyenne (retour)', 'FC max (bpm)', 'RPE', 'Sommeil', 'Phase du cycle', 'Commentaire'],
            lignes: [['26/11/2026', '11:01', '+20 s (plus lent)', '13,5', '47,3', '188', '191', '10', '6', 'Lutéale (J22, estimée)', ''], ['14/10/2026', '10:41', '1er test', '13,9', '48,7', '178', '193', '10', '7', 'Folliculaire', 'Partie rapide seulement']] } },
        { nom: 'Client Mixte', prenom: 'Client Mixte', variante: 'Mixte', femme: false, phase: '', fiche: ficheDemo('Mixte'), douleurs: douleursDemo('Mixte'), bilan: bilanDemo('Mixte'), semaine: 'Semaine du ' + sem(0),
          seances: [{ date: iso(-1), nom: 'Poids mobilité', type: 'muscu', statut: 'Manquée', exercices: [{ exercice: 'Squat bulgare', volume: '4 × 8', charge: '12', fait: false }, { exercice: 'RDL haltère', volume: '4 × 12', charge: '18', fait: false }] },
            { date: iso(1), nom: 'Endurance fondamentale', type: 'course', statut: 'À faire', zone: 'Z2 – Endurance fondamentale', cible: '132 – 145 bpm', contenu: '50 min' }],
          retours: [{ date: iso(-3), nom: 'Endurance fondamentale', prevue: 'Endurance fondamentale', type: 'Course à pied', duree: '90', rpe: '7', sommeil: '6', douleur: false, distance: '13.06', dplus: '76', fcMoy: '159', fcMax: '189', objectif: 'Oui', commentaire: 'Constant sur le fractionné' }],
          charge: charge([755, 117, 194, 500, 465, 730, 360], [751, 490, 1210, 1025, 1480, 600, 0]),
          tests: { titres: ['Date du test', 'Temps', 'Écart avec le test précédent', 'VMA (km/h)', 'Phase du cycle', 'Commentaire'], lignes: [['25/11/2026', '10:56', '+3 s (plus lent)', '13,6', '', 'Terrain en légère montée'], ['17/10/2026', '10:53', '1er test', '13,7', '', '']] } },
        { nom: 'Client Muscu', prenom: 'Client Muscu', variante: 'Muscu', femme: false, phase: '', fiche: ficheDemo('Muscu'), douleurs: douleursDemo('Muscu'), bilan: bilanDemo('Muscu'), semaine: 'Semaine du ' + sem(0),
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
