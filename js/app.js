// LA TREMPE APP – écrans, gestes et retour de séance.
(function () {
  var Api = window.TrempeApi;
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var esc = function (v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var ICONE = {
    fleche: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    haut: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    gauche: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    droite: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    coche: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    cloche: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    nuage: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
    accueil: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    seance: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/></svg>',
    progres: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19l5-6 4 3 7-9"/><path d="M15 7h5v5"/></svg>'
  };
  var JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var JOURS_LONGS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  var dateIso = function (s) { var p = String(s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; };
  var isoDe = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var jjmm = function (d) { return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };

  var etat = {
    d: null,            // données du script
    onglet: 'accueil',  // accueil | progres
    seanceId: null,     // séance ouverte par-dessus
    ex: 0,
    retour: null,       // brouillon du retour en cours
    installer: null     // invitation d'installation (Android)
  };

  // ---------- Démarrage ----------
  function demarrer() {
    if (window.TrempeCoach && window.TrempeCoach.actif()) { window.TrempeCoach.demarrer(); return; }   // lien du coach
    construireSquelette();
    if (!Api.code() && !Api.demo()) { afficherConnexion(); return; }
    var memo = Api.donneesEnMemoire();
    if (memo) { etat.d = memo; tout(); rouvrirSeanceSiBesoin(); } else { $('#ecran-accueil').innerHTML = '<div class="chargement">Chargement…</div>'; }
    actualiser();
    Api.viderFile().then(apresEnvoi);
    window.addEventListener('online', function () { Api.viderFile().then(apresEnvoi); actualiser(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { Api.viderFile().then(apresEnvoi); actualiser(); }
    });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); etat.installer = e; dessinerAccueil(); });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  function actualiser() {
    return Api.charger().then(function (d) { etat.d = d; tout(); rouvrirSeanceSiBesoin(); }).catch(function (err) {
      if (err && /code|inconnu/i.test(err.message)) { Api.oublierCode(); afficherConnexion('Ce code ne correspond à aucun client. Vérifie le lien reçu de ton coach.'); return; }
      if (!etat.d) { $('#ecran-accueil').innerHTML = '<div class="vide">Impossible de charger tes données. Vérifie ta connexion puis rouvre l’appli.</div>'; }
    });
  }

  function apresEnvoi(res) {
    if (res && res.envoyes) { dessinerAccueil(); if (res.restants === 0 && etat._attenteAnnoncee) { toast('Ton retour en attente est parti.'); etat._attenteAnnoncee = false; } }
    if (Api._erreurs.length) { toast(Api._erreurs.shift()); }
  }

  function construireSquelette() {
    $('#app').innerHTML =
      '<div class="ecran" id="ecran-accueil"></div>' +
      '<div class="ecran onglet-cache" id="ecran-progres"></div>' +
      '<div class="ecran cache" id="ecran-seance" aria-hidden="true"></div>' +
      '<nav class="nav" aria-label="Navigation">' +
        '<button type="button" class="press" data-nav="accueil" aria-current="page">' + ICONE.accueil + 'Accueil</button>' +
        '<button type="button" class="press" data-nav="seance">' + ICONE.seance + 'Séance</button>' +
        '<button type="button" class="press" data-nav="progres">' + ICONE.progres + 'Progrès</button>' +
      '</nav>' +
      '<div class="voile" id="voile" aria-hidden="true"></div>' +
      '<section class="panneau" id="panneau" role="dialog" aria-modal="true" aria-label="Mon retour de séance">' +
        '<div class="poignee" id="poignee"><span></span></div><div class="corps" id="panneau-corps"></div>' +
      '</section>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
      '<div class="repos" id="repos" aria-live="polite" hidden></div>';
    $('#app').addEventListener('click', surClic);
    $('#app').addEventListener('input', surSaisie);
    $('#app').addEventListener('change', surSaisie);
    $('#voile').addEventListener('click', function () { fermerRetour(true); });
    brancherTirage();
    brancherBordGauche();
  }

  function tout() {
    reappliquerSeries();
    dessinerAccueil();
    dessinerProgres();
    if (etat.seanceId) { dessinerSeance(); }
  }

  // ---------- Connexion par code ----------
  function afficherConnexion(msg) {
    var div = document.createElement('div');
    div.className = 'connexion';
    div.innerHTML =
      '<h1>La Trempe<br>App</h1>' +
      '<p>Colle le lien personnel reçu de ton coach (ou seulement le code). Tu ne le feras qu’une fois sur ce téléphone.</p>' +
      (msg ? '<p class="erreur-champ" style="color:#fff">' + esc(msg) + '</p>' : '') +
      '<label class="sr" for="code">Code personnel</label>' +
      '<input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ton lien ou ton code">' +
      '<button type="button" class="btn centre press" id="valider-code">Entrer</button>';
    document.body.appendChild(div);
    $('#valider-code', div).addEventListener('click', function () {
      var c = $('#code', div).value.trim();
      var m = c.match(/[?&]code=([A-Za-z0-9_-]+)/);
      if (m) { c = m[1]; }
      if (!c) { return; }
      Api.enregistrerCode(c);
      div.remove();
      $('#ecran-accueil').innerHTML = '<div class="chargement">Chargement…</div>';
      actualiser();
    });
  }

  // ---------- Accueil ----------
  function seances() { return (etat.d && etat.d.seances) || []; }
  // Coches de la partie APPLI de l'onglet Affichage du classeur (04/12) : false = masqué ; absente = affiché.
  function aff(k) { var a = etat.d && etat.d.affichage; return !a || a[k] !== false; }
  function seanceDuJour() {
    var l = seances();
    var auj = l.filter(function (s) { return s.statut === "Aujourd'hui"; })[0];
    if (auj) { return auj; }
    return l.filter(function (s) { return s.statut === 'À faire'; })[0] || null;
  }

  function dessinerAccueil() {
    var d = etat.d;
    var el = $('#ecran-accueil');
    if (!d) { return; }
    var auj = dateIso(d.aujourdhui) || new Date();
    var h = '';
    h += '<header class="bandeau"><div class="ligne"><span>' + esc(d.semaine && d.semaine.libelle) + '</span><span>' + esc(JOURS_LONGS[auj.getDay()] + ' ' + auj.getDate() + ' ' + MOIS[auj.getMonth()]) + '</span></div>' +
      '<h1>Bonjour<br>' + esc(d.client && d.client.prenom) + '.</h1>' +
      (aff('cycle') && d.cycle && d.cycle.phase && !d.monCycle ? '<div class="cycle">' + esc(d.cycle.phase) + '</div>' : '') + '</header>';
    h += '<main class="contenu">';
    if (d.demo && window.TREMPE_DEMO_PROFILS) {
      h += '<div class="bloc"><span class="rubrique">Démo · profil</span><div class="puces d3" style="margin-top:8px">' +
        window.TREMPE_DEMO_PROFILS.map(function (x) {
          return '<button type="button" class="puce press" data-action="profil-demo" data-profil="' + x[0] + '" aria-pressed="' + (d.profilDemo === x[0] ? 'true' : 'false') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>';
    }

    if (aff('competition')) { h += blocCompetition(d.competition, d.demo ? auj : new Date()); }

    // 27/12 : « Mon bloc » remplace « Ma semaine » ; sans bloc (ou case décochée), « Ma semaine » reste
    if (aff('bloc') && d.bloc) { h += blocMonBloc(d.bloc, d.plan); }
    else if (aff('semaine')) { h += blocSemainePlan(d.plan); }

    var attente = Api.enAttente().filter(function (x) { return x.action === 'retour'; }).length;
    if (attente) {
      h += '<div class="bloc"><div class="attente">' + ICONE.nuage + '<span>' + (attente > 1 ? attente + ' retours attendent' : '1 retour attend') + ' le réseau pour partir.</span></div></div>';
    }
    var brs = brouillonsListe();
    if (brs.length && aff('retour')) {
      h += '<section class="bloc"><h2 class="rubrique">Retour à faire</h2>';
      brs.forEach(function (r) {
        var sx = seanceDeLibelle(r.prevue), dx = sx ? dateIso(sx.date) : null;
        h += '<button type="button" class="lien-ligne press" data-action="ouvrir-brouillon" data-cle="' + esc(r.prevue) + '"><span class="t"><b>' + esc(sx ? sx.nom : r.prevue) + '</b><span class="doux">' +
          esc(dx ? JOURS_LONGS[dx.getDay()] + ' ' + jjmm(dx) : 'Séance non prévue') + ' · à terminer</span></span>' + ICONE.droite + '</button>';
      });
      h += '</section>';
    }

    var s = seanceDuJour();
    if (aff('prochaine') || aff('retour')) { h += '<section class="bloc fort">'; }
    if (!aff('prochaine')) {
      // carte « Prochaine séance » décochée : seul le bouton du retour reste
    } else if (s) {
      var auj2 = s.statut === "Aujourd'hui";
      var dj = dateIso(s.date);
      h += '<div class="etiquette ' + (s.type === 'muscu' ? 'muscu' : 'course') + '">' + (auj2 ? "Aujourd'hui" : 'Prochaine · ' + (dj ? JOURS_LONGS[dj.getDay()].toLowerCase() : '')) + ' · ' + (s.type === 'muscu' ? 'Musculation' : 'Course') + '</div>';
      h += '<h2 class="nom-seance">' + esc(s.nom) + '</h2>';
      if (s.type === 'muscu') {
        var n = (s.exercices || []).length, f = (s.exercices || []).filter(function (e) { return e.fait; }).length;
        h += '<div class="doux">' + n + ' exercice' + (n > 1 ? 's' : '') + (f ? ' · ' + f + ' / ' + n + ' fait' + (f > 1 ? 's' : '') : '') + '</div>';
      } else if (s.duree) {
        h += '<div><span class="chiffre">' + esc(s.duree) + '<small> min</small></span></div>';
      }
      h += '<button type="button" class="btn press" data-action="ouvrir-seance" data-id="' + esc(s.id) + '">' + (s.type === 'muscu' ? 'Faire ma séance' : 'Voir ma séance') + ICONE.fleche + '</button>';
    } else {
      h += '<div class="etiquette course">Cette semaine</div><h2 class="nom-seance">Pas d’autre séance prévue</h2>';
    }
    if (aff('retour')) { h += '<button type="button" class="btn clair press" data-action="ouvrir-retour">Faire mon retour de séance' + ICONE.haut + '</button>'; }
    if (aff('prochaine') || aff('retour')) { h += '</section>'; }

    if (d.message && aff('motCoach')) {
      h += '<section class="bloc"><h2 class="rubrique">Le mot du coach</h2><p class="citation">« ' + esc(d.message) + ' »</p></section>';
    }
    if (aff('cycle') && d.monCycle) { h += blocMonCycle(d.monCycle); }

    var l = seances();
    if (l.length && aff('semaine')) {
      h += '<section class="bloc"><h2 class="rubrique" style="margin-bottom:6px">Cette semaine</h2>';
      l.forEach(function (x) {
        var dj = dateIso(x.date);
        var cl = x.statut === 'Fait' ? 'fait' : (x.statut === "Aujourd'hui" ? 'auj' : (/^Manqu/.test(x.statut) ? 'manquee' : ''));
        h += '<button type="button" class="jour press" data-action="ouvrir-seance" data-id="' + esc(x.id) + '">' +
          '<span class="j">' + esc(dj ? JOURS[dj.getDay()] : '') + '</span>' +
          '<span class="trait" style="background:' + (x.type === 'muscu' ? 'var(--muscu)' : 'var(--course)') + '"></span>' +
          '<span class="n">' + esc(x.nom) + '</span><span class="s ' + cl + '">' + esc(x.statut) + '</span></button>';
      });
      h += '</section>';
    }

    // Rappel des mesures (05/12) : pesées et mensurations, selon les nombres et fréquences de l'onglet Affichage
    if (aff('rappel') && aff('mesures') && d.mesures) {
      var PERIODE = { jour: 'aujourd’hui', semaine: 'cette semaine', mois: 'ce mois-ci' };
      [['pesee', 'pesees', 'Pesée à faire'], ['mensurations', 'mensurations', 'Mensurations à faire']].forEach(function (x) {
        var p = d.mesures[x[0]];
        if (!aff(x[1]) || !p || !p.objectif || p.faites >= p.objectif) { return; }
        h += '<button type="button" class="lien-ligne press" data-action="mesures"><span class="t"><b>' + x[2] + '</b><span class="doux">' + p.faites + ' / ' + p.objectif + ' ' + (PERIODE[p.freq] || PERIODE.semaine) + '</span></span>' + ICONE.droite + '</button>';
      });
    }

    if (aff('semaineProchaine') && d.semaineProchaine) { h += blocSemaineProchaine(d.semaineProchaine); }

    h += blocApports(d.macros);
    h += blocNotifications();
    h += blocInstallation();
    h += '</main>';
    el.innerHTML = h;
  }

  // ---------- Encart « La semaine prochaine » (05/12, comme l'ancienne appli : du vendredi au passage du lundi) ----------
  function blocSemaineProchaine(sp) {
    var jours = (sp.jours || []).filter(function (j) { return j.seances && j.seances.length; });
    if (!jours.length && !(sp.muscu || []).length) { return ''; }
    var h = '<section class="bloc"><h2 class="rubrique" style="margin-bottom:6px">La semaine prochaine' + (sp.lundi ? ' · lundi ' + esc(sp.lundi) : '') + '</h2>';
    jours.forEach(function (j) {
      j.seances.forEach(function (x, k) {
        h += '<div class="jour sp"><span class="j">' + (k ? '' : esc(j.jour)) + '</span>' +
          '<span class="trait" style="background:' + (x.type === 'muscu' ? 'var(--muscu)' : 'var(--course)') + '"></span>' +
          '<span class="n">' + esc(x.nom) + (x.resume ? '<span class="doux sp-resume">' + esc(x.resume) + '</span>' : '') + '</span></div>';
      });
    });
    (sp.muscu || []).forEach(function (m) {
      if (!(m.exos || []).length) { return; }
      h += '<details class="sp-muscu"><summary>' + esc(m.nom) + ' · ' + m.exos.length + ' exercice' + (m.exos.length > 1 ? 's' : '') + '</summary><ul>' +
        m.exos.map(function (e) { return '<li><b>' + esc(e.nom) + '</b>' + [e.volume, e.charge, e.repos ? 'repos ' + e.repos : ''].filter(function (t) { return t; }).map(function (t) { return ' · ' + esc(t); }).join('') + '</li>'; }).join('') +
        '</ul></details>';
    });
    return h + '</section>';
  }

  // ---------- Carte « Mon cycle » (05/12, reprise de l'ancienne appli : Cycles.html / Cycle.js) ----------
  // Phase et jour du cycle, conseil, dernières et prochaines règles, et saisie de la date de début des règles
  // (aujourd'hui ou un jour passé, 60 jours au plus), écrite dans la fiche cycle de l'onglet Coach (appDeclarerRegles).
  function blocMonCycle(c) {
    var d = etat.d || {}, auj = isoDe(new Date());
    var min = new Date(); min.setHours(12, 0, 0, 0); min.setDate(min.getDate() - 60);
    var h = '<section class="bloc carte-cycle" aria-label="Mon cycle"><h2 class="rubrique">Mon cycle</h2>';
    if (c.phase) { h += '<div class="cycle-phase">Phase : ' + esc(c.phase) + (c.jour ? ' (jour ' + esc(c.jour) + ')' : '') + '</div>'; }
    if (d.cycle && d.cycle.conseil) { h += '<p class="cycle-conseil">' + esc(d.cycle.conseil) + '</p>'; }
    var dates = [c.dernieres ? 'Dernières règles notées : ' + c.dernieres : '', c.prochaines ? 'Prochaines règles estimées : ' + c.prochaines : ''].filter(function (x) { return x; });
    if (dates.length) { h += '<div class="doux">' + dates.map(esc).join('<br>') + '</div>'; }
    h += '<div class="champ" style="margin-top:12px"><label for="regles-date">Mes règles ont commencé le</label>' +
      '<input type="date" id="regles-date" value="' + esc(etat.reglesDate || auj) + '" max="' + auj + '" min="' + isoDe(min) + '">' +
      '<span class="aide">Le premier jour de tes règles : aujourd’hui, ou un jour passé si tu as oublié. Tes phases et la date des prochaines règles se recalculent.</span></div>' +
      '<button type="button" class="btn centre press" data-action="regles-enregistrer"' + (etat.reglesEnvoi ? ' disabled' : '') + '>' + (etat.reglesEnvoi ? 'Enregistrement…' : 'Enregistrer') + '</button>';
    return h + '</section>';
  }
  function enregistrerRegles() {
    var el = $('#regles-date'), v = el ? el.value : '';
    if (!v) { toast('Choisis la date du premier jour de tes règles.'); return; }
    if (v > isoDe(new Date())) { toast('Choisis aujourd’hui ou un jour passé.'); return; }
    etat.reglesDate = v; etat.reglesEnvoi = true; dessinerAccueil();
    var enLigne = navigator.onLine !== false;
    Api.envoyer('regles', { date: v }).then(function (res) {
      etat.reglesEnvoi = false; etat.reglesDate = '';
      if (Api._erreurs.length) { dessinerAccueil(); toast(Api._erreurs.shift()); return; }
      if (res && res.restants) { dessinerAccueil(); toast('Pas de réseau : la date partira dès que le réseau revient.'); return; }
      toast('Enregistré : règles le ' + v.split('-').reverse().join('/') + '. Tes phases sont recalculées.');
      actualiser();   // phase, conseil et dates recalculés par le classeur
    });
    if (!enLigne) { toast('Pas de réseau : la date partira dès que le réseau revient.'); }
  }

  // ---------- Encart « Ma semaine » (Plan annuel : type de semaine, période, semaine x / nb) ----------
  var TYPES_SEMAINE = {
    travail: ['Semaine de travail', 'Semaine chargée : volume et intensité au programme.'],
    repos: ['Semaine de repos', 'Charge allégée pour assimiler le travail des semaines précédentes.'],
    test: ['Semaine de test', 'On mesure tes progrès : arrive reposé et bien dormi.'],
    coupure: ['Semaine de coupure', 'Pas d’entraînement structuré : tu récupères.'],
    competition: ['Semaine de compétition', 'Objectif du bloc : on garde de la fraîcheur.']
  };
  function cleType(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '').replace(/^test.*/, 'test'); }
  // Du début du bloc (semaine qui suit le dernier test) jusqu'au prochain test inclus.
  function semainesDuBloc(p) {
    var l = p.frise || [];
    var cur = -1;
    l.forEach(function (f, k) { if (String(f.numero) === String(p.numero)) { cur = k; } });
    if (cur < 0) { return l; }
    var debut = 0, fin = l.length - 1;
    for (var k = cur - 1; k >= 0; k--) { if (cleType(l[k].type) === 'test') { debut = k + 1; break; } }
    // Sans test avant : début de la période en cours (ou première semaine renseignée).
    var per = l[cur].periode;
    for (var q = cur; q > debut; q--) { if (!l[q - 1].type || (per && l[q - 1].periode && l[q - 1].periode !== per)) { debut = q; break; } }
    for (var j = cur; j < l.length; j++) { if (cleType(l[j].type) === 'test') { fin = j; break; } }
    return l.slice(debut, fin + 1);
  }
  function blocSemainePlan(p) {
    if (!p || !p.type) { return ''; }
    var k = cleType(p.type), info = TYPES_SEMAINE[k] || ['Semaine : ' + p.type, ''];
    var h = '<section class="bloc"><h2 class="rubrique">Ma semaine</h2>' +
      '<div class="semaine-type t-' + k + '"><span class="nom-type">' + esc(info[0]) + '</span>' +
      (p.numero ? '<span class="num-sem">' + esc(p.numero) + (p.total ? '<small> / ' + esc(p.total) + '</small>' : '') + '</span>' : '') + '</div>';
    if (info[1]) { h += '<p class="semaine-texte">' + esc(info[1]) + '</p>'; }
    var l = [];
    if (p.periode) { l.push('Période ' + String(p.periode).toLowerCase()); }
    if (noteVisible(p)) { l.push(p.note); }
    if (l.length) { h += '<div class="doux">' + esc(l.join(' · ')) + '</div>'; }
    var bloc = semainesDuBloc(p);
    if (bloc.length) {
      h += '<div class="doux">Bloc : semaines ' + esc(bloc[0].numero) + ' à ' + esc(bloc[bloc.length - 1].numero) + (cleType(bloc[bloc.length - 1].type) === 'test' ? ' (test)' : '') + '</div>';
      h += '<div class="frise" aria-label="Semaines du bloc">' + bloc.map(function (f) {
        var kk = cleType(f.type);
        return '<span class="sem t-' + kk + (String(f.numero) === String(p.numero) ? ' actuelle' : '') + '"><b>' + esc(f.numero) + '</b>' + esc((TYPES_SEMAINE[kk] ? f.type : f.type || '').slice(0, 1).toUpperCase() + String(f.type || '').slice(1, 3).toLowerCase()) + '</span>';
      }).join('') + '</div>';
    }
    // 05/12 (accord du coach) : ligne « Semaine prochaine : … » retirée, doublon de l'encart « La semaine prochaine »
    return h + '</section>';
  }

  // ---------- Encart « Ma prochaine compétition » (28/12, plans annuels : { date ou '', lundi, nom }) ----------
  function blocCompetition(c, auj) {
    var d = c && dateIso(c.date || c.lundi);
    if (!d) { return ''; }
    var jour = function (x) { return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
    var n = Math.round((jour(d) - jour(auj)) / 864e5), nb;
    if (c.date && n < 0 || !c.date && n < -6) { return ''; }   // données gardées hors réseau : compétition passée
    var an = d.getFullYear() !== auj.getFullYear() ? ' ' + d.getFullYear() : '';
    var quand = (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + an;
    if (n <= 0) { nb = c.date ? 'Aujourd’hui' : 'Cette semaine'; }
    else if (n === 1 && c.date) { nb = 'Demain'; }
    else if (n < 14) { nb = 'Dans ' + n + ' jour' + (n > 1 ? 's' : ''); }
    else { nb = 'Dans ' + Math.floor(n / 7) + ' semaines'; }
    return '<section class="bloc"><h2 class="rubrique">Ma prochaine compétition</h2>' +
      '<div class="nom-seance">' + esc(c.date ? JOURS_LONGS[d.getDay()] + ' ' + quand : 'Semaine du ' + quand) + '</div>' +
      '<div class="doux">' + esc((c.nom ? c.nom + ' · ' : '') + nb) + '</div></section>';
  }
  // Note de la semaine : pas répétée la semaine de la compétition, l'encart du haut la montre déjà.
  function noteVisible(p) {
    var c = etat.d && etat.d.competition;
    if (!p.note || !c || !aff('competition')) { return !!p.note; }
    var ecart = dateIso(etat.d.aujourdhui) - dateIso(c.lundi);
    return !(/^comp/i.test(p.periode || '') && ecart >= 0 && ecart < 6.5 * 864e5);
  }

  // ---------- Encart « Mon bloc » (blocs de 3 ou 4 semaines : montée, grosse semaine, semaine allégée) ----------
  // Une semaine Test, Repos, Coupure ou Compétition posée par le coach dans le Plan annuel garde son nom.
  var TYPES_BLOC = {
    montee: ['Semaine de montée', 'La charge monte petit à petit.', 'travail', 'Mon'],
    grosse: ['Grosse semaine', 'La semaine la plus dure du bloc : donne tout et soigne ton sommeil.', 'competition', 'Gros'],
    allegee: ['Semaine allégée', 'Charge allégée pour récupérer avant le prochain bloc.', 'repos', 'All']
  };
  function infoBloc(k) {
    if (TYPES_BLOC[k]) { return TYPES_BLOC[k]; }
    var t = TYPES_SEMAINE[k];
    return t ? [t[0], t[1], k, k.slice(0, 1).toUpperCase() + k.slice(1, 3)] : TYPES_BLOC.montee;
  }
  function lignePlan(p) {
    var l = [];
    if (p && p.periode) { l.push(p.periode); }
    if (p && noteVisible(p)) { l.push(p.note); }
    return l.length ? '<div class="doux" style="margin-top:8px">' + esc(l.join(' · ')) + '</div>' : '';
  }
  function blocMonBloc(b, p) {
    if (b.avant) {
      return '<section class="bloc"><h2 class="rubrique">Mon bloc</h2><p class="semaine-texte">Ton premier bloc de ' + esc(b.nb || 4) + ' semaines commence le ' + esc(b.debut) + '.</p>' + lignePlan(p) + '</section>';
    }
    var t = infoBloc(b.type), nb = b.nb || 4;
    var h = '<section class="bloc"><h2 class="rubrique">Mon bloc · bloc ' + esc(b.numero) + '</h2>' +
      '<div class="semaine-type t-' + t[2] + '"><span class="nom-type">' + esc(t[0]) + '</span>' +
      '<span class="num-sem">' + esc(b.semaine) + '<small> / ' + esc(nb) + '</small></span></div>' +
      '<p class="semaine-texte">' + esc(t[1]) + '</p>';
    var types = b.types || ['montee', 'montee', 'grosse', 'allegee'];
    h += '<div class="frise" aria-label="Semaines du bloc">' + types.map(function (k, i) {
      var tt = infoBloc(k);
      return '<span class="sem t-' + tt[2] + (i + 1 === Number(b.semaine) ? ' actuelle' : '') + '"><b>' + (i + 1) + '</b>' + tt[3] + '</span>';
    }).join('') + '</div>';
    if (b.muscu === 'blocs') { h += '<div class="doux" style="margin-top:8px">Course et musculation suivent le même bloc.</div>'; }
    if (b.muscu === 'renforcement') { h += '<div class="doux" style="margin-top:8px">Le bloc concerne la course ; la musculation reste du renforcement.</div>'; }
    h += lignePlan(p);
    var s = b.prochaine;
    if (s && Number(s.numero) !== Number(b.numero)) {
      h += '<div class="doux" style="margin-top:8px">La semaine prochaine : début du bloc ' + esc(s.numero) + '.</div>';
    } else if (s && s.type !== 'montee' && s.type !== b.type) {
      h += '<div class="doux" style="margin-top:8px">La semaine prochaine : ' + esc(infoBloc(s.type)[0].toLowerCase()) + '.</div>';
    }
    return h + '</section>';
  }

  // « Mes apports du jour » (onglet Macronutriments) : une ligne repliée en bas de l'accueil, le détail s'ouvre en la touchant.
  function blocApports(m) {
    if (!aff('macros') || !m || !m.kcal) { return ''; }
    var g = function (v) { return v === null || v === undefined || v === '' ? '' : String(Math.round(Number(v) * 10) / 10).replace('.', ',') + ' g'; };
    var kcal = String(Math.round(Number(m.kcal))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
    var h = '<button type="button" class="lien-ligne press" data-action="apports" aria-expanded="' + (etat.apportsOuverts ? 'true' : 'false') + '">' +
      '<span class="t"><b>Mes apports du jour</b><span class="doux">' + esc(kcal) + ' kcal' + (etat.apportsOuverts ? '' : ' · touche pour le détail') + '</span></span>' +
      '<span class="apports-fleche' + (etat.apportsOuverts ? ' ouverte' : '') + '">' + ICONE.droite + '</span></button>';
    if (etat.apportsOuverts) {
      var cases = [['Protéines', g(m.proteines)], ['Lipides', g(m.lipides)], ['Glucides', g(m.glucides)]].filter(function (c) { return c[1]; });
      h += '<div class="apports-detail">' + (cases.length ? '<div class="cases' + (cases.length === 2 ? ' deux' : '') + '">' + cases.map(function (c) { return '<div class="case"><span>' + c[0] + '</span><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div>' : '') +
        '<div class="doux">Recommandations de ton coach, à titre indicatif.</div></div>';
    }
    return h;
  }

  function estInstallee() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function estIphone() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }

  function blocInstallation() {
    if (estInstallee()) { return ''; }
    if (etat.installer) {
      return '<section class="bloc"><h2 class="rubrique">Installer l’appli</h2><button type="button" class="btn clair press" data-action="installer">Ajouter à l’écran d’accueil' + ICONE.droite + '</button></section>';
    }
    if (estIphone()) {
      return '<section class="bloc"><h2 class="rubrique">Installer l’appli</h2><p style="margin:0;line-height:1.5">Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ». L’appli s’ouvrira ensuite comme les autres, et pourra t’envoyer le mot du coach.</p></section>';
    }
    return '';
  }

  function blocNotifications() {
    var N = window.TrempeNotif;
    if (!N || !N.disponible() || N.etat() !== 'a-demander' || !aff('motCoach')) { return ''; }
    return '<section class="bloc"><h2 class="rubrique">Le mot du coach chaque lundi</h2>' +
      '<button type="button" class="btn clair press" data-action="notifications">Recevoir une notification' + ICONE.cloche + '</button></section>';
  }

  // ---------- Progrès (repris de l'appli actuelle) ----------
  function dessinerProgres() {
    var el = $('#ecran-progres');
    if (!etat.d) { return; }
    if (window.TrempeProgres) { el.innerHTML = window.TrempeProgres.dessiner(etat.d); return; }
    el.innerHTML = '<header class="bandeau"><div class="ligne"><span>' + esc(etat.d.semaine && etat.d.semaine.libelle) + '</span></div><h1>Mes<br>progrès</h1></header>' +
      '<div class="vide">Tes objectifs, courbes et records arrivent ici dans la prochaine version.</div>';
  }

  // ---------- Séance (écran par-dessus) ----------
  function trouverSeance(id) { return seances().filter(function (s) { return String(s.id) === String(id); })[0] || null; }

  function ouvrirSeance(id) {
    var s = id ? trouverSeance(id) : seanceDuJour();
    if (!s) { toast('Aucune séance à afficher.'); return; }
    etat.seanceId = s.id;
    etat.ex = 0;
    dessinerSeance();
    var e = $('#ecran-seance');
    e.scrollTop = 0;
    e.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      e.classList.remove('cache'); e.classList.add('dessus');
      $('#' + (etat.onglet === 'progres' ? 'ecran-progres' : 'ecran-accueil')).classList.add('fond');
    });
    navActive('seance');
  }

  function fermerSeance() {
    var e = $('#ecran-seance');
    e.style.transform = '';
    e.classList.add('cache');
    e.setAttribute('aria-hidden', 'true');
    $('#ecran-accueil').classList.remove('fond');
    $('#ecran-progres').classList.remove('fond');
    etat.seanceId = null;
    oublierSeanceOuverte();
    navActive(etat.onglet);
  }

  function dessinerSeance() {
    var s = trouverSeance(etat.seanceId);
    var el = $('#ecran-seance');
    if (!s) { fermerSeance(); return; }
    noterSeanceOuverte();
    var muscu = s.type === 'muscu';
    var cartes = muscu ? (s.exercices || []) : (s.parties || []).filter(function (p) {
      if (/^Échauffement/i.test(p.titre || '') && !aff('echauffement')) { return false; }
      if (/^Consignes/i.test(p.titre || '') && !aff('consignes')) { return false; }
      return p.texte || p.zone || p.allure || p.fc;
    });
    var faits = muscu ? cartes.filter(function (e) { return e.fait; }).length : 0;
    var dj = dateIso(s.date);
    var h = '<header class="entete"><button type="button" class="retour press" data-action="fermer-seance" aria-label="Retour">' + ICONE.gauche + '</button>' +
      '<div class="t"><span class="type" style="color:' + (muscu ? 'var(--muscu)' : 'var(--course)') + '">' + (muscu ? 'Musculation' : 'Course') + (dj ? ' · ' + JOURS[dj.getDay()] + ' ' + jjmm(dj) : '') + '</span>' +
      '<span class="nom">' + esc(s.nom) + '</span></div>' +
      (muscu ? '<span class="compte"><span id="compte-faits">' + faits + ' / ' + cartes.length + '</span>' + (aff('minuteur') && texteChrono(s) ? '<button type="button" class="chrono press" id="chrono" data-action="chrono-menu" aria-label="Chrono de la séance : touche deux fois pour le remettre à zéro">' + texteChrono(s) + '</button>' : '') + '</span>' : (s.duree ? '<span class="compte">' + esc(s.duree) + ' min</span>' : '')) + '</header>';
    h += '<nav class="jours-seance" aria-label="Séances de la semaine">' + seances().map(function (x) {
      var dx = dateIso(x.date);
      return '<button type="button" class="press' + (x.type === 'muscu' ? ' m' : ' c') + '" data-action="changer-seance" data-id="' + esc(x.id) + '"' + (String(x.id) === String(s.id) ? ' aria-current="true"' : '') + '>' +
        '<span class="j">' + esc(dx ? JOURS[dx.getDay()] + ' ' + dx.getDate() : '') + '</span><span class="n">' + esc(x.nom) + '</span></button>';
    }).join('') + '</nav>';
    if (muscu && aff('minuteur') && !texteChrono(s)) { h += '<button type="button" class="btn centre press demarrer-chrono" data-action="chrono-demarrer">Démarrer ma séance' + ICONE.fleche + '</button>'; }
    if (muscu && aff('echauffement') && s.echauffement) { h += '<div class="echauffement"><b>Échauffement :</b> ' + esc(s.echauffement) + '</div>'; }
    if (muscu && aff('consignes') && s.consignes) { h += '<div class="echauffement"><b>Consignes :</b> ' + esc(s.consignes) + '</div>'; }
    if (!cartes.length) {
      h += '<div class="vide">Le contenu de cette séance n’est pas encore renseigné.</div>';
    } else {
      h += '<div class="rail-tete"><span class="rubrique" id="rail-compteur">' + (muscu ? 'Exercice' : 'Partie') + ' ' + (etat.ex + 1) + ' / ' + cartes.length + '</span>' +
        (cartes.length > 1 ? '<span class="doux" style="font-size:12px">Glisse pour changer</span>' : '') + '</div>';
      if (muscu) {
        etat.ex = Math.min(etat.ex, cartes.length - 1);
        h += '<div class="pile" id="pile">' + carteExercice(cartes[etat.ex], etat.ex) + '</div>';
      } else {
        h += '<div class="rail" id="rail">';
        cartes.forEach(function (c, i) { h += carteCourse(c, i, s); });
        h += '</div>';
      }
      if (cartes.length > 1) {
        h += '<div class="points" id="points">';
        cartes.forEach(function (c, i) {
          h += '<span' + (i === etat.ex ? ' class="actif"' : '') + (muscu ? ' data-action="aller-exo" data-i="' + i + '" role="button" aria-label="Exercice ' + (i + 1) + '"' + (c.fait ? ' data-fait="1"' : '') : '') + '></span>';
        });
        h += '</div>';
      }
    }
    h += '<div class="actions">' +
      (cartes.length > 1 ? '<button type="button" class="carre press" data-action="precedent" aria-label="Précédent">' + ICONE.gauche + '</button>' : '') +
      '<button type="button" class="btn centre press" id="bouton-suivant" data-action="suivant">' + texteSuivant(etat.ex, cartes.length, muscu) + '</button></div>';
    el.innerHTML = h;
    var rail = $('#rail');
    if (rail) { rail.addEventListener('scroll', function () { surDefilement(rail, cartes.length, muscu); }, { passive: true }); }
    var pile = $('#pile');
    if (pile) { brancherGlissePile(pile); }
  }

  function carteExercice(e, i) {
    var avecRpe = rpeDemande(e);
    var prec = aff('precedente') && (e.precResultat || (avecRpe && e.precRpe)) ? 'Sem. préc. : ' + [e.precResultat, avecRpe && e.precRpe ? 'RPE ' + e.precRpe : ''].filter(function (x) { return x; }).join(' · ') : '';
    var cases = [];
    if (e.volume) { cases.push(['Volume', e.volume]); }
    if (e.charge) { cases.push(['Charge', e.charge]); }
    if (e.repos) { cases.push(['Repos', e.repos]); }
    if (avecRpe) { cases.push(['RPE visé', e.rpeVise]); }
    var h = '<article class="carte" aria-label="Exercice ' + (i + 1) + '">' +
      '<div class="haut"><span class="num">' + String(i + 1).padStart(2, '0') + '</span><span class="prec">' + esc(prec) + '</span></div>' +
      '<h3>' + esc(e.exercice) + '</h3>';
    if (cases.length) {
      h += '<div class="cases' + (cases.length === 2 ? ' deux' : '') + '">' + cases.map(function (c) { return '<div class="case"><span>' + c[0] + '</span><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div>';
    }
    var nS = aff('minuteur') ? nbSeries(e.volume) : 0;   // coche « Minuteur » : séries et repos
    if (nS) {
      var faitesS = Math.min(e._series || 0, nS);
      h += '<div class="series"><div class="pts">' + Array.from({ length: nS }, function (x, k) { return '<span' + (k < faitesS ? ' class="ok"' : '') + '></span>'; }).join('') + '</div>' +
        '<button type="button" class="btn ' + (faitesS >= nS ? 'clair ' : '') + 'centre press" data-action="serie" data-i="' + i + '"' + (faitesS >= nS ? ' disabled' : '') + '>' +
        (faitesS >= nS ? 'Toutes les séries faites' : 'Série ' + (faitesS + 1) + ' / ' + nS + ' terminée') + '</button></div>';
    }
    if (aff('consignes') && e.consignes) { h += '<p>' + esc(e.consignes) + '</p>'; }
    if (aff('precedente') && e.precCommentaire) { h += '<p class="doux">Semaine précédente : ' + esc(e.precCommentaire) + '</p>'; }
    if (aff('videos') && e.videoIntegree) { h += '<div class="video-integree"><iframe src="' + esc(e.videoIntegree) + '" title="Vidéo : ' + esc(e.exercice) + '" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'; }
    else if (aff('videos') && e.video) { h += '<a class="btn clair press" href="' + esc(e.video) + '" target="_blank" rel="noopener">Voir la vidéo' + ICONE.droite + '</a>'; }
    h += '<button type="button" class="coche press' + (e.fait ? ' oui' : '') + '" data-action="cocher" data-i="' + i + '" aria-pressed="' + (e.fait ? 'true' : 'false') + '">' +
      '<span class="boite">' + ICONE.coche + '</span>' + (e.fait ? 'Objectif atteint' : 'Marquer l’objectif atteint') + '</button>';
    if (avecRpe) {
      var vise = String(e.rpeVise).match(/(\d+)\D*$/); vise = vise ? Number(vise[1]) : 0;
      h += '<div class="rpe-ex"><span class="lib">Difficulté ressentie (RPE)<span class="doux"> · visé : ' + esc(e.rpeVise) + '</span></span>' +
        '<div class="puces">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
          return '<button type="button" class="puce press' + (n === vise ? ' vise' : '') + '" data-action="rpe-ex" data-i="' + i + '" data-n="' + n + '" aria-pressed="' + (Number(e.rpe) === n ? 'true' : 'false') + '">' + n + '</button>';
        }).join('') + '</div><span class="aide">1 très facile · 5 dur · 8 il en restait 2 · 10 maximal</span></div>';
    }
    h += '<label class="sr" for="com-' + i + '">Commentaire</label><textarea class="commentaire-exo" id="com-' + i + '" rows="2" data-commentaire="' + i + '" placeholder="' + (e.fait ? 'Un commentaire ?' : 'Si l’objectif n’est pas atteint : pourquoi ?') + '">' + esc(e.commentaire) + '</textarea>';
    return h + '</article>';
  }

  function carteCourse(p, i, s) {
    var h = '<article class="carte" aria-label="' + esc(p.titre) + '">' +
      '<div class="haut"><span class="num">' + String(i + 1).padStart(2, '0') + '</span></div>' +
      '<h3>' + esc(p.titre) + '</h3>';
    var cases = [];
    if (p.zone) { cases.push(['Zone', p.zone]); }
    var cible = cibleCourse(s, p);
    if (cible) { cases.push(cible); }
    if (cases.length) { h += '<div class="cases' + (cases.length === 2 ? ' deux' : '') + '">' + cases.map(function (c) { return '<div class="case"><span>' + c[0] + '</span><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div>'; }
    if (p.texte) { h += '<p>' + esc(p.texte) + '</p>'; }
    return h + '</article>';
  }

  // ---------- Minuteur muscu : chrono de séance, séries, repos (vibration, sans son) ----------
  function nbSeries(v) { var m = String(v || '').match(/^\s*(\d{1,2})\s*[×x*]/i); return m ? +m[1] : 0; }
  // « 2 min 30 », « 1 min », « 45 s », « 1'30 », « 1:30 », « 90 » -> secondes
  function secondesRepos(v) {
    var t = String(v || '').toLowerCase().replace(',', '.').trim(); if (!t) { return 0; }
    var m = t.match(/^(\d+)\s*(?:min|mn|'|:|m)\s*(\d+)?\s*(?:s|sec|")?$/);
    if (m) { return +m[1] * 60 + (m[2] ? +m[2] : 0); }
    m = t.match(/^(\d+)\s*(?:s|sec|secondes?|")?$/);
    if (m) { var n = +m[1]; return n <= 10 ? n * 60 : n; }
    return 0;
  }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function lireChrono() { try { return JSON.parse(localStorage.getItem('trempe_chrono') || 'null'); } catch (x) { return null; } }
  // Démarre avec le bouton « Démarrer ma séance », sinon à la première série terminée (jamais à la simple ouverture).
  function demarrerChrono(s, force) {
    if (!s || s.type !== 'muscu' || (!force && s.statut !== "Aujourd'hui")) { return; }
    var c = lireChrono();
    if (c && String(c.id) === String(s.id) && Date.now() - c.debut < 6 * 3600 * 1000) { return; }
    try { localStorage.setItem('trempe_chrono', JSON.stringify({ id: s.id, debut: Date.now() })); } catch (x) {}
  }
  function minutesChrono(s) { var c = lireChrono(); return c && s && String(c.id) === String(s.id) ? Math.max(1, Math.round((Date.now() - c.debut) / 60000)) : 0; }
  function texteChrono(s) { var c = lireChrono(); return c && s && String(c.id) === String(s.id) ? mmss((Date.now() - c.debut) / 1000) : ''; }
  function arreterChrono() { try { localStorage.removeItem('trempe_chrono'); } catch (x) {} }
  function alerteDuree(r) {
    var d = Number(r && r.duree) || 0;
    return r && r.dureeAuto && d > 120 ? '<div class="alerte" style="margin-top:6px">Durée calculée par le chrono : ' + d + ' min. C’est bien ça ? Corrige si besoin.</div>' : '';
  }

  // ---------- Séries faites et séance ouverte : gardées sur le téléphone ----------
  // Sans ça, revenir dans l'appli (changer de musique…) recharge les données et remet les séries à zéro.
  var CLE_SERIES = 'trempe_series', CLE_OUVERTE = 'trempe_seance_ouverte', DUREE_GARDE = 3 * 86400000;
  function lireJson(cle, def) { try { return JSON.parse(localStorage.getItem(cle) || 'null') || def; } catch (x) { return def; } }
  function ecrireJson(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (x) {} }
  function cleSerie(s, e, i) { return [s.date || '', s.id, e.ligne != null ? e.ligne : i, e.exercice || ''].join('|'); }
  function noterSeries(s, e, i) {
    var m = lireJson(CLE_SERIES, {}), t = Date.now();
    m[cleSerie(s, e, i)] = { n: e._series || 0, t: t };
    Object.keys(m).forEach(function (k) { if (!m[k] || t - m[k].t > DUREE_GARDE) { delete m[k]; } });
    ecrireJson(CLE_SERIES, m);
  }
  function reappliquerSeries() {
    var m = lireJson(CLE_SERIES, {});
    if (!Object.keys(m).length) { return; }
    seances().forEach(function (s) {
      (s.exercices || []).forEach(function (e, i) {
        var v = m[cleSerie(s, e, i)];
        if (v && v.n > (e._series || 0)) { e._series = v.n; }
      });
    });
  }
  function noterSeanceOuverte() { if (etat.seanceId != null) { ecrireJson(CLE_OUVERTE, { id: etat.seanceId, ex: etat.ex || 0, t: Date.now() }); } }
  function oublierSeanceOuverte() { try { localStorage.removeItem(CLE_OUVERTE); } catch (x) {} }
  // Au démarrage : si l'appli a été fermée par le téléphone pendant une séance (moins de 6 h), on la rouvre où elle en était.
  var dejaRouverte = false;
  function rouvrirSeanceSiBesoin() {
    if (dejaRouverte || etat.seanceId || !etat.d) { return; }
    dejaRouverte = true;
    var o = lireJson(CLE_OUVERTE, null);
    if (!o || Date.now() - o.t > 6 * 3600 * 1000 || !trouverSeance(o.id)) { return; }
    ouvrirSeance(o.id);
    if (o.ex) { etat.ex = o.ex; dessinerSeance(); }
  }

  var repos = null; // { fin, total, titre }
  function serieTerminee(i) {
    var s = trouverSeance(etat.seanceId); if (!s || !s.exercices || !s.exercices[i]) { return; }
    var e = s.exercices[i], n = nbSeries(e.volume);
    demarrerChrono(s, true);
    e._series = Math.min(n, (e._series || 0) + 1);
    noterSeries(s, e, i);
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (x) {} }
    var sec = secondesRepos(e.repos);
    if (e._series < n) {
      if (sec) { lancerRepos(sec, 'Série ' + (e._series + 1) + ' / ' + n + ' · ' + e.exercice); }
    } else {
      var suivant = s.exercices[i + 1];
      if (suivant && sec) { lancerRepos(sec, 'Ensuite : ' + suivant.exercice); }
      toast('Dernière série faite. Coche l’objectif s’il est atteint.');
    }
    var pile = $('#pile');
    if (!$('#chrono')) { dessinerSeance(); }
    else if (pile && etat.ex === i) { pile.innerHTML = carteExercice(e, i); }
  }
  function lancerRepos(sec, titre) { repos = { fin: Date.now() + sec * 1000, total: sec, titre: titre, fini: false }; dessinerRepos(); }
  function dessinerRepos() {
    var el = $('#repos'); if (!el) { return; }
    if (!repos) { el.hidden = true; el.innerHTML = ''; return; }
    var reste = (repos.fin - Date.now()) / 1000;
    if (reste <= 0 && !repos.fini) {
      repos.fini = true;
      if (navigator.vibrate) { try { navigator.vibrate([300, 150, 300]); } catch (x) {} }
      setTimeout(function () { if (repos && repos.fini) { repos = null; dessinerRepos(); } }, 4000);
    }
    el.hidden = false;
    el.classList.toggle('fini', !!repos.fini);
    el.innerHTML = '<div class="barre"><span style="width:' + (repos.fini ? 100 : Math.min(100, 100 - reste / repos.total * 100)) + '%"></span></div>' +
      '<div class="ligne"><div class="t"><span class="lib">' + (repos.fini ? 'C’est reparti' : 'Repos') + '</span><span class="titre">' + esc(repos.titre) + '</span></div>' +
      '<span class="temps">' + (repos.fini ? '0:00' : mmss(Math.ceil(reste))) + '</span></div>' +
      (repos.fini ? '' : '<div class="boutons"><button type="button" class="press" data-action="repos-plus">+ 15 s</button><button type="button" class="press" data-action="repos-passer">Passer le repos</button></div>');
  }
  setInterval(function () {
    if (repos) { dessinerRepos(); }
    var c = $('#chrono'); if (c && etat.seanceId) { c.textContent = etat.chronoConfirm > Date.now() ? 'Remettre à 0 ?' : texteChrono(trouverSeance(etat.seanceId)); }
  }, 500);

  function largeurCarte(rail) { var c = rail.querySelector('.carte'); return c ? c.getBoundingClientRect().width + 12 : rail.clientWidth; }

  function texteSuivant(i, n, muscu) { return i >= n - 1 ? (aff('retour') ? 'Terminer et faire mon retour' : 'Terminer ma séance') : (muscu ? 'Exercice suivant' : 'Partie suivante'); }
  function nbCartes() {
    var s = trouverSeance(etat.seanceId); if (!s) { return 0; }
    return s.type === 'muscu' ? (s.exercices || []).length : document.querySelectorAll('#rail .carte').length;
  }
  // Muscu : un exercice à la fois ; le suivant arrive par la droite, le précédent par la gauche.
  function montrerExercice(i, sens) {
    var s = trouverSeance(etat.seanceId), pile = $('#pile'); if (!s || !pile) { return; }
    var n = (s.exercices || []).length, j = Math.max(0, Math.min(n - 1, i));
    if (j === etat.ex && sens) { return; }
    etat.ex = j;
    noterSeanceOuverte();
    pile.innerHTML = carteExercice(s.exercices[j], j);
    var c = pile.firstChild;
    if (sens) { c.classList.add(sens > 0 ? 'entre-d' : 'entre-g'); }
    document.querySelectorAll('#points span').forEach(function (p, k) { p.classList.toggle('actif', k === j); });
    var t = $('#rail-compteur'); if (t) { t.textContent = 'Exercice ' + (j + 1) + ' / ' + n; }
    var b = $('#bouton-suivant'); if (b) { b.textContent = texteSuivant(j, n, true); }
    var top = pile.getBoundingClientRect().top, e = $('#ecran-seance');
    if (sens && top < 120) { e.scrollTo({ top: e.scrollTop + top - 130, behavior: 'smooth' }); }
  }
  function brancherGlissePile(pile) {
    var d = null;
    pile.addEventListener('touchstart', function (ev) { var t = ev.touches[0]; d = t.clientX < 28 ? null : { x: t.clientX, y: t.clientY }; }, { passive: true });
    pile.addEventListener('touchend', function (ev) {
      if (!d) { return; }
      var t = ev.changedTouches[0], dx = t.clientX - d.x, dy = t.clientY - d.y; d = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { allerA(etat.ex + (dx < 0 ? 1 : -1)); }
    });
  }

  function surDefilement(rail, n, muscu) {
    var i = Math.max(0, Math.min(n - 1, Math.round(rail.scrollLeft / largeurCarte(rail))));
    if (i === etat.ex) { return; }
    etat.ex = i;
    var pts = document.querySelectorAll('#points span');
    pts.forEach(function (p, k) { p.classList.toggle('actif', k === i); });
    var c = $('#rail-compteur'); if (c) { c.textContent = (muscu ? 'Exercice ' : 'Partie ') + (i + 1) + ' / ' + n; }
    var b = $('#bouton-suivant');
    if (b) { b.textContent = texteSuivant(i, n, muscu); }
  }

  function allerA(i) {
    if ($('#pile')) { montrerExercice(i, i > etat.ex ? 1 : -1); return; }
    var rail = $('#rail'); if (!rail) { return; }
    var n = rail.querySelectorAll('.carte').length;
    var j = Math.max(0, Math.min(n - 1, i));
    rail.scrollTo({ left: j * largeurCarte(rail), behavior: 'smooth' });
  }

  // RPE par exercice : coche « RPE par exercice » de l'Affichage, colonne RPE dans À remplir, et « RPE visé » rempli par le coach
  function rpeDemande(e) { return aff('rpe') && !!e.rpeOk && !!String(e.rpeVise || '').trim(); }
  function noterRpeExercice(i, n) {
    var s = trouverSeance(etat.seanceId); if (!s || !s.exercices) { return; }
    var e = s.exercices[i]; if (!e) { return; }
    e.rpe = Number(e.rpe) === n ? '' : n;
    garderEnMemoire();
    Api.envoyer('rpe', { seance: s.nom, ligne: e.ligne, exercice: e.exercice, rpe: e.rpe });
    dessinerSeance();
  }

  function cocher(i) {
    var s = trouverSeance(etat.seanceId); if (!s || !s.exercices) { return; }
    var e = s.exercices[i]; if (!e) { return; }
    e.fait = !e.fait;
    if (e.fait && navigator.vibrate) { try { navigator.vibrate(15); } catch (x) {} }
    Api.envoyer('cocher', { seance: s.nom, ligne: e.ligne, exercice: e.exercice, fait: e.fait });
    garderEnMemoire();
    var btn = document.querySelector('[data-action="cocher"][data-i="' + i + '"]');
    if (btn) {
      btn.classList.toggle('oui', e.fait);
      btn.setAttribute('aria-pressed', e.fait ? 'true' : 'false');
      btn.lastChild.textContent = e.fait ? 'Objectif atteint' : 'Marquer l’objectif atteint';
    }
    var pt = document.querySelector('#points [data-i="' + i + '"]'); if (pt) { if (e.fait) { pt.setAttribute('data-fait', '1'); } else { pt.removeAttribute('data-fait'); } }
    var c = $('#compte-faits'); if (c) { c.textContent = s.exercices.filter(function (x) { return x.fait; }).length + ' / ' + s.exercices.length; }
    if (e.fait && i < s.exercices.length - 1) { setTimeout(function () { allerA(i + 1); }, 450); }
  }

  var minuteursCommentaire = {};
  function commenter(i, texte) {
    var s = trouverSeance(etat.seanceId); if (!s || !s.exercices || !s.exercices[i]) { return; }
    s.exercices[i].commentaire = texte;
    garderEnMemoire();
    clearTimeout(minuteursCommentaire[i]);
    minuteursCommentaire[i] = setTimeout(function () {
      Api.envoyer('commenter', { seance: s.nom, ligne: s.exercices[i].ligne, exercice: s.exercices[i].exercice, commentaire: texte });
    }, 900);
  }

  function garderEnMemoire() { try { localStorage.setItem('trempe_donnees', JSON.stringify(etat.d)); } catch (x) {} }

  // ---------- Glisser depuis le bord gauche pour revenir ----------
  function brancherBordGauche() {
    var e = $('#ecran-seance');
    var depart = null;
    e.addEventListener('touchstart', function (ev) {
      var t = ev.touches[0];
      depart = t.clientX < 28 ? { x: t.clientX, y: t.clientY, dx: 0, suivi: false } : null;
    }, { passive: true });
    e.addEventListener('touchmove', function (ev) {
      if (!depart) { return; }
      var t = ev.touches[0];
      var dx = t.clientX - depart.x, dy = t.clientY - depart.y;
      if (!depart.suivi && Math.abs(dy) > Math.abs(dx)) { depart = null; return; }
      depart.suivi = true;
      depart.dx = Math.max(0, dx);
      e.style.transition = 'none';
      e.style.transform = 'translateX(' + depart.dx + 'px)';
    }, { passive: true });
    e.addEventListener('touchend', function () {
      if (!depart) { return; }
      e.style.transition = '';
      if (depart.dx > window.innerWidth * 0.3) { fermerSeance(); } else { e.style.transform = ''; }
      depart = null;
    });
  }

  // ---------- Zones 4-5 : repère allure ou FC (coche par séance dans l'onglet Coach, allure par défaut) ----------
  function zoneHaute(z) { return /(^|[^0-9])[45]([^0-9]|$)/.test(String(z || '')); }
  function seanceZoneHaute(s) { return !!(s && s.type !== 'muscu' && (s.parties || []).some(function (p) { return zoneHaute(p.zone); })); }
  function repereAllure(s) { return seanceZoneHaute(s) && s.repere !== 'fc'; }
  function ressembleBpm(v) { return /bpm|fc|^\s*[<>≤≥]?\s*\d{2,3}\s*([-–àa]\s*\d{2,3})?\s*$/i.test(String(v || '')); }
  // Zones 1 à 3 : FC (bpm). Zones 4 et 5 : allure, sauf si le coach a coché les bpm pour la séance.
  // La colonne « Allure / FC » de l'onglet Coach peut contenir « 4:59 – 4:36 /km  ·  159 – 167 bpm » : on sépare les deux.
  function decouperCible(v) {
    var r = { allure: '', fc: '' };
    String(v || '').split(/\s+·\s+/).forEach(function (m) {
      if (/\/\s*km|min\s*\/|\d+[:']\d\d/i.test(m) && !/bpm/i.test(m)) { r.allure = r.allure || m.trim(); }
      else if (ressembleBpm(m)) { r.fc = r.fc || m.trim(); }
    });
    return r;
  }
  function cibleCourse(s, p) {
    var g = decouperCible(p.allure);
    var allure = p.allureCible || g.allure, fc = p.fc || g.fc;
    if (zoneHaute(p.zone) && !(s && s.repere === 'fc') && allure) { return ['Allure cible', allure]; }
    return fc ? ['FC cible', fc] : null; // allure inconnue (pas de VMA) : on montre la FC
  }
  // Contenu prévu proposé dans le retour (le client le corrige s'il a fait autrement)
  function contenuPrevu(s) {
    if (!s) { return ''; }
    if (s.contenu) { return s.contenu; }
    if (s.type === 'muscu') {
      return (s.exercices || []).map(function (e) { return e.exercice + (e.volume ? ' · ' + e.volume : '') + (e.charge ? ' · ' + e.charge : ''); }).join('\n');
    }
    var corps = (s.parties || []).filter(function (p) { return /corps/i.test(p.titre || ''); })[0] || (s.parties || [])[1] || null;
    if (!corps) { return s.nom || ''; }
    var c = cibleCourse(s, corps);
    return [corps.texte, corps.zone, c && c[1]].filter(function (x) { return x; }).join(' · ');
  }
  function seanceDeLibelle(lib) { return seances().filter(function (x) { return x.libelleListe === lib; })[0] || null; }
  function typeDeSeance(s, d) { return s.type === 'muscu' ? 'Musculation' : ((d.retour && d.retour.typeParDefaut) || 'Course'); }
  // « 4:35 », « 4.35 », « 4'35 », « 4 35 » -> « 4:35 »
  function allureLue(v) {
    var m = String(v || '').trim().match(/^(\d{1,2})\s*[:.,'’h ]\s*(\d{1,2})\s*("|”|'')?\s*(\/?\s*km)?$/i);
    if (!m) { return null; }
    var sec = +m[2]; if (m[2].length === 1) { sec = sec * 10; }
    if (sec > 59 || +m[1] < 2 || +m[1] > 15) { return null; }
    return m[1] + ':' + String(sec).padStart(2, '0');
  }

  // ---------- Panneau de retour ----------
  // ---------- Retours gardés pour plus tard (brouillons sur le téléphone) ----------
  function lireBrouillons() { try { return JSON.parse(localStorage.getItem('trempe_brouillons') || '{}') || {}; } catch (x) { return {}; } }
  function ecrireBrouillons(b) { try { localStorage.setItem('trempe_brouillons', JSON.stringify(b)); } catch (x) {} }
  function garderBrouillon(r) {
    if (!r) { return; }
    var b = lireBrouillons();
    if (r.cle && r.cle !== r.prevue) { delete b[r.cle]; }
    r.cle = r.prevue; r.gardeLe = Date.now();
    b[r.prevue] = r; ecrireBrouillons(b);
  }
  function oublierBrouillon(r) { var b = lireBrouillons(); delete b[r.prevue]; if (r.cle) { delete b[r.cle]; } ecrireBrouillons(b); }
  function brouillonsListe() {
    var b = lireBrouillons();
    return Object.keys(b).map(function (k) { return b[k]; }).sort(function (x, y) { return (y.gardeLe || 0) - (x.gardeLe || 0); });
  }
  function retourSaisi(r) {
    return !!(r && (r.duree && !r.dureeAuto && !r.preDuree || r.rpe || r.sommeil || r.objectif || String(r.commentaire || '').trim() || r.distance || r.fcMoy || r.fcMax || r.allure && !r.preAllure || r.realise !== r.prevuTexte || r.douleur === 'Oui' || r.tTemps || r.tFc || r.tDist || Object.keys(r.tp || {}).some(function (k) { return r.tp[k]; }) || Object.keys(r.supp || {}).some(function (k) { var v = r.supp[k]; return Array.isArray(v) ? v.length : v; })));
  }

  // Valeurs proposées d'après la séance prévue : en italique tant que le client n'y a pas touché (r.preDuree, r.preAllure).
  function cibleAllure(sp) {
    return ((sp && sp.parties || []).map(function (p) { var c = zoneHaute(p.zone) ? cibleCourse(sp, p) : null; return c && c[0] === 'Allure cible' ? c[1] : ''; }).filter(function (x) { return x; })[0]) || '';
  }
  // « 4:50 à 5:00 /km » -> 4:55 (milieu de la fourchette), pour qu'elle passe le contrôle de l'allure à l'envoi
  function allureProposee(sp) {
    var t = (cibleAllure(sp).match(/\d{1,2}[:']\d{2}/g) || []).map(function (x) { var m = x.split(/[:']/); return +m[0] * 60 + +m[1]; });
    if (!t.length) { return ''; }
    var sec = Math.round(t.reduce(function (a, b) { return a + b; }, 0) / t.length);
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function preremplir(r, sp) {
    if (!r.duree || r.preDuree) {   // une durée tapée par le client n'est jamais écrasée
      var c = minutesChrono(sp);
      r.duree = c || (sp && nombre(sp.dureePrevue || sp.duree)) || ''; r.dureeAuto = !!c; r.preDuree = !!r.duree;   // dureePrevue : envoyée par le script (20/12), jamais montrée sur les cartes
    }
    r.allure = repereAllure(sp) ? allureProposee(sp) : ''; r.preAllure = !!r.allure;
  }

  function ouvrirRetour(seance, cleBrouillon) {
    if (!aff('retour')) { return; }   // coche « Mon retour » décochée
    var d = etat.d || {};
    var s = seance || seanceDuJour();
    var prev = (d.retour && d.retour.seancesPrevues) || [];
    var br = lireBrouillons();
    if (cleBrouillon && br[cleBrouillon]) { etat.retour = br[cleBrouillon]; }
    else if (seance && br[seance.libelleListe]) { etat.retour = br[seance.libelleListe]; }
    else if (!seance && !etat.retour && s && br[s.libelleListe]) { etat.retour = br[s.libelleListe]; }
    else if (!(etat.retour && !seance)) {
      var lib = s && prev.indexOf(s.libelleListe) >= 0 ? s.libelleListe : (prev[0] || '');
      var sp = seanceDeLibelle(lib);
      etat.retour = {
        date: isoDe(new Date()),
        prevue: lib,
        realise: contenuPrevu(sp), prevuTexte: contenuPrevu(sp),
        type: sp ? typeDeSeance(sp, d) : ((d.retour && d.retour.typeParDefaut) || ''),
        duree: '', rpe: null, sommeil: null, douleur: 'Non', ou: '', intensite: null,
        distance: '', denivele: '', fcMoy: '', fcMax: '', allure: '', objectif: null, commentaire: '',
        tTemps: '', tFc: '', tDist: '', tp: {}, supp: {}
      };
      preremplir(etat.retour, sp);
    }
    etat.retour.aConfirmer = null;
    dessinerRetour();
    $('#panneau').classList.add('ouvert');
    $('#voile').classList.add('ouvert');
  }

  // Fermer le panneau sans envoyer : ce qui a été saisi est gardé pour plus tard.
  function fermerRetour(garder) {
    if (garder && etat.retour && (garder === 'toujours' || retourSaisi(etat.retour))) {
      var s0 = seanceDeLibelle(etat.retour.prevue), c0 = lireChrono();
      if (c0 && s0 && String(c0.id) === String(s0.id)) { arreterChrono(); }
      garderBrouillon(etat.retour);
      etat.retour = null;
      dessinerAccueil();
      if (garder === 'toujours') { toast('Ton retour t’attend sur l’accueil.'); }
    }
    $('#panneau').classList.remove('ouvert');
    $('#voile').classList.remove('ouvert');
    $('#panneau').style.transform = '';
  }

  function estCourse(r) { return !/muscu|renfo/i.test(r.type || ''); }
  // Séance de test choisie dans le retour : '24' (test 2,4 km / contre-la-montre), '20' (test au seuil de 20 min) ou ''.
  function testDe(r) {
    var sp = seanceDeLibelle(r.prevue);
    var n = (String(r.prevue || '').replace(/^\s*\d{1,2}\/\d{1,2}\s*[–-]\s*/, '') + ' ' + (sp ? sp.nom : '')).toLowerCase();
    if (!/test/.test(n)) { return ''; }
    if (/2[,.]?4|contre|vma|vo2|cooper/.test(n)) { return '24'; }
    if (/seuil|20 ?min|20'/.test(n)) { return '20'; }
    return '';
  }
  // Tests physiques notés depuis n'importe quel retour (profils Course et Mixte) : ils alimentent le radar du coach.
  var TESTS_PHY = [
    ['sprint', 'Sprint 30 m', 'Ton meilleur temps sur 30 m (secondes)', '4,85', 'Départ arrêté, chrono déclenché au premier pas.'],
    ['bonds', '5 bonds', 'Distance totale de tes 5 bonds (mètres)', '11,4', 'Pieds joints au départ, 5 bonds enchaînés, mesure à l’arrivée.'],
    ['chaise', 'Chaise', 'Temps tenu contre le mur (secondes)', '95', 'Cuisses parallèles au sol, dos collé au mur, jusqu’à l’arrêt.']
  ];
  function testsPhyPossibles() {
    var c = (etat.d && etat.d.client) || {};
    return c.variante !== 'Muscu' && aff('testsPhy');   // coche « Tests physiques » de l'onglet Affichage
  }

  function puces(nom, valeurs, choisie, classe) {
    return '<div class="puces ' + (classe || '') + '">' + valeurs.map(function (v) {
      return '<button type="button" class="puce press" data-puce="' + nom + '" data-valeur="' + esc(v) + '" aria-pressed="' + (String(choisie) === String(v) ? 'true' : 'false') + '">' + esc(v) + '</button>';
    }).join('') + '</div>';
  }

  // ---------- Carte des douleurs (28/12) : le client touche l'endroit exact ; coche « Carte des douleurs » de l'Affichage ----------
  function carteDouleurs(r) {
    var C = window.TrempeCorps, v = r.dVue || 'face', pts = r.dPts || [];
    var choix = function (action, l, pris, cls) {
      return '<div class="puces ' + cls + '">' + l.map(function (x) {
        return '<button type="button" class="puce press puce-texte" data-action="' + action + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (pris(x[0]) ? 'true' : 'false') + '">' + esc(x[1]) + '</button>';
      }).join('') + '</div>';
    };
    var dans = function (l) { return function (x) { return (l || []).indexOf(x) >= 0; }; };
    var h = '<div class="champ"><span class="lib">Où as-tu eu mal ?</span><span class="aide">Touche l’endroit exact. Retouche un point pour l’enlever.</span>' +
      choix('d-vue', [['face', 'De face'], ['dos', 'De dos']], function (x) { return x === v; }, 'd2') +
      '<div class="corps-cotes"><span>' + (v === 'face' ? 'Ta droite' : 'Ta gauche') + '</span><span>' + (v === 'face' ? 'Ta gauche' : 'Ta droite') + '</span></div>' +
      C.svg(v, pts, 10, 'class="corps-carte" data-action="d-corps" role="img" aria-label="Corps vu de ' + v + '"') +
      '<label class="sr" for="r-dzone">Choisir l’endroit dans une liste</label><select id="r-dzone" class="corps-liste" data-champ="dZone"><option value="">Ou choisis dans la liste</option>' +
      C.ZONES[v].map(function (z) { return '<option>' + esc(z[0]) + '</option>'; }).join('') + '</select>' +
      '<div class="corps-choix" aria-live="polite">' + (r.ou ? esc(r.ou) : 'Aucun endroit touché') + '</div></div>';
    h += '<div class="champ"><span class="lib">Intensité de la douleur (1 à 10)</span>' + puces('intensite', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], r.intensite) + '</div>';
    h += '<div class="champ"><span class="lib">Quand as-tu eu mal ?</span>' + choix('d-moment', MOMENTS_DOULEUR.map(function (x) { return [x, x]; }), dans(r.dMoments), 'd2') + '</div>';
    var exos = exosDouleur(r);
    if (dans(r.dMoments)('Pendant') && exos.length) {
      h += '<div class="champ"><span class="lib">' + (estCourse(r) ? 'À quel moment de la course ?' : 'Sur quel exercice ?') + '</span>' + choix('d-exo', exos.map(function (x) { return [x, x]; }), dans(r.dExos), 'd2') + '</div>';
    }
    return h;
  }
  var MOMENTS_DOULEUR = ['Déjà avant', 'Pendant', 'Juste après', 'Le lendemain'];
  function exosDouleur(r) {
    if (estCourse(r)) { return ['Au début', 'Au milieu', 'À la fin']; }
    var sp = r.prevue === 'Autre séance (non prévue)' ? null : seanceDeLibelle(r.prevue);
    return ((sp && sp.exercices) || []).map(function (e) { return e.exercice; }).filter(function (n, i, l) { return n && l.indexOf(n) === i; });
  }
  function poserDouleur(r, x, y) {
    var v = r.dVue || 'face', pts = r.dPts || [];
    var pres = pts.filter(function (p) { return p.v === v && Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2) < 196; })[0];
    r.dPts = pres ? pts.filter(function (p) { return p !== pres; }) : pts.concat({ v: v, x: Math.round(x), y: Math.round(y) });
    r.ou = window.TrempeCorps.noms(r.dPts).join(', ');
  }
  // Touche la carte, la vue, le moment ou l'exercice ; renvoie vrai si le panneau est à redessiner.
  function clicDouleur(a, b, ev) {
    var r = etat.retour, val = b.getAttribute('data-v');
    if (a === 'd-vue') { r.dVue = val; return true; }
    if (a === 'd-corps') {
      var c = b.getBoundingClientRect();
      poserDouleur(r, (ev.clientX - c.left) / c.width * 240, (ev.clientY - c.top) / c.height * 410);
      return true;
    }
    var cle = a === 'd-moment' ? 'dMoments' : 'dExos', l = r[cle] || [];
    r[cle] = l.indexOf(val) >= 0 ? l.filter(function (x) { return x !== val; }) : l.concat(val);
    return true;
  }
  // Ce qui part avec le retour : seulement si douleur = Oui et carte affichée
  function envoiDouleur(r) {
    if (r.douleur !== 'Oui' || !aff('carteDouleurs')) { return {}; }
    var m = MOMENTS_DOULEUR.filter(function (x) { return (r.dMoments || []).indexOf(x) >= 0; });
    var e = m.indexOf('Pendant') >= 0 ? exosDouleur(r).filter(function (x) { return (r.dExos || []).indexOf(x) >= 0; }) : [];
    return { douleurEndroit: window.TrempeCorps.texte(r.dPts || []), douleurMoments: m, douleurExercices: e.join(', ') };
  }

  function dessinerRetour(erreur) {
    var r = etat.retour, d = etat.d || {};
    var prev = (d.retour && d.retour.seancesPrevues) || [];
    var types = (d.retour && d.retour.types) || ['Course', 'Musculation', 'Autre'];
    var dj = dateIso(r.date);
    var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h2>Mon retour</h2><span class="doux">' + (dj ? jjmm(dj) : '') + '</span></div>';
    if (erreur) { h += '<div class="erreur-champ" role="alert">' + esc(erreur) + '</div>'; }
    var sp = seanceDeLibelle(r.prevue);
    var autre = r.prevue === 'Autre séance (non prévue)';
    // 1. Date
    h += '<div class="champ"><label for="r-date">Date</label><input type="date" id="r-date" data-champ="date" value="' + esc(r.date) + '"></div>';
    // 2. Séance : choix dans la liste + contenu modifiable
    h += '<div class="champ"><label for="r-prevue">Séance</label><select id="r-prevue" data-champ="prevue">' +
      prev.map(function (p) { return '<option' + (p === r.prevue ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') +
      '<option' + (autre ? ' selected' : '') + '>Autre séance (non prévue)</option></select>' +
      '<label class="sr" for="r-realise">Ce que tu as fait</label>' +
      '<textarea id="r-realise" class="realise' + (!autre && r.realise && r.realise === r.prevuTexte ? ' pre-rempli' : '') + '" data-champ="realise" rows="3" placeholder="' + (autre ? 'Décris la séance que tu as faite' : 'Ce que tu as fait') + '">' + esc(r.realise) + '</textarea>' +
      '<span class="aide">' + (autre ? 'Décris la séance que tu as faite.' : (r.realise !== r.prevuTexte ? 'Séance modifiée : ton coach verra ce que tu as changé.' : 'Tu as fait autrement ? Corrige le texte.')) + '</span></div>';
    if (autre) { h += '<div class="champ"><span class="lib">Type de séance</span>' + puces('type', types, r.type, types.length === 2 ? 'd2' : 'd3') + '</div>'; }
    // 3. Commentaire
    h += '<div class="champ"><label for="r-com">Commentaire</label><textarea id="r-com" data-champ="commentaire" placeholder="Ce que tu veux dire à ton coach">' + esc(r.commentaire) + '</textarea></div>';
    // 4. Le reste
    var tst = autre ? '' : testDe(r), tout = tst ? ' de toute la séance' : '';
    h += '<div class="champ"><label for="r-duree">' + (tst ? 'Durée de toute la séance (min), échauffement et retour au calme compris' : 'Durée (min)') + '</label><input type="number" inputmode="numeric" id="r-duree"' + (r.preDuree ? ' class="pre-rempli"' : '') + ' data-champ="duree" value="' + esc(r.duree) + '" placeholder="ex. 45">' +
      '<span class="aide">En minutes arrondies, sans les secondes.' + (tst ? ' Ton résultat de test se note plus bas, dans « Ton résultat de test ».' : '') + '</span>' + alerteDuree(r) + '</div>';
    h += '<div class="champ"><span class="lib">Difficulté de toute la séance (1 à 10)</span>' + puces('rpe', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], r.rpe) +
      '<span class="repere">Note environ 30 minutes après. 1 très très facile · 3 modéré · 5 dur · 7 très dur · 9 presque maximal · 10 maximal. Repères : endurance fondamentale 2-3, tempo 4-5, seuil 6-8, VMA 8-9.</span></div>';
    if (estCourse(r)) {
      h += '<div class="deux-col"><div class="champ"><label for="r-dist">Distance' + tout + ' (km)</label><input type="text" inputmode="decimal" id="r-dist" data-champ="distance" value="' + esc(r.distance) + '" placeholder="ex. 8,5"></div>' +
        '<div class="champ"><label for="r-dp">Dénivelé + (m)</label><input type="number" inputmode="numeric" id="r-dp" data-champ="denivele" value="' + esc(r.denivele) + '" placeholder="ex. 120"></div></div>';
      if (!autre && repereAllure(sp)) {
        h += '<div class="champ"><label for="r-allure">Allure tenue sur les efforts (min/km)</label><input type="text" inputmode="decimal" id="r-allure"' + (r.preAllure ? ' class="pre-rempli"' : '') + ' data-champ="allure" value="' + esc(r.allure) + '" placeholder="ex. 4:35">' +
          '<span class="aide">Moyenne des fractions, sans les récupérations.</span></div>';
      }
      h += '<div class="deux-col"><div class="champ"><label for="r-fcm">FC moyenne' + tout + '</label><input type="number" inputmode="numeric" id="r-fcm" data-champ="fcMoy" value="' + esc(r.fcMoy) + '" placeholder="ex. 145"></div>' +
        '<div class="champ"><label for="r-fcx">FC max' + tout + '</label><input type="number" inputmode="numeric" id="r-fcx" data-champ="fcMax" value="' + esc(r.fcMax) + '" placeholder="ex. 170"></div></div>';
    }
    // Résultat du test (séance de test) : il part tout seul dans « Mes tests », rien à noter ailleurs
    if (tst) {
      h += '<div class="encadre-test"><span class="rubrique">Ton résultat de test</span>';
      if (tst === '24') {
        h += '<div class="champ"><label for="r-tt">Ton temps sur les 2,4 km (min:s)</label><input type="text" inputmode="decimal" id="r-tt" data-champ="tTemps" value="' + esc(r.tTemps || '') + '" placeholder="ex. 10:45"></div>';
      } else {
        h += '<div class="deux-col"><div class="champ"><label for="r-tf">Ta FC moyenne sur les 20 min (bpm)</label><input type="number" inputmode="numeric" id="r-tf" data-champ="tFc" value="' + esc(r.tFc || '') + '" placeholder="ex. 172"></div>' +
          '<div class="champ"><label for="r-td">Ta distance sur les 20 min (km)</label><input type="text" inputmode="decimal" id="r-td" data-champ="tDist" value="' + esc(r.tDist || '') + '" placeholder="ex. 4,6"></div></div>';
      }
      h += '<div class="champ"><span class="aide">Seulement la partie test, sans l’échauffement ni le retour au calme.</span></div></div>';
    }
    // Tests physiques prévus par le coach avant une séance : coche ceux que tu as faits
    if (testsPhyPossibles()) {
      var tp = r.tp || {};
      h += '<div class="champ"><span class="lib">Test physique fait pendant cette séance ?</span>' +
        '<div class="puces d3">' + TESTS_PHY.map(function (t) {
          return '<button type="button" class="puce press" data-action="test-phy" data-v="' + t[0] + '" aria-pressed="' + (tp[t[0]] ? 'true' : 'false') + '">' + esc(t[1]) + '</button>';
        }).join('') + '</div><span class="aide">Seulement si ton coach en a prévu un. Sinon, ne coche rien.</span></div>';
      TESTS_PHY.forEach(function (t) {
        if (!tp[t[0]]) { return; }
        h += '<div class="encadre-test"><span class="rubrique">' + esc(t[1]) + '</span><div class="champ"><label for="r-p' + t[0] + '">' + esc(t[2]) + '</label>' +
          '<input type="text" inputmode="decimal" id="r-p' + t[0] + '" data-champ="p_' + t[0] + '" value="' + esc(r['p_' + t[0]] || '') + '" placeholder="ex. ' + t[3] + '">' +
          '<span class="aide">' + esc(t[4]) + '</span></div></div>';
      });
    }
    h += '<div class="champ"><span class="lib">Objectif de la séance atteint ?</span>' + puces('objectif', ['Oui', 'Non'], r.objectif, 'd2') + '</div>';
    h += '<div class="champ"><span class="lib">Qualité du sommeil la nuit dernière (1 à 10)</span>' + puces('sommeil', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], r.sommeil) + '</div>';
    h += '<div class="champ"><span class="lib">As-tu ressenti une douleur ?</span>' + puces('douleur', ['Non', 'Oui'], r.douleur, 'd2') + '</div>';
    if (r.douleur === 'Oui' && aff('carteDouleurs')) { h += carteDouleurs(r); }
    else if (r.douleur === 'Oui') {
      h += '<div class="champ"><label for="r-ou">Où ?</label><input id="r-ou" data-champ="ou" value="' + esc(r.ou) + '" placeholder="ex. Genou gauche"></div>';
      h += '<div class="champ"><span class="lib">Intensité de la douleur (1 à 10)</span>' + puces('intensite', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], r.intensite) + '</div>';
    }
    // Questions du formulaire que l'écran ne pose pas (05/12) : questions ajoutées par le coach, puis « Mon cycle »
    var qs = (d.retour && d.retour.questions) || [];
    var qAutres = qs.filter(function (q) { return !q.cycle; }), qCycle = aff('cycle') && !d.monCycle ? qs.filter(function (q) { return q.cycle; }) : [];
    if (qAutres.length) { h += '<h3 class="rubrique sous-titre-retour">Autres questions</h3>' + qAutres.map(function (q) { return questionSupp(q, r); }).join(''); }
    if (qCycle.length) {
      h += '<div class="encadre-cycle"><h3 class="rubrique sous-titre-retour">Mon cycle</h3><span class="aide">Réponds seulement si quelque chose a changé depuis ton dernier retour (par exemple tes nouvelles règles).</span>' +
        qCycle.map(function (q) { return questionSupp(q, r); }).join('') + '</div>';
    }
    // Type : automatique d'après la séance choisie ; demandé seulement pour une séance non prévue
    if (r.aConfirmer) {
      var quoi = r.aConfirmer.join(' et ');
      h += '<div class="encadre-test" role="alert"><span class="rubrique">' + esc(quoi.charAt(0).toUpperCase() + quoi.slice(1)) + ' : tu as fait comme prévu ?</span>' +
        '<button type="button" class="btn centre press" data-action="confirmer-prevu">Oui, comme prévu</button>' +
        '<button type="button" class="btn clair centre press" data-action="corriger-prevu">Je corrige</button></div>';
    } else { h += '<button type="button" class="btn centre press" data-action="envoyer-retour">Envoyer mon retour</button>'; }
    h += '<button type="button" class="btn clair centre press" data-action="retour-plus-tard">Faire mon retour plus tard</button>';
    $('#panneau-corps').innerHTML = h;
    ajusterHauteur($('#r-realise'));
  }
  // Une question du formulaire Google (texte, paragraphe, date, choix, cases, échelle), réponse gardée dans r.supp[id]
  function questionSupp(q, r) {
    var v = (r.supp || {})[q.id], id = 'r-q' + q.id;
    var lib = esc(q.titre) + (q.requis && !q.cycle ? ' *' : '');
    var aide = q.aide ? '<span class="aide">' + esc(q.aide) + '</span>' : '';
    if (q.type === 'texte' || q.type === 'date') {
      return '<div class="champ"><label for="' + id + '">' + lib + '</label><input id="' + id + '" type="' + (q.type === 'date' ? 'date' : 'text') + '" data-supp="' + esc(q.id) + '" value="' + esc(v || '') + '">' + aide + '</div>';
    }
    if (q.type === 'paragraphe') {
      return '<div class="champ"><label for="' + id + '">' + lib + '</label><textarea id="' + id + '" data-supp="' + esc(q.id) + '">' + esc(v || '') + '</textarea>' + aide + '</div>';
    }
    var vals = q.type === 'echelle' ? [] : (q.choix || []);
    if (q.type === 'echelle') { for (var n = Number(q.min) || 0; n <= (Number(q.max) || 0); n++) { vals.push(String(n)); } }
    var multi = q.type === 'cases';
    var cols = vals.length === 2 ? 'd2' : (vals.length === 3 ? 'd3' : (vals.every(function (x) { return String(x).length <= 3; }) ? '' : 'd2'));
    var h = '<div class="champ"><span class="lib">' + lib + '</span>' + (q.type === 'echelle' && (q.gauche || q.droite) ? '<span class="aide">' + esc(q.min + ' ' + (q.gauche || '') + ' · ' + q.max + ' ' + (q.droite || '')) + '</span>' : '') +
      '<div class="puces ' + cols + '">' + vals.map(function (x) {
        var choisi = multi ? (v || []).indexOf(String(x)) >= 0 : String(v) === String(x);
        return '<button type="button" class="puce press puce-texte" data-action="supp-' + (multi ? 'case' : 'choix') + '" data-q="' + esc(q.id) + '" data-v="' + esc(x) + '" aria-pressed="' + (choisi ? 'true' : 'false') + '">' + esc(x) + '</button>';
      }).join('') + '</div>' + aide + '</div>';
    return h;
  }
  function ajusterHauteur(t) { if (!t) { return; } t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 320) + 'px'; }

  function nombre(v) { var n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? '' : n; }

  function envoyerRetour() {
    var r = etat.retour;
    if (!r.date) { dessinerRetour('Indique la date de la séance.'); return; }
    if (!nombre(r.duree)) { dessinerRetour('Indique la durée de la séance.'); $('#panneau-corps').scrollTop = 0; return; }
    if (!r.rpe) { dessinerRetour('Indique la difficulté de la séance (1 à 10).'); $('#panneau-corps').scrollTop = 0; return; }
    if (!r.sommeil) { dessinerRetour('Indique la qualité de ton sommeil la nuit dernière (1 à 10).'); return; }
    var autre = r.prevue === 'Autre séance (non prévue)';
    if (autre && !String(r.realise || '').trim()) { dessinerRetour('Décris la séance que tu as faite.'); $('#panneau-corps').scrollTop = 0; return; }
    var course = estCourse(r);
    var sp = seanceDeLibelle(r.prevue);
    var avecAllure = course && !autre && repereAllure(sp);
    var allure = '';
    if (avecAllure && String(r.allure || '').trim()) {
      allure = allureLue(r.allure);
      if (!allure) { dessinerRetour('Allure à écrire en minutes:secondes, par exemple 4:35.'); $('#panneau-corps').scrollTop = 0; return; }
    }
    // Résultats de test : envoyés après le retour, vers « Mes tests » (même date déjà notée : pas de doublon)
    var tests = [], tst = autre ? '' : testDe(r);
    if (tst === '24' && String(r.tTemps || '').trim()) {
      var tt = String(r.tTemps).trim().replace(/[.,'’ ]/, ':');
      if (!/^\d{1,2}:\d{2}$/.test(tt)) { dessinerRetour('Temps du test à écrire comme 10:45.'); return; }
      tests.push({ type: 'temps', temps: tt, date: r.date, commentaire: '' });
    }
    if (tst === '20' && (String(r.tFc || '').trim() || String(r.tDist || '').trim())) {
      var tf = nombre(r.tFc);
      if (!tf || tf < 100 || tf > 230) { dessinerRetour('Indique ta FC moyenne sur les 20 min (ex. 172).'); return; }
      tests.push({ type: 'fc', fc: tf, distance: String(r.tDist || '').trim(), date: r.date });
    }
    if (testsPhyPossibles()) {
      var manque = '';
      TESTS_PHY.forEach(function (t) {
        if (!(r.tp || {})[t[0]]) { return; }
        var val = nombre(r['p_' + t[0]]);
        if (!val) { manque = manque || t[1]; return; }
        tests.push({ type: 'physique', test: t[0], valeur: val, date: r.date });
      });
      if (manque) { dessinerRetour('Indique ton résultat au test « ' + manque + ' », ou décoche-le.'); return; }
    }
    var qsReq = ((etat.d && etat.d.retour && etat.d.retour.questions) || []).filter(function (q) {
      var v = (r.supp || {})[q.id];
      return q.requis && !q.cycle && (v === undefined || v === '' || (Array.isArray(v) && !v.length));
    });
    if (qsReq.length) { dessinerRetour('Réponds à la question « ' + qsReq[0].titre + ' ».'); return; }
    // Durée ou allure proposées et jamais touchées : le client confirme qu'il a fait comme prévu
    var aConfirmer = [r.preDuree ? 'durée' : '', avecAllure && r.preAllure ? 'allure' : ''].filter(function (x) { return x; });
    if (aConfirmer.length) {
      r.aConfirmer = aConfirmer;
      dessinerRetour();
      var pc = $('#panneau-corps'); pc.scrollTop = pc.scrollHeight;
      return;
    }
    var nom = autre ? 'Autre séance' : (sp ? sp.nom : r.prevue.replace(/^\d\d\/\d\d\s*–\s*/, ''));
    var envoi = {
      date: r.date, nom: nom, prevue: r.prevue, type: r.type, duree: nombre(r.duree), rpe: r.rpe,
      contenuPrevu: autre ? '' : r.prevuTexte, contenuRealise: String(r.realise || '').trim(),
      modifiee: autre || String(r.realise || '').trim() !== String(r.prevuTexte || '').trim(),
      repere: avecAllure ? 'allure' : (seanceZoneHaute(sp) ? 'fc' : ''), allureEfforts: allure,
      sommeil: r.sommeil || '', douleur: r.douleur, ou: r.douleur === 'Oui' ? r.ou : '', intensite: r.douleur === 'Oui' ? (r.intensite || '') : '',
      commentaire: r.commentaire, objectif: r.objectif || '',
      distance: course ? nombre(r.distance) : '', denivele: course ? nombre(r.denivele) : '',
      fcMoy: course ? nombre(r.fcMoy) : '', fcMax: course ? nombre(r.fcMax) : '',
      supp: r.supp || {}   // questions du formulaire hors écran (cycle, questions ajoutées par le coach)
    };
    var douleur = envoiDouleur(r);   // carte des douleurs (28/12)
    Object.keys(douleur).forEach(function (k) { envoi[k] = douleur[k]; });
    var enLigne = navigator.onLine !== false;
    Api.envoyer('retour', envoi).then(function (res) {
      if (res && res.restants) { etat._attenteAnnoncee = true; dessinerAccueil(); }
      else if (!enLigne) { dessinerAccueil(); }
    });
    tests.forEach(function (t) { Api.envoyer('test', t); });
    // Mise à jour immédiate de la semaine
    seances().forEach(function (s) { if (s.libelleListe === r.prevue) { s.statut = 'Fait'; } });
    garderEnMemoire();
    var spc = seanceDeLibelle(r.prevue); var c0 = lireChrono();
    if (c0 && spc && String(c0.id) === String(spc.id)) { arreterChrono(); }
    oublierBrouillon(r);
    etat.retour = null;
    fermerRetour();
    dessinerAccueil();
    toast(enLigne ? 'Retour envoyé à ton coach.' : 'Pas de réseau : ton retour partira dès que le réseau revient.');
  }

  // Tirer le panneau vers le bas pour le fermer
  function brancherTirage() {
    var p = $('#panneau'), poignee = $('#poignee');
    var t = null;
    poignee.addEventListener('pointerdown', function (e) {
      t = { y: e.clientY, dy: 0 };
      try { poignee.setPointerCapture(e.pointerId); } catch (x) {}
      p.classList.add('tire');
    });
    poignee.addEventListener('pointermove', function (e) {
      if (!t) { return; }
      t.dy = Math.max(0, e.clientY - t.y);
      p.style.transform = 'translateY(' + t.dy + 'px)';
    });
    var fin = function () {
      if (!t) { return; }
      p.classList.remove('tire');
      p.style.transform = '';
      if (t.dy > 110) { fermerRetour(true); }
      t = null;
    };
    poignee.addEventListener('pointerup', fin);
    poignee.addEventListener('pointercancel', fin);
  }

  // ---------- Événements ----------
  function navActive(nom) {
    document.querySelectorAll('.nav button').forEach(function (b) {
      if (b.getAttribute('data-nav') === nom) { b.setAttribute('aria-current', 'page'); } else { b.removeAttribute('aria-current'); }
    });
  }

  function changerOnglet(nom) {
    if (etat.seanceId) { fermerSeance(); }
    etat.onglet = nom;
    $('#ecran-accueil').classList.toggle('onglet-cache', nom !== 'accueil');
    $('#ecran-progres').classList.toggle('onglet-cache', nom !== 'progres');
    navActive(nom);
  }

  function surClic(ev) {
    var b = ev.target.closest('[data-action],[data-nav],[data-puce]');
    if (!b) { return; }
    var nav = b.getAttribute('data-nav');
    if (nav) {
      if (nav === 'seance') { ouvrirSeance(null); } else { changerOnglet(nav); }
      return;
    }
    var puce = b.getAttribute('data-puce');
    if (puce) {
      var v = b.getAttribute('data-valeur');
      etat.retour[puce] = /^\d+$/.test(v) ? Number(v) : v;
      var haut = $('#panneau-corps').scrollTop;
      dessinerRetour();
      $('#panneau-corps').scrollTop = haut;
      return;
    }
    var a = b.getAttribute('data-action');
    if (a === 'test-phy' && etat.retour) {
      var k = b.getAttribute('data-v');
      etat.retour.tp = etat.retour.tp || {};
      etat.retour.tp[k] = !etat.retour.tp[k];
      var hautT = $('#panneau-corps').scrollTop;
      dessinerRetour();
      $('#panneau-corps').scrollTop = hautT;
      return;
    }
    if ((a === 'supp-choix' || a === 'supp-case') && etat.retour) {
      var q = b.getAttribute('data-q'), vq = b.getAttribute('data-v');
      etat.retour.supp = etat.retour.supp || {};
      if (a === 'supp-case') {
        var l = [].concat(etat.retour.supp[q] || []), k2 = l.indexOf(vq);
        if (k2 >= 0) { l.splice(k2, 1); } else { l.push(vq); }
        etat.retour.supp[q] = l;
      } else { etat.retour.supp[q] = etat.retour.supp[q] === vq ? '' : vq; }   // toucher le choix déjà pris l'enlève
      var hautQ = $('#panneau-corps').scrollTop;
      dessinerRetour();
      $('#panneau-corps').scrollTop = hautQ;
      return;
    }
    if (/^d-(vue|corps|moment|exo)$/.test(a) && etat.retour) {
      var hautD = $('#panneau-corps').scrollTop;
      clicDouleur(a, b, ev);
      dessinerRetour();
      $('#panneau-corps').scrollTop = hautD;
      return;
    }
    if (a === 'regles-enregistrer') { enregistrerRegles(); return; }
    if (a === 'ouvrir-seance') { ouvrirSeance(b.getAttribute('data-id')); }
    else if (a === 'fermer-seance') { fermerSeance(); }
    else if (a === 'apports') { etat.apportsOuverts = !etat.apportsOuverts; dessinerAccueil(); }
    else if (a === 'ouvrir-retour') { ouvrirRetour(null); }
    else if (a === 'precedent') { allerA(etat.ex - 1); }
    else if (a === 'suivant') {
      var n = nbCartes();
      if (etat.ex >= n - 1) { if (aff('retour')) { ouvrirRetour(trouverSeance(etat.seanceId)); } else { fermerSeance(); } } else { allerA(etat.ex + 1); }
    }
    else if (a === 'retour-plus-tard') { fermerRetour('toujours'); }
    else if (a === 'ouvrir-brouillon') { etat.retour = null; ouvrirRetour(null, b.getAttribute('data-cle')); }
    else if (a === 'aller-exo') { allerA(Number(b.getAttribute('data-i'))); }
    else if (a === 'serie') { serieTerminee(Number(b.getAttribute('data-i'))); }
    else if (a === 'chrono-demarrer') { demarrerChrono(trouverSeance(etat.seanceId), true); dessinerSeance(); }
    else if (a === 'chrono-menu') {
      if (etat.chronoConfirm > Date.now()) { etat.chronoConfirm = 0; arreterChrono(); dessinerSeance(); toast('Chrono remis à zéro. Démarre-le quand tu commences.'); }
      else { etat.chronoConfirm = Date.now() + 3000; b.textContent = 'Remettre à 0 ?'; }
    }
    else if (a === 'repos-plus' && repos) { repos.fin += 15000; repos.total += 15; dessinerRepos(); }
    else if (a === 'repos-passer') { repos = null; dessinerRepos(); }
    else if (a === 'changer-seance') {
      var ns = trouverSeance(b.getAttribute('data-id'));
      if (ns) { etat.seanceId = ns.id; etat.ex = 0; dessinerSeance(); $('#ecran-seance').scrollTop = 0; }
    }
    else if (a === 'cocher') { cocher(Number(b.getAttribute('data-i'))); }
    else if (a === 'rpe-ex') { noterRpeExercice(Number(b.getAttribute('data-i')), Number(b.getAttribute('data-n'))); }
    else if (a === 'envoyer-retour') { envoyerRetour(); }
    else if (a === 'confirmer-prevu' && etat.retour) { etat.retour.preDuree = etat.retour.preAllure = false; etat.retour.aConfirmer = null; envoyerRetour(); }
    else if (a === 'corriger-prevu' && etat.retour) {
      var champC = etat.retour.aConfirmer && etat.retour.aConfirmer[0] === 'allure' ? '#r-allure' : '#r-duree';
      etat.retour.aConfirmer = null;
      dessinerRetour();
      var el = $(champC); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
    }
    else if (a === 'installer' && etat.installer) { etat.installer.prompt(); etat.installer = null; dessinerAccueil(); }
    else if (a === 'notifications' && window.TrempeNotif) {
      window.TrempeNotif.activer().then(function (ok) {
        toast(ok ? 'C’est noté : le mot du coach arrivera le lundi matin.' : 'Notifications refusées. Tu peux les autoriser plus tard dans les réglages du téléphone.');
        dessinerAccueil();
      });
    }
    else if (a === 'mesures') { changerOnglet('progres'); }
    else if (a === 'profil-demo') {
      try { localStorage.setItem('trempe_demo_profil', b.getAttribute('data-profil')); localStorage.removeItem('trempe_donnees'); } catch (x) {}
      etat.retour = null;
      if (etat.seanceId) { fermerSeance(); }
      actualiser().then(function () { window.scrollTo(0, 0); $('#ecran-accueil').scrollTop = 0; });
    }
  }

  function surSaisie(ev) {
    var t = ev.target;
    var sq = t.getAttribute('data-supp');
    if (sq && etat.retour) { etat.retour.supp = etat.retour.supp || {}; etat.retour.supp[sq] = t.value; return; }
    var champ = t.getAttribute('data-champ');
    if (champ === 'dZone' && etat.retour) {   // carte des douleurs : endroit choisi dans la liste
      var zD = window.TrempeCorps.centre(t.value), hautZ = $('#panneau-corps').scrollTop;
      if (zD && ev.type === 'change') { etat.retour.dVue = zD.v; poserDouleur(etat.retour, zD.x, zD.y); dessinerRetour(); $('#panneau-corps').scrollTop = hautZ; }
      return;
    }
    if (champ && etat.retour) {
      etat.retour[champ] = t.value;
      if (champ === 'duree') { etat.retour.dureeAuto = false; etat.retour.preDuree = false; t.classList.remove('pre-rempli'); }
      if (champ === 'allure') { etat.retour.preAllure = false; t.classList.remove('pre-rempli'); }
      if (champ === 'prevue') {
        var s = seanceDeLibelle(t.value);
        etat.retour.prevuTexte = contenuPrevu(s);
        etat.retour.realise = etat.retour.prevuTexte;
        preremplir(etat.retour, s);
        if (s) { etat.retour.type = typeDeSeance(s, etat.d); }
        dessinerRetour();
      } else if (champ === 'realise') {
        ajusterHauteur(t);
        t.classList.toggle('pre-rempli', etat.retour.prevue !== 'Autre séance (non prévue)' && !!t.value && t.value === etat.retour.prevuTexte);
        var aide = t.parentNode.querySelector('.aide');
        if (aide && etat.retour.prevue !== 'Autre séance (non prévue)') {
          aide.textContent = t.value !== etat.retour.prevuTexte ? 'Séance modifiée : ton coach verra ce que tu as changé.' : 'Tu as fait autrement ? Corrige le texte.';
        }
      }
      return;
    }
    var com = t.getAttribute('data-commentaire');
    if (com !== null && ev.type === 'input') { commenter(Number(com), t.value); }
  }

  var minuteurToast;
  function toast(txt) {
    var t = $('#toast'); if (!t) { return; }
    if (window.TrempeApercu && window.TrempeApercu.bloque) { txt = window.TrempeApercu.bloque; window.TrempeApercu.bloque = ''; }   // aperçu du coach : rien n'est envoyé
    t.textContent = txt;
    t.classList.add('visible');
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(function () { t.classList.remove('visible'); }, 2600);
  }

  window.TrempeApp = { toast: toast, actualiser: actualiser };
  document.addEventListener('DOMContentLoaded', demarrer);
})();
