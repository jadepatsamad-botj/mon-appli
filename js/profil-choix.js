// Formulaire du profil : choix en boutons (sans « Choisir… »), ville sous le pays avec suggestions,
// langues parlées en cases déroulantes avec « + Ajouter une langue ».
(function () {
  // ---------- 1. Plus de langues proposées (noms dans leur propre langue) ----------
  var MORE_LANGS = { yue: "粵語 (Cantonais)", es: "Español", de: "Deutsch", it: "Italiano", pt: "Português", nl: "Nederlands",
    ru: "Русский", pl: "Polski", ar: "العربية", hi: "हिन्दी", bn: "বাংলা", ta: "தமிழ்", ur: "اردو", ne: "नेपाली",
    si: "සිංහල", my: "မြန်မာ", mn: "Монгол", hmn: "Hmoob" };
  Object.keys(MORE_LANGS).forEach(function (k) { if (!LANG_NAMES[k]) LANG_NAMES[k] = MORE_LANGS[k]; });
  if (typeof fillLangFilter === "function" && $("f-lang")) fillLangFilter();

  // ---------- 2. « Je suis », « Je cherche », « Ce que je recherche » : boutons à toucher ----------
  // La liste déroulante d'origine reste cachée : le reste du code lit toujours sa valeur.
  var g = $("gender"), oth = g && g.querySelector('option[value="autre"]');
  if (oth) oth.remove();
  var PICKS = ["gender", "looking_for", "intention"];
  function paintPick(id) {
    var sel = $(id), box = $(id + "-pick"); if (!sel || !box) return;
    Array.prototype.forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", b.dataset.v === sel.value ? "true" : "false"); });
  }
  function buildPick(id) {
    var sel = $(id); if (!sel) return;
    var box = $(id + "-pick");
    if (!box) {
      box = document.createElement("div"); box.id = id + "-pick"; box.className = "pick"; box.setAttribute("role", "group");
      sel.parentNode.insertBefore(box, sel.nextSibling);
      sel.hidden = true; sel.classList.add("pick-src");
      var lab = document.querySelector('label[for="' + id + '"]');
      if (lab) { lab.removeAttribute("for"); lab.id = id + "-lab"; box.setAttribute("aria-labelledby", lab.id); }
    }
    box.textContent = "";
    Array.prototype.forEach.call(sel.options, function (o) {
      if (!o.value) return; // pas de bouton « Choisir… »
      var b = document.createElement("button"); b.type = "button"; b.className = "pick-opt"; b.dataset.v = o.value; b.textContent = o.textContent;
      b.onclick = function () { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); paintPick(id); };
      box.appendChild(b);
    });
    paintPick(id);
  }
  PICKS.forEach(buildPick);

  // ---------- 3. Pays sans « Choisir… » (France par défaut), et la ville juste en dessous ----------
  function dropEmptyCountry() {
    var c = $("country"), e = c && c.querySelector('option[value=""]');
    if (e) { var v = c.value; e.remove(); c.value = v || "France"; }
  }
  dropEmptyCountry();
  var cityLab = document.querySelector('label[for="city"]'), city = $("city"), country = $("country");
  var wrap = document.createElement("div"); wrap.className = "city-wrap";
  country.parentNode.insertBefore(cityLab, country.nextSibling);
  cityLab.parentNode.insertBefore(wrap, cityLab.nextSibling);
  wrap.appendChild(city);
  var list = document.createElement("ul"); list.id = "city-sugg"; list.className = "city-sugg"; list.setAttribute("role", "listbox"); list.hidden = true;
  wrap.appendChild(list);
  city.setAttribute("role", "combobox"); city.setAttribute("aria-autocomplete", "list"); city.setAttribute("aria-controls", "city-sugg"); city.setAttribute("aria-expanded", "false");
  city.setAttribute("data-i18n-ph", "city_ph"); city.placeholder = t("city_ph");

  // ---------- 4. Ville : suggestions. France = toutes les communes (service public geo.api.gouv.fr) ----------
  var CITIES = {
    France: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Montpellier", "Strasbourg", "Bordeaux", "Lille", "Rennes", "Reims", "Toulon", "Saint-Étienne", "Le Havre", "Grenoble", "Dijon", "Angers", "Nîmes", "Villeurbanne", "Clermont-Ferrand", "Aix-en-Provence", "Le Mans", "Brest", "Tours", "Amiens", "Limoges", "Annecy", "Perpignan", "Metz", "Besançon", "Orléans", "Rouen", "Mulhouse", "Caen", "Nancy", "Argenteuil", "Montreuil", "Saint-Denis", "Roubaix", "Vitry-sur-Seine", "Créteil", "Boulogne-Billancourt", "Ivry-sur-Seine", "Choisy-le-Roi", "Noisy-le-Grand", "Torcy", "Lognes", "Pontault-Combault", "Marne-la-Vallée"],
    Belgique: ["Bruxelles", "Anvers", "Gand", "Charleroi", "Liège", "Bruges", "Namur", "Louvain", "Mons", "Malines", "Ostende", "Hasselt", "Courtrai", "Tournai", "Wavre", "Louvain-la-Neuve", "Arlon"],
    Suisse: ["Zurich", "Genève", "Bâle", "Lausanne", "Berne", "Winterthour", "Lucerne", "Saint-Gall", "Lugano", "Bienne", "Fribourg", "Neuchâtel", "Sion", "Montreux", "Nyon", "Yverdon-les-Bains"],
    Luxembourg: ["Luxembourg", "Esch-sur-Alzette", "Differdange", "Dudelange", "Ettelbruck", "Diekirch", "Strassen", "Bertrange"],
    Allemagne: ["Berlin", "Hambourg", "Munich", "Cologne", "Francfort", "Stuttgart", "Düsseldorf", "Leipzig", "Dortmund", "Essen", "Brême", "Dresde", "Hanovre", "Nuremberg", "Duisbourg", "Bochum", "Bonn", "Mannheim", "Karlsruhe", "Fribourg-en-Brisgau", "Heidelberg", "Aix-la-Chapelle"],
    "Royaume-Uni": ["Londres", "Birmingham", "Manchester", "Glasgow", "Liverpool", "Leeds", "Édimbourg", "Bristol", "Sheffield", "Cardiff", "Belfast", "Leicester", "Nottingham", "Newcastle", "Southampton", "Brighton", "Oxford", "Cambridge", "Reading", "Coventry"],
    "Pays-Bas": ["Amsterdam", "Rotterdam", "La Haye", "Utrecht", "Eindhoven", "Groningue", "Tilburg", "Almere", "Breda", "Nimègue", "Arnhem", "Haarlem", "Leyde", "Maastricht", "Delft"],
    Italie: ["Rome", "Milan", "Naples", "Turin", "Palerme", "Gênes", "Bologne", "Florence", "Bari", "Catane", "Venise", "Vérone", "Padoue", "Trieste", "Brescia", "Prato", "Parme", "Modène"],
    Espagne: ["Madrid", "Barcelone", "Valence", "Séville", "Saragosse", "Malaga", "Murcie", "Palma", "Las Palmas", "Bilbao", "Alicante", "Cordoue", "Valladolid", "Vigo", "Gijón", "Grenade", "Saint-Sébastien"],
    Portugal: ["Lisbonne", "Porto", "Braga", "Coimbra", "Funchal", "Setúbal", "Aveiro", "Faro", "Amadora", "Almada", "Évora", "Guimarães"],
    Autriche: ["Vienne", "Graz", "Linz", "Salzbourg", "Innsbruck", "Klagenfurt", "Villach", "Wels"],
    Irlande: ["Dublin", "Cork", "Limerick", "Galway", "Waterford", "Drogheda", "Kilkenny"],
    "Suède": ["Stockholm", "Göteborg", "Malmö", "Uppsala", "Västerås", "Örebro", "Linköping", "Helsingborg", "Lund"],
    Danemark: ["Copenhague", "Aarhus", "Odense", "Aalborg", "Esbjerg", "Roskilde"],
    "Norvège": ["Oslo", "Bergen", "Trondheim", "Stavanger", "Drammen", "Tromsø", "Kristiansand"],
    Pologne: ["Varsovie", "Cracovie", "Łódź", "Wrocław", "Poznań", "Gdańsk", "Szczecin", "Lublin", "Katowice"]
  };
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[-'’]/g, " ").trim(); }
  function localMatches(q, c) {
    var all = CITIES[c] || [], n = norm(q);
    if (!n) return all.slice(0, 8).map(function (x) { return { name: x }; });
    var starts = all.filter(function (x) { return norm(x).indexOf(n) === 0; }), inside = all.filter(function (x) { return norm(x).indexOf(n) > 0; });
    return starts.concat(inside).slice(0, 8).map(function (x) { return { name: x }; });
  }
  var active = -1, items = [], seq = 0, timer = null;
  function closeList() { list.hidden = true; list.textContent = ""; items = []; active = -1; city.setAttribute("aria-expanded", "false"); city.removeAttribute("aria-activedescendant"); }
  function pick(i) { if (!items[i]) return; city.value = items[i].name; closeList(); }
  function show(res) {
    list.textContent = ""; items = res || []; active = -1;
    if (!items.length) return closeList();
    items.forEach(function (it, i) {
      var li = document.createElement("li"); li.id = "city-opt-" + i; li.setAttribute("role", "option"); li.className = "city-opt";
      li.textContent = it.name;
      if (it.sub) { var s = document.createElement("span"); s.className = "city-sub"; s.textContent = it.sub; li.appendChild(s); }
      li.onmousedown = function (e) { e.preventDefault(); pick(i); }; // avant que le champ ne perde le focus
      list.appendChild(li);
    });
    list.hidden = false; city.setAttribute("aria-expanded", "true");
  }
  function mark(i) {
    active = i;
    Array.prototype.forEach.call(list.children, function (li, k) { li.setAttribute("aria-selected", k === i ? "true" : "false"); });
    if (i >= 0) { city.setAttribute("aria-activedescendant", "city-opt-" + i); list.children[i].scrollIntoView({ block: "nearest" }); }
  }
  function suggest() {
    var q = city.value.trim(), c = country.value, my = ++seq;
    if (c !== "France" || q.length < 2) return show(localMatches(q, c));
    clearTimeout(timer);
    timer = setTimeout(function () {
      fetch("https://geo.api.gouv.fr/communes?nom=" + encodeURIComponent(q) + "&fields=nom,codeDepartement&boost=population&limit=8")
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (rows) {
          if (my !== seq) return; // une réponse plus récente est déjà arrivée
          var seen = {}, res = [];
          rows.forEach(function (r) { var k = r.nom + "|" + r.codeDepartement; if (seen[k]) return; seen[k] = 1; res.push({ name: r.nom, sub: r.codeDepartement || "" }); });
          show(res);
        })
        .catch(function () { if (my === seq) show(localMatches(q, c)); }); // sans réseau : la liste intégrée
    }, 180);
  }
  city.addEventListener("input", suggest);
  city.addEventListener("focus", suggest);
  city.addEventListener("blur", function () { setTimeout(closeList, 120); });
  city.addEventListener("keydown", function (e) {
    if (list.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); mark(Math.min(items.length - 1, active + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mark(Math.max(0, active - 1)); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { closeList(); }
  });
  country.addEventListener("change", function () { city.value = ""; closeList(); });

  // ---------- 5. Langues parlées : une case déroulante, puis « + Ajouter une langue » ----------
  // Les cases à cocher d'origine restent (cachées) : l'enregistrement les lit toujours.
  var spoken = $("spoken"), rows = document.createElement("div"); rows.id = "spoken-rows"; rows.className = "spoken-rows";
  spoken.parentNode.insertBefore(rows, spoken.nextSibling);
  spoken.hidden = true;
  var spLab = spoken.previousElementSibling; if (spLab && spLab.tagName === "LABEL") { spLab.id = "spoken-lab"; rows.setAttribute("role", "group"); rows.setAttribute("aria-labelledby", "spoken-lab"); }
  var addBtn = document.createElement("button"); addBtn.type = "button"; addBtn.id = "add-lang"; addBtn.className = "add-lang";
  addBtn.setAttribute("data-i18n", "add_lang"); addBtn.textContent = t("add_lang");
  rows.parentNode.insertBefore(addBtn, rows.nextSibling);

  function chosen() { return Array.prototype.map.call(rows.querySelectorAll("select"), function (s) { return s.value; }); }
  function syncBoxes() {
    var c = chosen();
    Array.prototype.forEach.call(spoken.querySelectorAll("input"), function (b) { b.checked = c.indexOf(b.value) !== -1; });
    addBtn.hidden = c.length >= Object.keys(LANG_NAMES).length;
  }
  function refreshOptions() {
    // Une langue déjà choisie n'est pas proposée dans les autres cases
    var sels = rows.querySelectorAll("select"), c = chosen();
    Array.prototype.forEach.call(sels, function (s) {
      var v = s.value; s.textContent = "";
      Object.keys(LANG_NAMES).forEach(function (code) {
        if (code !== v && c.indexOf(code) !== -1) return;
        var o = document.createElement("option"); o.value = code; o.textContent = LANG_NAMES[code]; s.appendChild(o);
      });
      s.value = v;
    });
  }
  function addRow(code) {
    var row = document.createElement("div"); row.className = "spoken-row";
    var s = document.createElement("select"); s.setAttribute("aria-label", t("spoken"));
    var o = document.createElement("option"); o.value = code; o.textContent = LANG_NAMES[code] || code; s.appendChild(o); s.value = code;
    s.onchange = function () { refreshOptions(); syncBoxes(); };
    row.appendChild(s);
    var x = document.createElement("button"); x.type = "button"; x.className = "spoken-x"; x.textContent = "×";
    x.setAttribute("aria-label", t("remove_lang")); x.title = t("remove_lang");
    x.onclick = function () { row.remove(); if (!rows.children.length) addRow("fr"); paintX(); refreshOptions(); syncBoxes(); };
    row.appendChild(x);
    rows.appendChild(row);
  }
  function paintX() { var xs = rows.querySelectorAll(".spoken-x"); Array.prototype.forEach.call(xs, function (x) { x.hidden = xs.length < 2; }); }
  function buildRows(list) {
    buildSpoken();
    rows.textContent = "";
    (list && list.length ? list : ["fr"]).forEach(function (c) { if (LANG_NAMES[c]) addRow(c); });
    if (!rows.children.length) addRow("fr");
    paintX(); refreshOptions(); syncBoxes();
  }
  addBtn.onclick = function () {
    var c = chosen(), next = Object.keys(LANG_NAMES).filter(function (k) { return c.indexOf(k) === -1; })[0];
    if (!next) return;
    addRow(next); paintX(); refreshOptions(); syncBoxes();
    var ss = rows.querySelectorAll("select"); ss[ss.length - 1].focus();
  };

  // ---------- Remplissage du formulaire et changement de langue ----------
  var _fill = fillForm;
  fillForm = function (p) {
    var r = _fill.apply(this, arguments);
    dropEmptyCountry();
    if (!$("country").value) $("country").value = "France";
    PICKS.forEach(paintPick);
    buildRows((p && p.spoken) || []);
    closeList();
    return r;
  };
  var _i18n = applyI18n;
  applyI18n = function () {
    var r = _i18n.apply(this, arguments);
    dropEmptyCountry();
    PICKS.forEach(buildPick);
    if (rows.children.length) { var keep = chosen(); buildRows(keep); }
    addBtn.textContent = t("add_lang");
    Array.prototype.forEach.call(rows.querySelectorAll(".spoken-x"), function (x) { x.setAttribute("aria-label", t("remove_lang")); x.title = t("remove_lang"); });
    return r;
  };
})();
