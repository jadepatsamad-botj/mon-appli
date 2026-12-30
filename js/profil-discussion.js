// Discussion sur ordinateur : la fiche de la personne s'affiche à droite des messages
// (photos, membre depuis, dernière activité, infos du profil). Sur téléphone, rien ne change.

(function () {
  var side = document.createElement("aside");
  side.className = "cside"; side.id = "chat-side";
  side.innerHTML =
    '<div class="cside-photos" id="cside-photos"></div>' +
    '<div class="cside-name"><i class="cdot" id="cside-dot" hidden></i><span id="cside-name"></span><span class="fcheck" id="cside-verified" hidden>✓</span></div>' +
    '<div class="cside-sub" id="cside-sub"></div>' +
    '<dl class="cside-list" id="cside-list"></dl>' +
    '<div class="cside-block" id="cside-int-wrap"><h3 class="cside-h" id="cside-int-t"></h3><div class="cside-chips" id="cside-int"></div></div>' +
    '<div class="cside-block" id="cside-bio-wrap"><h3 class="cside-h" id="cside-bio-t"></h3><p class="cside-bio" id="cside-bio"></p></div>' +
    '<button class="linkbtn" id="cside-full" type="button"></button>';
  $("chat").appendChild(side);
  $("cside-full").onclick = function () { if (chatWith) $("chat-who").onclick(); };
})();

function sideDate(iso) {
  var d = new Date(iso);
  try { return d.toLocaleDateString(lang === "tl" ? "fil" : lang, { day: "numeric", month: "long", year: "numeric" }); }
  catch (e) { return d.toLocaleDateString(); }
}

// Dernière activité :
// moins de 30 min → En ligne ; aujourd'hui → il y a X h ; hier ; 2 à 6 jours → récemment ;
// 7 à 13 jours → il y a une semaine ; jusqu'à 30 jours → dans le mois ; au-delà → la date.
function lastSeenMinutes(p) { return p && p.last_seen ? (Date.now() - new Date(p.last_seen).getTime()) / 60000 : null; }
function lastSeenLabel(p) {
  var m = lastSeenMinutes(p);
  if (m === null) return "";
  if (m < 30) return t("ls_online");
  var now = new Date(), ls = new Date(p.last_seen);
  var days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(ls.getFullYear(), ls.getMonth(), ls.getDate())) / 86400000);
  if (days <= 0) return t("ls_hours", { n: Math.max(1, Math.floor(m / 60)) });
  if (days === 1) return t("ls_yesterday");
  if (days < 7) return t("ls_recent");
  if (days < 14) return t("ls_week");
  if (days <= 30) return t(p.gender === "femme" ? "ls_month_f" : "ls_month");
  return sideDate(p.last_seen);
}

function renderSide(p) {
  if (!p) return;
  var online = (lastSeenMinutes(p) !== null && lastSeenMinutes(p) < 30);

  var ph = $("cside-photos"); ph.textContent = "";
  photoUrls(p).forEach(function (u, i) {
    var b = document.createElement("button"); b.type = "button"; b.className = "cside-ph";
    b.setAttribute("aria-label", t("photo_open") + " " + (i + 1));
    var im = document.createElement("img"); im.src = u; im.alt = ""; im.loading = "lazy"; b.appendChild(im);
    b.onclick = function () { openLightbox(u); };
    ph.appendChild(b);
  });
  ph.hidden = !ph.children.length;

  $("cside-name").textContent = p.first_name || "";
  $("cside-verified").hidden = !p.verified;
  $("cside-dot").hidden = !online;
  $("cside-sub").textContent = [p.birthdate ? ageFrom(p.birthdate) : "", p.city || (p.country ? countryLabel(p.country) : "")].filter(Boolean).join(" · ");

  var look = { homme: "opt_man", femme: "opt_woman", tous: "opt_any" }[p.looking_for];
  var rows = [
    [t("side_member_since"), p.created_at ? sideDate(p.created_at) : ""],
    [t("side_last_active"), lastSeenLabel(p), online ? "on" : ""],
    [t("side_lives"), [p.city, p.country ? countryLabel(p.country) : ""].filter(Boolean).join(", ")],
    [t("side_origins"), (p.origins || []).map(originLabel).join(", ")],
    [t("i_am"), p.gender ? t("g_" + p.gender) : ""],
    [t("looking"), look ? t(look) : ""],
    [t("side_intention"), p.intention ? t("i_" + p.intention) : ""],
    [t("side_languages"), (p.spoken || []).map(function (c) { return LANG_NAMES[c] || c; }).join(", ")],
    [t("side_personality"), p.mbti && typeof mbtiLabel === "function" ? mbtiLabel(p.mbti) : ""],
    [t("side_verif"), p.verified ? t("side_verified") : t("side_not_verified")]
  ];
  var dl = $("cside-list"); dl.textContent = "";
  rows.forEach(function (r) {
    if (!r[1]) return;
    var row = document.createElement("div"); row.className = "cside-row";
    var dt = document.createElement("dt"); dt.textContent = r[0];
    var dd = document.createElement("dd"); dd.textContent = r[1]; if (r[2]) dd.className = r[2];
    row.appendChild(dt); row.appendChild(dd); dl.appendChild(row);
  });

  var chips = $("cside-int"); chips.textContent = "";
  (p.interests || []).forEach(function (k) {
    var i = INTERESTS.indexOf(k); if (i === -1) return;
    var s = document.createElement("span"); s.className = "tag"; s.textContent = INT_EMOJI[i] + " " + t("int_" + k); chips.appendChild(s);
  });
  $("cside-int-t").textContent = t("side_interests");
  $("cside-int-wrap").hidden = !chips.children.length;

  $("cside-bio-t").textContent = t("side_about");
  $("cside-bio").textContent = p.bio || "";
  $("cside-bio-wrap").hidden = !p.bio;

  $("cside-full").textContent = t("full_profile");
  $("chat-side").setAttribute("aria-label", t("side_info", { n: p.first_name || "" }));
}

// On recharge la fiche pour avoir la dernière activité et la date d'inscription à jour
var sideFor = null;
async function loadSide(p) {
  if (!p || !p.id) return;
  sideFor = p.id; renderSide(p);
  try {
    var r = await db.from("profiles").select("*").eq("id", p.id).maybeSingle();
    if (r && r.data && sideFor === p.id && chatWith && chatWith.id === p.id) {
      Object.keys(r.data).forEach(function (k) { chatWith[k] = r.data[k]; });
      renderSide(chatWith);
    }
  } catch (e) {}
}

var _fillChatHeadSide = fillChatHead;
fillChatHead = function (p) {
  var out = _fillChatHeadSide.apply(this, arguments);
  try { loadSide(p); } catch (e) {}
  return out;
};

var _applyI18nSide = applyI18n;
applyI18n = function () {
  var out = _applyI18nSide.apply(this, arguments);
  try { if (chatWith && !$("chat").hidden) renderSide(chatWith); } catch (e) {}
  return out;
};

// Toutes les minutes, pendant une discussion ouverte sur grand écran, on met la fiche à jour
setInterval(function () {
  if (!chatWith || $("chat").hidden || !window.matchMedia("(min-width: 1100px)").matches) return;
  loadSide(chatWith);
}, 60000);
