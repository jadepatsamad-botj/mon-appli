// Logo « Jade dating » : « Jade » penché (mêmes lettres, même taille) et « dating » petit en italique.
// S'applique à la barre du haut et au pied de page de la page d'accueil, et à l'en-tête de l'appli.
function paintJadeLogo(el) {
  if (!el || el.querySelector(".jl-jade")) return;
  el.textContent = "";
  var j = document.createElement("span"); j.className = "jl-jade"; j.textContent = "Jade";
  var d = document.createElement("em"); d.className = "jl-dating"; d.textContent = "dating";
  el.appendChild(j); el.appendChild(d);
  el.setAttribute("aria-label", "Jade dating");
}
Array.prototype.forEach.call(document.querySelectorAll(".lp-logo, #app-name"), paintJadeLogo);
