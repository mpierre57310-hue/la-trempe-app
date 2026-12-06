// Aperçu : le coach ouvre l'appli d'un de ses clients depuis le mode coach, en consultation seulement.
// Activé par le bouton « Voir son appli » de la fiche client (mode coach), pour la durée de l'ouverture de l'appli.
// - Les données du client sont gardées à part (clés préfixées « apercu_ ») : celles du téléphone ne sont pas touchées.
// - Rien ne part vers les classeurs (coches, retours, tests, RPE, commentaires) ; pas de notifications.
// - Un bandeau en haut rappelle de qui est l'appli et permet de revenir au mode coach (tout l'aperçu est alors effacé).
(function () {
  var CLE = 'trempe_apercu', P = 'apercu_';
  var a = null;
  try { a = JSON.parse(sessionStorage.getItem(CLE) || 'null'); } catch (e) {}
  if (!a || !a.code) { window.TrempeApercu = null; return; }

  // Toutes les lectures et écritures de la mémoire du téléphone passent sur des clés à part, sauf celles du mode coach.
  var ls = window.localStorage, proto = Storage.prototype;
  var g = proto.getItem, s = proto.setItem, r = proto.removeItem;
  function cle(st, k) { return st === ls && !/^trempe_coach/.test(String(k)) ? P + k : k; }
  proto.getItem = function (k) { return g.call(this, cle(this, k)); };
  proto.setItem = function (k, v) { return s.call(this, cle(this, k), v); };
  proto.removeItem = function (k) { return r.call(this, cle(this, k)); };
  if (g.call(ls, P + 'trempe_code') === null) { s.call(ls, P + 'trempe_code', JSON.stringify(a.code)); }

  var MSG = 'Aperçu : rien n’est envoyé au classeur de ' + (a.prenom || 'ton client') + '.';
  var Apercu = { actif: true, prenom: a.prenom || '', bloque: '' };

  function quitter() {
    try {
      sessionStorage.removeItem(CLE);
      var aSuppr = [];
      for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(P) === 0) { aSuppr.push(k); } }
      aSuppr.forEach(function (k) { r.call(ls, k); });
    } catch (e) {}
    location.replace(location.pathname + (a.demo ? '?demo=1&coach=1' : ''));
  }
  Apercu.quitter = quitter;

  // Envois bloqués : l'appli affiche ce message à la place de « Retour envoyé… ».
  var Api = window.TrempeApi;
  if (Api) {
    Api.envoyer = function () {
      Apercu.bloque = MSG;
      setTimeout(function () { if (Apercu.bloque && window.TrempeApp) { window.TrempeApp.toast(MSG); } }, 0);
      return Promise.resolve({ envoyes: 0, restants: 0 });
    };
    Api.viderFile = function () { return Promise.resolve({ envoyes: 0, restants: 0 }); };
    Api.enAttente = function () { return []; };
    Api.oublierCode = quitter;   // code refusé par le script : retour au mode coach plutôt qu'à l'écran de connexion
  }
  // Pas de notifications sur le téléphone du coach au nom du client.
  if (window.TrempeNotif) {
    window.TrempeNotif.disponible = function () { return false; };
    window.TrempeNotif.etat = function () { return 'indisponible'; };
    window.TrempeNotif.rafraichir = function () {};
    window.TrempeNotif.activer = function () { return Promise.resolve(false); };
  }

  function bandeau() {
    if (document.getElementById('apercu-bandeau')) { return; }
    var b = document.createElement('div');
    b.id = 'apercu-bandeau';
    b.className = 'apercu-bandeau';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Aperçu du coach');
    var t = document.createElement('span');
    t.innerHTML = 'Aperçu · <b></b>';
    t.querySelector('b').textContent = a.prenom || 'ton client';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'press';
    btn.textContent = 'Revenir au mode coach';
    btn.addEventListener('click', quitter);
    b.appendChild(t); b.appendChild(btn);
    document.body.appendChild(b);
    document.body.classList.add('mode-apercu');
  }
  if (document.body) { bandeau(); } else { document.addEventListener('DOMContentLoaded', bandeau); }

  window.TrempeApercu = Apercu;
})();
