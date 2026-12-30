// Sécurité, déconnexion, suppression du compte

// ---------- Sécurité, déconnexion, suppression ----------
$("go-safety").onclick = function () { showSection("safety"); };
$("safety-back").onclick = function () { showSection("home"); };

$("logout").onclick = async function () { await db.auth.signOut(); show(null); setMode("login"); };

// Suppression en deux temps : le compte est désactivé tout de suite et gardé 1 mois.
// Se reconnecter avant la fin du mois le réactive ; après, il est effacé à jamais (sql/suppression-differee.sql).
function deletionDate(from) {
  var d = new Date((from ? new Date(from).getTime() : Date.now()) + 30 * 86400000);
  try { return d.toLocaleDateString(lang === "tl" ? "fil" : lang, { day: "numeric", month: "long", year: "numeric" }); }
  catch (e) { return d.toLocaleDateString(); }
}
$("delete-account").onclick = async function () {
  // Il faut écrire le mot SUPPRIMER (ou DELETE) pour éviter une suppression par erreur
  var word = t("delete_word"), when = deletionDate();
  var typed = prompt(t("delete_confirm", { d: when }) + "\n\n" + t("delete_type", { w: word }));
  if (typed === null) return;
  typed = typed.trim().toUpperCase();
  if (typed !== word.toUpperCase() && typed !== "SUPPRIMER" && typed !== "DELETE") { say($("hmsg"), t("delete_word_bad", { w: word }), "err"); return; }
  var hmsg = $("hmsg"); say(hmsg, t("deleting"), "");
  try {
    var r = await db.rpc("request_account_deletion");
    if (r.error) throw r.error;
    if (typeof r.data === "string" && !isNaN(new Date(r.data))) when = deletionDate(new Date(r.data).getTime() - 30 * 86400000);
    try { sessionStorage.removeItem("jade_page"); } catch (x) {}
    try { await db.auth.signOut({ scope: "local" }); } catch (x) {}
    show(null); setMode("login");
    say($("msg"), t("deleted", { d: when }), "ok");
  } catch (err) { say(hmsg, t("e_delete") + (err.message || err), "err"); }
};

// Petit message en bas de l'écran (disparaît tout seul)
function jadeToast(text) {
  var el = $("jade-toast");
  if (!el) {
    el = document.createElement("div"); el.id = "jade-toast"; el.className = "jade-toast"; el.setAttribute("role", "status");
    var tx = document.createElement("span"); tx.className = "jt-text"; el.appendChild(tx);
    var x = document.createElement("button"); x.type = "button"; x.className = "jt-x"; x.textContent = "✕"; x.setAttribute("aria-label", t("close"));
    x.onclick = function () { el.hidden = true; }; el.appendChild(x);
    document.body.appendChild(el);
  }
  el.querySelector(".jt-text").textContent = text; el.hidden = false;
  clearTimeout(jadeToast.timer); jadeToast.timer = setTimeout(function () { el.hidden = true; }, 12000);
}

// Reconnexion pendant le mois de grâce : la suppression est annulée automatiquement
var _renderViewRestore = renderView;
renderView = function (user, p) {
  if (p && p.deletion_requested_at && !renderView.restoring) {
    renderView.restoring = true;
    db.rpc("cancel_account_deletion").then(async function (r) {
      renderView.restoring = false;
      if (r && r.data) {
        var f = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
        if (f && f.data) Object.keys(f.data).forEach(function (k) { currentProfile[k] = f.data[k]; });
        else { currentProfile.deletion_requested_at = null; }
        jadeToast(t("acct_restored"));
      }
    }, function () { renderView.restoring = false; });
  }
  return _renderViewRestore.apply(this, arguments);
};
