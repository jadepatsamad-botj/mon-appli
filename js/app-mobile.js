// Jade dans les applications Google Play / App Store
// L'application ouvre jadedating.app/?app=android ou ?app=ios. Dans ce cas :
//  - les abonnements payants ne sont pas proposés (les stores imposent leur propre paiement) ;
//  - le réglage ne dure que pour cette ouverture de l'application (le site dans le navigateur n'est pas touché).
(function () {
  var q = null;
  try { q = new URLSearchParams(location.search).get("app"); } catch (e) {}
  var inApp = q === "android" || q === "ios" || /^android-app:\/\//.test(document.referrer || "");
  try {
    if (inApp) sessionStorage.setItem("jade_store_app", q || "android");
    else inApp = !!sessionStorage.getItem("jade_store_app");
  } catch (e) {}
  if (inApp) document.documentElement.classList.add("store-app");
  // Nettoie l'adresse (?app=…) sans recharger la page
  if (q && history.replaceState) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} }
})();
function isStoreApp() { return document.documentElement.classList.contains("store-app"); }

// Lien direct vers les conditions et la confidentialité (demandé par Google Play et l'App Store) :
// https://jadedating.app/#confidentialite
window.addEventListener("load", function () {
  if (!/^#(confidentialite|privacy|conditions)$/.test(location.hash)) return;
  setTimeout(function () {
    if (typeof currentUser !== "undefined" && currentUser) { openLegal("home"); return; }
    document.body.classList.add("auth-open"); openLegal("auth");
  }, 400);
});
