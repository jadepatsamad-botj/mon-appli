// Recherche : options de filtre (vérifié, en ligne, nouveaux, vu / pas vu, a consulté mon profil, favoris…)
// et, sur ordinateur, panneau de filtres toujours visible à gauche + grande grille de profils à droite.

var OPT_KEYS = [
  ["verified", "opt_verified"], ["online", "opt_online"], ["new", "opt_new"], ["unseen", "opt_unseen"],
  ["seen", "opt_seen"], ["viewed_me", "opt_viewed_me"], ["my_favs", "opt_my_favs"], ["fav_me", "opt_fav_me"]
];
var OPT_IDS = {};   // listes de membres pour les options qui en ont besoin
var NO_ONE = "00000000-0000-0000-0000-000000000000";

(function () {
  var f = $("filters");
  // Titre du panneau (affiché sur ordinateur)
  var h = document.createElement("h3"); h.className = "f-title"; h.id = "f-title"; f.insertBefore(h, f.children[1] || null);
  // Options à cocher
  var box = document.createElement("div"); box.className = "f-opts-wrap";
  var lab = document.createElement("div"); lab.className = "f-opts-t"; lab.id = "f-opts-t"; box.appendChild(lab);
  var grid = document.createElement("div"); grid.className = "f-opts"; grid.id = "f-opts";
  OPT_KEYS.forEach(function (o) {
    var l = document.createElement("label"), c = document.createElement("input"), s = document.createElement("span");
    c.type = "checkbox"; c.value = o[0]; c.id = "fo-" + o[0]; s.dataset.k = o[1];
    l.appendChild(c); l.appendChild(s); grid.appendChild(l);
  });
  box.appendChild(grid);
  f.insertBefore(box, $("f-apply"));
  // « Voir les résultats » et « Réinitialiser » côte à côte
  var act = document.createElement("div"); act.className = "f-actions";
  f.insertBefore(act, $("f-apply")); act.appendChild($("f-apply")); act.appendChild($("f-reset"));
  // « Vu » et « Pas encore vu » ne vont pas ensemble
  $("fo-seen").addEventListener("change", function () { if (this.checked) $("fo-unseen").checked = false; });
  $("fo-unseen").addEventListener("change", function () { if (this.checked) $("fo-seen").checked = false; });
  // Sur ordinateur, cocher une option relance la recherche tout de suite
  grid.addEventListener("change", function () { if (document.body.classList.contains("desk-nav") && !$("feed").hidden) { saveFilters(); loadFeed(true); } });
  // Bouton « Retour en haut de la page »
  var top = document.createElement("button"); top.type = "button"; top.className = "to-top"; top.id = "to-top"; top.hidden = true;
  top.onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
  document.body.appendChild(top);
  window.addEventListener("scroll", function () { top.hidden = $("feed").hidden || window.scrollY < 700; }, { passive: true });
})();

// Sur ordinateur : titre, boutons puis options en haut du panneau ; sur téléphone : options puis boutons en bas
function arrangeFilters() {
  var f = $("filters"), desk = document.body.classList.contains("desk-nav");
  var title = $("f-title"), act = document.querySelector("#filters .f-actions"), opts = document.querySelector("#filters .f-opts-wrap");
  if (desk) { title.insertAdjacentElement("afterend", act); act.insertAdjacentElement("afterend", opts); }
  else { f.appendChild(opts); f.appendChild(act); }
}

function paintSearchTexts() {
  $("f-title").textContent = t("f_title");
  $("f-opts-t").textContent = t("f_options");
  Array.prototype.forEach.call(document.querySelectorAll("#f-opts span"), function (s) { s.textContent = t(s.dataset.k); });
  $("f-apply").textContent = document.body.classList.contains("desk-nav") ? t("f_see_results") : t("apply");
  $("to-top").textContent = "↑ " + t("back_top");
}
var _applyI18nSearch = applyI18n;
applyI18n = function () { var out = _applyI18nSearch.apply(this, arguments); try { paintSearchTexts(); } catch (e) {} return out; };

function checkedOpts() {
  var o = {};
  OPT_KEYS.forEach(function (k) { if ($("fo-" + k[0]).checked) o[k[0]] = true; });
  return o;
}

