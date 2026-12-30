// Version ordinateur : un vrai en-tête en haut de la page
// (logo à gauche, Accueil / Recherche / Intérêts / Messages au centre, Mise à niveau et mon profil à droite).
// Sur téléphone, rien ne change : la barre reste en bas.

var DESK_MQ = window.matchMedia("(min-width: 1024px)");
var deskLast = null;

(function () {
  // Prénom à côté de la photo, dans le bouton « mon profil »
  var nm = document.createElement("span"); nm.className = "top-name"; nm.id = "top-name";
  $("top-me").appendChild(nm);
  // Le logo ramène à l'Accueil
  $("app-name").addEventListener("click", function () { if (document.body.classList.contains("desk-nav")) goTab("home"); });
})();

function placeTabbar() {
  var bar = $("tabbar"), top = document.querySelector(".topbar");
  if (DESK_MQ.matches) { if (bar.parentNode !== top) top.insertBefore(bar, $("top-actions")); }
  else if (bar.parentNode !== document.body) document.body.appendChild(bar);
}

var _updateNavDesk = updateNav;
updateNav = function (name) {
  var out = _updateNavDesk.apply(this, arguments);
  deskLast = name;
  var logged = !!(currentUser && currentProfile);
  var desk = DESK_MQ.matches && logged && name !== "auth";
  document.body.classList.toggle("desk-nav", desk);
  placeTabbar();
  // Sur ordinateur, les onglets restent visibles partout (messages et profil compris)
  if (desk) $("tabbar").hidden = false;
  $("top-name").textContent = currentProfile ? (currentProfile.first_name || "") : "";
  return out;
};

function onDeskChange() { if (deskLast !== null) updateNav(deskLast); else placeTabbar(); }
if (DESK_MQ.addEventListener) DESK_MQ.addEventListener("change", onDeskChange); else if (DESK_MQ.addListener) DESK_MQ.addListener(onDeskChange);
placeTabbar();
