// Date de naissance : trois listes (jour, mois, année) au lieu du calendrier,
// pour choisir son année directement. Le champ caché #birth garde la date AAAA-MM-JJ.
(function () {
  var birth = $("birth"); if (!birth) return;
  var box = document.createElement("div"); box.className = "birth-3"; box.setAttribute("role", "group");
  var d = document.createElement("select"), m = document.createElement("select"), y = document.createElement("select");
  d.id = "birth-d"; m.id = "birth-m"; y.id = "birth-y";
  box.appendChild(d); box.appendChild(m); box.appendChild(y);
  birth.parentNode.insertBefore(box, birth.nextSibling);
  birth.hidden = true; birth.classList.add("birth-src");
  var lab = document.querySelector('label[for="birth"]');
  if (lab) { lab.setAttribute("for", "birth-d"); lab.id = "birth-lab"; box.setAttribute("aria-labelledby", "birth-lab"); }

  function opt(sel, v, txt) { var o = document.createElement("option"); o.value = v; o.textContent = txt; sel.appendChild(o); }
  function daysIn(yr, mo) { return new Date(yr || 2000, mo, 0).getDate(); } // 2000 : année bissextile, le 29 février reste possible
  function fillDays() {
    var keep = d.value, n = m.value ? daysIn(+y.value, +m.value) : 31;
    d.textContent = ""; opt(d, "", t("b_day"));
    for (var i = 1; i <= n; i++) opt(d, String(i), String(i));
    d.value = keep && +keep <= n ? keep : "";
  }
  function fillMonths() {
    var keep = m.value, fmt;
    try { fmt = new Intl.DateTimeFormat(lang, { month: "long" }); } catch (e) { fmt = new Intl.DateTimeFormat("fr", { month: "long" }); }
    m.textContent = ""; opt(m, "", t("b_month"));
    for (var i = 1; i <= 12; i++) { var s = fmt.format(new Date(2000, i - 1, 15)); opt(m, String(i), s.charAt(0).toUpperCase() + s.slice(1)); }
    m.value = keep;
  }
  function fillYears() {
    var keep = y.value, now = new Date().getFullYear();
    y.textContent = ""; opt(y, "", t("b_year"));
    for (var yr = now - 18; yr >= now - 100; yr--) opt(y, String(yr), String(yr)); // les plus jeunes ont 18 ans cette année
    y.value = keep;
  }
  function sync() {
    fillDays();
    birth.value = d.value && m.value && y.value
      ? y.value + "-" + ("0" + m.value).slice(-2) + "-" + ("0" + d.value).slice(-2) : "";
  }
  function labels() { d.setAttribute("aria-label", t("b_day")); m.setAttribute("aria-label", t("b_month")); y.setAttribute("aria-label", t("b_year")); }
  [d, m, y].forEach(function (s) { s.addEventListener("change", sync); });
  fillYears(); fillMonths(); fillDays(); labels();

  var _i18n = applyI18n;
  applyI18n = function () { var r = _i18n.apply(this, arguments); fillYears(); fillMonths(); fillDays(); labels(); return r; };
})();