// Les options sont retenues avec les autres filtres
var _saveFiltersOpt = saveFilters;
saveFilters = function () {
  try { localStorage.setItem("filters_opts", JSON.stringify(checkedOpts())); } catch (e) {}
  return _saveFiltersOpt.apply(this, arguments);
};
var _loadFiltersOpt = loadFilters;
loadFilters = function () {
  var out = _loadFiltersOpt.apply(this, arguments);
  try {
    var o = JSON.parse(localStorage.getItem("filters_opts") || "{}");
    OPT_KEYS.forEach(function (k) { $("fo-" + k[0]).checked = !!o[k[0]]; });
  } catch (e) {}
  return out;
};
var _paintFilterDotOpt = paintFilterDot;
paintFilterDot = function () {
  var out = _paintFilterDotOpt.apply(this, arguments);
  if (Object.keys(checkedOpts()).length) $("f-dot").hidden = false;
  return out;
};

// Avant une nouvelle recherche : on va chercher les listes nécessaires (vus, favoris, visites…)
async function idsOf(table, col, filters) {
  var q = db.from(table).select(col);
  Object.keys(filters).forEach(function (k) { q = q.eq(k, filters[k]); });
  var r = await q.limit(2000);
  return (r && r.data ? r.data : []).map(function (x) { return x[col]; });
}
async function loadOptIds() {
  var o = checkedOpts(), me = currentUser && currentUser.id;
  OPT_IDS = {};
  if (!me) return;
  try {
    if (o.seen || o.unseen) OPT_IDS.seen = await idsOf("profile_views", "viewed_id", { viewer_id: me });
    if (o.viewed_me) OPT_IDS.viewed_me = await idsOf("profile_views", "viewer_id", { viewed_id: me });
    if (o.my_favs) OPT_IDS.my_favs = await idsOf("swipes", "to_id", { from_id: me, liked: true });
    if (o.fav_me) OPT_IDS.fav_me = await idsOf("swipes", "from_id", { to_id: me, liked: true });
  } catch (e) {}
}
var _loadFeedOpt = loadFeed;
loadFeed = async function (reset) {
  if (reset) await loadOptIds();
  return _loadFeedOpt.apply(this, arguments);
};

var _discoverQueryOpt = discoverQuery;
discoverQuery = function (seen) {
  var q = _discoverQueryOpt.apply(this, arguments);
  if ($("feed").hidden) return q;   // les options ne servent que dans la Recherche
  var o = checkedOpts();
  if (o.verified && !MISSING_COLS.verified) q = q.eq("verified", true);
  if (o.online && !MISSING_COLS.last_seen) q = q.gte("last_seen", new Date(Date.now() - 10 * 60000).toISOString());
  if (o.new) q = q.gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString());
  // Listes « seulement ces membres » : on garde ceux qui sont dans toutes les listes cochées
  var only = null;
  ["viewed_me", "my_favs", "fav_me"].concat(o.seen ? ["seen"] : []).forEach(function (k) {
    if (!o[k] || !OPT_IDS[k]) return;
    only = only === null ? OPT_IDS[k].slice() : only.filter(function (id) { return OPT_IDS[k].indexOf(id) !== -1; });
  });
  if (only !== null) q = q.in("id", only.length ? only : [NO_ONE]);
  if (o.unseen && OPT_IDS.seen && OPT_IDS.seen.length) q = q.not("id", "in", "(" + OPT_IDS.seen.join(",") + ")");
  return q;
};

// Sur ordinateur, le panneau des filtres reste ouvert à gauche
var _goTabSearch = goTab;
goTab = function (tab) {
  var out = _goTabSearch.apply(this, arguments);
  if (tab === "search" && document.body.classList.contains("desk-nav")) {
    var f = $("filters");
    if (f.parentNode.id !== "feed-filter-slot") { loadFilters(); $("feed-filter-slot").appendChild(f); }
    f.open = true;
  }
  paintSearchTexts();
  return out;
};
var _updateNavSearch = updateNav;
updateNav = function (name) {
  var out = _updateNavSearch.apply(this, arguments);
  if (name === "feed" && document.body.classList.contains("desk-nav")) $("filters").open = true;
  if (name !== "feed") $("to-top").hidden = true;
  try { paintSearchTexts(); arrangeFilters(); } catch (e) {}
  return out;
};
// « Voir les résultats » sur ordinateur : on garde le panneau ouvert
$("f-apply").addEventListener("click", function () {
  if (document.body.classList.contains("desk-nav") && !$("feed").hidden) setTimeout(function () { $("filters").open = true; }, 0);
});
var _resetOpen = $("f-reset").onclick;
$("f-reset").onclick = function () {
  OPT_KEYS.forEach(function (k) { $("fo-" + k[0]).checked = false; });
  var r = _resetOpen ? _resetOpen.apply(this, arguments) : undefined;
  if (document.body.classList.contains("desk-nav")) $("filters").open = true;
  return r;
};

paintSearchTexts();
arrangeFilters();
