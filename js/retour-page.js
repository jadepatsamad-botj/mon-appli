// Recharger la page ramène sur l'écran où l'on était (et plus sur l'Accueil) :
// onglet, discussion ouverte, profil consulté, paramètres…
// L'écran est retenu pour cet onglet du navigateur seulement (sessionStorage).

var PAGE_KEY = "jade_page";
var PAGE_SKIP = ["auth", "reset", "report"];
var PAGE_OPENERS = { settings: "go-settings", profile: "edit", admin: "go-admin", concierge: "go-concierge", safety: "go-safety", verify: "go-verify", jadebox: "jbox-btn" };
var PAGE_TABS = { feed: "search", events: "home", evchat: "home", likes: "interests", matches: "messages" };
var lastPeerId = null, pageRestoring = false, pageTried = false;

function savePage(name) {
  if (!pageTried || pageRestoring || !currentUser || !currentProfile || PAGE_SKIP.indexOf(name) !== -1) return;
  var id = null;
  if (name === "chat" && chatWith) id = chatWith.id;
  else if (name === "discover" && typeof candidate !== "undefined" && candidate) id = candidate.id;
  else if (name === "peer") id = lastPeerId;
  try { sessionStorage.setItem(PAGE_KEY, JSON.stringify({ u: currentUser.id, s: name, id: id })); } catch (e) {}
}
function readPage() {
  try { var st = JSON.parse(sessionStorage.getItem(PAGE_KEY) || "null"); return st && currentUser && st.u === currentUser.id ? st : null; }
  catch (e) { return null; }
}

var _updateNavPage = updateNav;
updateNav = function (name) {
  var out = _updateNavPage.apply(this, arguments);
  savePage(name);
  return out;
};

var _openPeerPage = openPeer;
openPeer = function (p) { lastPeerId = p && p.id; return _openPeerPage.apply(this, arguments); };

async function pageProfile(id) {
  if (!id) return null;
  try { var r = await db.from("profiles").select("*").eq("id", id).maybeSingle(); return (r && r.data) || null; }
  catch (e) { return null; }
}

// Rouvre l'écran retenu. Renvoie false s'il faut faire comme d'habitude (aller à l'Accueil).
function restorePage(st, go) {
  var s = st.s;
  if (s === "home") return true;                                  // « Mon profil » : déjà affiché
  if (PAGE_TABS[s]) { go(PAGE_TABS[s]); return true; }
  if (PAGE_OPENERS[s]) {
    var b = $(PAGE_OPENERS[s]);
    if (!b || (s === "admin" && b.hidden)) return false;
    b.click(); return true;
  }
  if (s === "legal" && typeof openLegal === "function") { openLegal("home"); return true; }
  if (s === "premium" && typeof openPremium === "function") {
    openPremium(); return !$("premium").hidden;
  }
  if (s === "chat" || s === "discover" || s === "peer") {
    if (!st.id) return false;
    go(s === "discover" ? "search" : "messages");                 // en attendant que le profil arrive
    pageProfile(st.id).then(function (p) {
      if (!p) return;
      if (s === "chat") openChat(p);
      else if (s === "discover") openFromFeed(p);
      else { chatWith = p; openPeer(p); }
    });
    return true;
  }
  return false;
}

var _goTabPage = goTab;
goTab = function (tab) {
  // Le tout premier passage à l'Accueil après la connexion : on revient plutôt là où l'on était
  if (!pageTried && tab === "home") {
    pageTried = true;
    var st = readPage();
    if (st) {
      var ok = false;
      pageRestoring = true;
      try { ok = restorePage(st, function (t) { _goTabPage(t); }); } catch (e) { ok = false; }
      pageRestoring = false;
      if (ok) return;
    }
  }
  return _goTabPage.apply(this, arguments);
};

// Déconnexion : on oublie l'écran retenu
var _showPage = show;
show = function (user) {
  if (!user) { pageTried = false; try { sessionStorage.removeItem(PAGE_KEY); } catch (e) {} }
  return _showPage.apply(this, arguments);
};
