// Page d'accueil « immersive » : ouverture animée avec le cadenas de jade (activée pour tous les visiteurs)
// - Ouverture : un cadenas de jade chinois dont l'anse se referme quand on fait défiler, avec trois phrases
//   et la signification du cadenas en petit italique. (?disque : l'ancienne version avec le disque « bi ».)
// - Ensuite, les blocs de la page apparaissent en fondu quand on arrive dessus.

(function () {
  var q = new URLSearchParams(location.search);
  // Activée pour tous les visiteurs. ?immersif=0 la coupe (pour tester) ; ?disque montre l'ancienne version avec le disque.
  if (q.get("immersif") === "0") return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOCK = !q.has("disque");   // cadenas de jade chinois (长命锁)
  var land = $("landing"), hero = land && land.querySelector(".lp-hero");
  if (!land || !hero) return;
  document.documentElement.classList.add("imm");
  if (LOCK) document.documentElement.classList.add("imm-lock");
  // Démo : « dating » écrit droit (sans italique) avec ?immersif&droit
  if (q.has("droit")) document.documentElement.classList.add("imm-droit");

  // ---------- 1. L'ouverture ----------
  var intro = document.createElement("section");
  intro.className = "imm-intro"; intro.setAttribute("aria-label", "Jade");
  intro.innerHTML =
    '<div class="imm-stage">' +
      '<canvas class="imm-canvas" aria-hidden="true"></canvas>' +
      '<svg class="imm-svg" viewBox="-200 -120 400 240" aria-hidden="true">' +
        '<defs><linearGradient id="imm-g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9dcc8"/><stop offset="1" stop-color="#6fa58a"/></linearGradient>' +
        '<linearGradient id="imm-g2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7e3d3"/><stop offset="1" stop-color="#7fb398"/></linearGradient></defs>' +
        '<path class="imm-half imm-l" d="M-3 -90 A90 90 0 0 0 -3 90 L-3 32 A32 32 0 0 1 -3 -32 Z" fill="url(#imm-g1)"/>' +
        '<path class="imm-half imm-r" d="M3 -90 A90 90 0 0 1 3 90 L3 32 A32 32 0 0 0 3 -32 Z" fill="url(#imm-g2)"/>' +
      '</svg>' +
      '<div class="imm-lines">' +
        '<p class="imm-line imm-l1"><span class="imm-brand"><span class="imm-jade">Jade</span><em class="imm-dating">dating</em></span><span class="imm-sub" data-i18n="imm_l1"></span></p>' +
        '<p class="imm-line imm-l2" data-i18n="' + (LOCK ? 'imm_l2_lock' : 'imm_l2') + '"></p>' +
        '<p class="imm-line imm-l3" data-i18n="imm_l3"></p>' +
        (LOCK ? '<p class="imm-note" data-i18n="imm_note_lock"></p>' : '') +
      '</div>' +
      '<div class="imm-hint"><span data-i18n="imm_hint"></span><i aria-hidden="true"></i></div>' +
    '</div>';
  land.insertBefore(intro, hero);
  // Démo : « dating » en italique à côté de Jade, aussi dans la barre du haut
  var logo = land.querySelector(".lp-logo");
  if (logo && !logo.querySelector(".imm-jade") && !logo.querySelector(".jl-jade")) {   // « Jade » penché (mêmes lettres, même taille)
    var jw = document.createElement("span"); jw.className = "imm-jade"; jw.textContent = logo.textContent.trim(); logo.textContent = ""; logo.appendChild(jw);
  }
  if (logo && !logo.querySelector(".imm-dating") && !logo.querySelector(".jl-dating")) { var em = document.createElement("em"); em.className = "imm-dating"; em.textContent = "dating"; logo.appendChild(em); }
  // Textes de secours (au cas où le fichier de traductions en mémoire du navigateur serait plus ancien)
  var IMM_TXT = {
    fr: { imm_l1: "Rencontres sincères · Communauté asiatique", imm_l2: "Chacun porte une moitié.", imm_l2_lock: "Ce qui est précieux se garde.", imm_note_lock: "En Chine, le « cadenas de longue vie » (长命锁) est un porte-bonheur que l'on offre à ceux qu'on aime, pour les protéger et leur souhaiter une longue vie. Chez Jade, il garde ce qui compte vraiment : la personne que vous cherchez.", imm_l3: "Trouvez votre précieux.", imm_hint: "Faites défiler" },
    en: { imm_l1: "Sincere dating · Asian community", imm_l2: "Everyone carries one half.", imm_l2_lock: "What is precious is worth keeping.", imm_note_lock: "In China, the “longevity lock” (长命锁) is a good-luck charm given to loved ones to protect them and wish them a long life. At Jade, it keeps what truly matters: the person you are looking for.", imm_l3: "Find your precious one.", imm_hint: "Scroll" }
  };
  function tx(k) { var v = t(k); return v !== k ? v : ((IMM_TXT[lang] || IMM_TXT.fr)[k] || IMM_TXT.fr[k]); }
  function paintTexts() {
    Array.prototype.forEach.call(intro.querySelectorAll("[data-i18n]"), function (el) { el.textContent = tx(el.getAttribute("data-i18n")); });
  }
  paintTexts();
  var _applyI18nImm = applyI18n;
  applyI18n = function () { var out = _applyI18nImm.apply(this, arguments); try { paintTexts(); } catch (e) {} return out; };

  var stage = intro.querySelector(".imm-stage"), canvas = intro.querySelector(".imm-canvas");
  var lines = [intro.querySelector(".imm-l1"), intro.querySelector(".imm-l2"), intro.querySelector(".imm-l3")];
  var note = intro.querySelector(".imm-note");
  var hint = intro.querySelector(".imm-hint"), halfL = intro.querySelector(".imm-l"), halfR = intro.querySelector(".imm-r");

  // Contour du cadenas chinois : côté droit en courbes, le côté gauche est le miroir
  var LOCK_R = [
    [0.9, -1.15, 1.55, -0.85, 1.62, -0.25],
    [1.68, 0.15, 1.72, 0.5, 1.5, 0.68],
    [1.38, 0.78, 1.18, 0.74, 1.12, 0.62],
    [1.0, 0.95, 0.55, 1.05, 0.38, 0.78],
    [0.28, 0.62, 0.1, 0.6, 0, 0.66]
  ];
  function lockOutline(move, curve, sc, cy) {
    function P(x, y) { return [x * sc, cy + (y - cy) * sc]; }
    var pts = [[0, -1.15]].concat(LOCK_R.map(function (g) { return [g[4], g[5]]; }));
    var st = P(0, -1.15); move(st[0], st[1]);
    LOCK_R.forEach(function (g) { var a = P(g[0], g[1]), b = P(g[2], g[3]), c = P(g[4], g[5]); curve(a, b, c); });
    for (var i = LOCK_R.length - 1; i >= 0; i--) {
      var g = LOCK_R[i], a = P(-g[2], g[3]), b = P(-g[0], g[1]), c = P(-pts[i][0], pts[i][1]); curve(a, b, c);
    }
  }
  var lockShackleSvg = null;
  if (LOCK) {
    var d = "";
    lockOutline(function (x, y) { d += "M" + (x * 60).toFixed(1) + " " + (-y * 60).toFixed(1); },
      function (a, b, c) { d += "C" + [a, b, c].map(function (p) { return (p[0] * 60).toFixed(1) + " " + (-p[1] * 60).toFixed(1); }).join(" "); }, 1, -0.2);
    var svg = intro.querySelector(".imm-svg");
    svg.setAttribute("viewBox", "-130 -170 260 330");
    svg.innerHTML = '<defs><linearGradient id="imm-lk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9dcc8"/><stop offset="1" stop-color="#5f9277"/></linearGradient></defs>' +
      '<path class="imm-shackle" d="M-45 -40 L-45 -66 A45 45 0 0 1 45 -66 L45 -40" fill="none" stroke="#c9a24a" stroke-width="12" stroke-linecap="round"/>' +
      '<path class="imm-lockbody" d="' + d + 'Z" fill="url(#imm-lk)"/>' +
      '<circle cx="0" cy="9" r="24" fill="#c9a24a"/><rect x="-8" y="1" width="16" height="16" fill="#e8f1ea"/>' +
      '<path d="M0 69 L0 84" stroke="#b8312b" stroke-width="3"/><circle cx="0" cy="90" r="8" fill="#b8312b"/><path d="M-9 98 L9 98 L5 150 L-5 150 Z" fill="#b8312b"/>';
    lockShackleSvg = svg.querySelector(".imm-shackle");
  }

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function band(p, a, b, c, d) { return p < a || p > d ? 0 : p < b ? (p - a) / (b - a) : p <= c ? 1 : 1 - (p - c) / (d - c); }   // 0 → 1 → 0

  // Avancement dans l'ouverture : 0 en haut, 1 quand elle est passée
  function progress() {
    if (reduce) return 0.7;
    var r = intro.getBoundingClientRect(), total = intro.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-r.top / total) : 1;
  }

  var three = null;   // { renderer, scene, camera, left, right, group, glow }

  function paint() {
    var p = progress();
    var join = ease(p / 0.55);                          // 0 = séparées, 1 = réunies
    lines[0].style.opacity = reduce ? 0 : band(p, -1, -1, 0.14, 0.24);
    lines[1].style.opacity = reduce ? 0 : band(p, 0.2, 0.3, 0.44, 0.54);
    lines[2].style.opacity = reduce ? 1 : band(p, 0.58, 0.68, 0.86, 0.96);
    lines.forEach(function (l, i) { l.style.transform = "translateY(" + ((1 - Number(l.style.opacity)) * (i === 0 ? -14 : 18)) + "px)"; });
    hint.style.opacity = reduce ? 0 : clamp(1 - p * 8);
    if (note) note.style.opacity = reduce ? 1 : band(p, 0.24, 0.34, 0.88, 0.97);   // la signification du cadenas, en petit
    stage.style.setProperty("--fade", clamp((p - 0.9) / 0.1));
    if (three && three.lock) {
      var P = three.parts, open = 1 - join, after2 = clamp((p - 0.55) / 0.35);
      P.pivot.rotation.y = open * 1.15; P.pivot.position.y = open * 0.5;      // l'anse se referme
      P.inner.rotation.y = open * 0.7; P.inner.rotation.x = -0.25 * open;
      var click = p > 0.53 && p < 0.62 ? Math.sin((p - 0.53) / 0.09 * Math.PI) * 0.05 : 0;   // petit « clic »
      three.group.scale.setScalar(0.82 * (1 + after2 * 0.06 + click));
      three.glow.material.opacity = 0.55 * ease(after2);
      three.join = join;
    } else if (three) {
      var sep = (1 - join) * (three.sepMax || 2);
      three.left.position.x = -sep; three.right.position.x = sep;
      var ys = (1 - join) * (three.ySep || 0);            // écran étroit : les moitiés s'écartent aussi en hauteur
      three.left.position.y = ys; three.right.position.y = -ys;
      three.join = join;
      three.left.rotation.y = (1 - join) * 0.9; three.right.rotation.y = -(1 - join) * 0.9;
      three.left.rotation.z = (1 - join) * 0.5; three.right.rotation.z = -(1 - join) * 0.5;
      var after = clamp((p - 0.55) / 0.35);
      three.group.rotation.x = -0.35 + after * 0.35;
      three.group.scale.setScalar(1 + after * 0.12);
      three.glow.material.opacity = 0.55 * ease(after);
    } else if (LOCK) {
      if (lockShackleSvg) lockShackleSvg.setAttribute("transform", "translate(0 " + (-(1 - join) * 30) + ")");
    } else {
      var px = (1 - join) * 150, rot = (1 - join) * 24;
      halfL.setAttribute("transform", "translate(" + (-px) + " 0) rotate(" + (-rot) + ")");
      halfR.setAttribute("transform", "translate(" + px + " 0) rotate(" + rot + ")");
    }
  }

  // La 3D (Three.js) ; si elle ne se charge pas, le dessin plat prend le relais
  function start3D() {
    if (reduce) return;
    var test = document.createElement("canvas");
    if (!(test.getContext("webgl2") || test.getContext("webgl"))) return;
    import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js").then(function (T) {
      var small = window.innerWidth < 700;
      var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !small, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.outputColorSpace = T.SRGBColorSpace;
      var scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.1, 100);

      // Une moitié de disque : un demi-anneau épais aux bords arrondis
      function halfDisc(color) {
        var R = 1.6, r = 0.56, s = new T.Shape();
        s.absarc(0, 0, R, -Math.PI / 2, Math.PI / 2, false);
        s.lineTo(0, r);
        s.absarc(0, 0, r, Math.PI / 2, -Math.PI / 2, true);
        s.lineTo(0, -R);
        var g = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 72 });
        g.translate(0.03, 0, -0.15);
        var m = new T.MeshPhysicalMaterial({ color: color, roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new T.Color("#f3d9d0") });
        return new T.Mesh(g, m);
      }
      var group = new T.Group(), left = null, right = null, parts = {};
      if (LOCK) {
        var jade = new T.MeshPhysicalMaterial({ color: "#7fb394", roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.5, sheenColor: new T.Color("#e9f5ee") });
        var jadeDark = new T.MeshPhysicalMaterial({ color: "#5c8f73", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3 });
        var gold = new T.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.85, roughness: 0.32 });
        var red = new T.MeshStandardMaterial({ color: "#b8312b", roughness: 0.75 });
        function shapeOf(sc) { var sh = new T.Shape(); lockOutline(function (x, y) { sh.moveTo(x, y); }, function (a, b, c) { sh.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]); }, sc, -0.2); return sh; }
        var inner = new T.Group();
        // Le corps du cadenas
        var bodyG = new T.ExtrudeGeometry(shapeOf(1), { depth: 0.46, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 6, curveSegments: 40 });
        bodyG.translate(0, 0, -0.23); inner.add(new T.Mesh(bodyG, jade));
        // Le cadre gravé en relief sur la face
        var ring = new T.Shape(shapeOf(0.84).getPoints(60)); ring.holes.push(new T.Path(shapeOf(0.76).getPoints(60).reverse()));
        var ringG = new T.ExtrudeGeometry(ring, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
        ringG.translate(0, 0, 0.3); inner.add(new T.Mesh(ringG, jadeDark));
        // La pièce dorée au trou carré, au centre
        var coin = new T.Shape(); coin.absarc(0, -0.15, 0.4, 0, Math.PI * 2, false);
        var hole = new T.Path(); hole.moveTo(-0.13, -0.28); hole.lineTo(-0.13, -0.02); hole.lineTo(0.13, -0.02); hole.lineTo(0.13, -0.28); hole.lineTo(-0.13, -0.28); coin.holes.push(hole);
        var coinG = new T.ExtrudeGeometry(coin, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 48 });
        coinG.translate(0, 0, 0.3); inner.add(new T.Mesh(coinG, gold));
        // L'anse dorée, qui tourne autour de sa branche gauche
        var pivot = new T.Group(); pivot.position.x = -0.75;
        var arc = new T.Mesh(new T.TorusGeometry(0.75, 0.1, 16, 48, Math.PI), gold); arc.position.set(0.75, 1.0, 0); pivot.add(arc);
        [0, 1.5].forEach(function (x) { var leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.4, 16), gold); leg.position.set(x, 0.8, 0); pivot.add(leg); });
        inner.add(pivot);
        // Le pompon rouge
        var tassel = new T.Group(); tassel.position.y = -1.2;
        var cord = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.22, 8), red); cord.position.y = -0.1; tassel.add(cord);
        var knot = new T.Mesh(new T.SphereGeometry(0.13, 20, 16), red); knot.position.y = -0.28; tassel.add(knot);
        var cap = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.08, 20), gold); cap.position.y = -0.44; tassel.add(cap);
        var fringe = new T.Mesh(new T.CylinderGeometry(0.06, 0.17, 0.95, 24), red); fringe.position.y = -0.95; tassel.add(fringe);
        inner.add(tassel);
        inner.position.y = 0.3; group.add(inner); group.scale.setScalar(0.82);
        parts = { inner: inner, pivot: pivot, tassel: tassel };
      } else {
        right = halfDisc("#8fc2a7"); left = halfDisc("#a6d0ba");
        left.geometry = left.geometry.clone(); left.geometry.rotateZ(Math.PI);
        group.add(left); group.add(right);
      }
      scene.add(group);

      // Halo rose derrière le disque quand il est réuni
      var gc = document.createElement("canvas"); gc.width = gc.height = 256;
      var gx = gc.getContext("2d"), rg = gx.createRadialGradient(128, 128, 10, 128, 128, 128);
      rg.addColorStop(0, "rgba(243,217,208,1)"); rg.addColorStop(1, "rgba(243,217,208,0)");
      gx.fillStyle = rg; gx.fillRect(0, 0, 256, 256);
      var glow = new T.Mesh(new T.PlaneGeometry(7, 7), new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false }));
      glow.position.z = -1.2; scene.add(glow);

      scene.add(new T.HemisphereLight("#fff8f2", "#5b5d92", 1.1));
      var key = new T.DirectionalLight("#fff3e6", 1.7); key.position.set(3, 4, 5); scene.add(key);
      var rim = new T.PointLight("#f3b8c4", 30, 20); rim.position.set(-4, -1, 2); scene.add(rim);
      var back = new T.PointLight("#b9bbf0", 18, 20); back.position.set(2, -3, -3); scene.add(back);

      three = { renderer: renderer, scene: scene, camera: camera, left: left, right: right, group: group, glow: glow, lock: LOCK, parts: parts };
      intro.classList.add("imm-3d");
      resize(); paint();
    }).catch(function () {});
  }

  function resize() {
    if (!three) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    three.renderer.setSize(w, h, false);
    three.camera.aspect = w / h;
    // Le disque prend environ 42 % de la hauteur (et jamais plus de 72 % de la largeur)
    var visH = LOCK ? Math.max(7.6, 5.2 / (w / h)) : Math.max(8.1, 4.72 / (w / h)), visW = visH * (w / h);
    three.camera.position.set(0, 0, visH / (2 * Math.tan(16 * Math.PI / 180)));
    three.camera.updateProjectionMatrix();
    three.sepMax = Math.max(0.35, Math.min(2.3, visW / 2 * 0.9 - 1.75));
    three.lift = visH * 0.05;
    three.ySep = (w / h) < 0.8 ? visH * 0.13 : 0;
    three.drop = (w / h) < 0.8 ? visH * 0.08 : 0.25;
    if (LOCK) { three.drop = visH * ((w / h) < 0.8 ? 0.11 : 0.07); three.lift = visH * 0.085; }
  }
  window.addEventListener("resize", resize);

  // On ne dessine que lorsque l'ouverture est à l'écran ; la 3D ne se charge qu'à la première apparition
  // (un membre connecté ne voit pas cette page : rien n'est chargé ni calculé pour lui)
  var visible = false, looping = false, started3D = false, t0 = performance.now();
  function frame(now) {
    if (!visible) { looping = false; return; }
    requestAnimationFrame(frame);
    paint();
    if (three) {
      var k = (now - t0) / 1000;
      three.group.rotation.y = Math.sin(k * 0.6) * 0.12;          // léger balancement
      if (three.lock) three.parts.tassel.rotation.z = Math.sin(k * 1.3) * 0.09;
      three.group.position.y = (three.lift || 0) * (three.join || 0) - (1 - (three.join || 0)) * (three.drop || 0.25) + Math.sin(k * 0.9) * 0.05;
      three.renderer.render(three.scene, three.camera);
    }
  }
  function onShow(isVisible) {
    visible = isVisible;
    if (!visible) return;
    if (!started3D) { started3D = true; start3D(); }
    if (!looping) { looping = true; requestAnimationFrame(frame); }
  }
  paint();
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onShow(e[0].isIntersecting); }).observe(intro);
  else onShow(true);

  // ---------- Réglage de « dating » en direct (?immersif&reglage) ----------
  if (q.has("reglage")) {
    var root = document.documentElement.style;
    var T = [
      { k: "--dat-top", lab: "Hauteur (plus haut ← → plus bas)", min: -1.2, max: 0.3, step: 0.01, v: -0.30 },
      { k: "--dat-gap", lab: "Écart avec le « e »", min: -0.1, max: 0.6, step: 0.01, v: 0.05 },
      { k: "--dat-size", lab: "Taille de « dating »", min: 0.25, max: 1.2, step: 0.01, v: 0.42 }
    ];
    var box = document.createElement("div"); box.className = "imm-tune";
    box.innerHTML = '<h4>Régler « dating »</h4>';
    var code = document.createElement("p"); code.className = "tcode";
    function codeText() { return "Hauteur " + T[0].v.toFixed(2) + " · Écart " + T[1].v.toFixed(2) + " · Taille " + T[2].v.toFixed(2); }
    T.forEach(function (o) {
      var l = document.createElement("label"), val = document.createElement("span"), r = document.createElement("input");
      val.className = "tv"; l.textContent = o.lab; l.appendChild(val);
      r.type = "range"; r.min = o.min; r.max = o.max; r.step = o.step; r.value = o.v;
      function upd() { o.v = parseFloat(r.value); val.textContent = o.v.toFixed(2); root.setProperty(o.k, o.v + "em"); code.textContent = codeText(); }
      r.addEventListener("input", upd); box.appendChild(l); box.appendChild(r); o.upd = upd; o.r = r;
    });
    box.appendChild(code);
    var tb = document.createElement("div"); tb.className = "tb";
    var reset = document.createElement("button"); reset.type = "button"; reset.textContent = "Remettre";
    reset.onclick = function () { [-0.30, 0.05, 0.42].forEach(function (v, i) { T[i].r.value = v; T[i].upd(); }); };
    var copy = document.createElement("button"); copy.type = "button"; copy.className = "pri"; copy.textContent = "Copier les réglages";
    copy.onclick = function () {
      var txt = codeText();
      try { navigator.clipboard.writeText(txt).then(function () { copy.textContent = "Copié ✓"; setTimeout(function () { copy.textContent = "Copier les réglages"; }, 1800); }); }
      catch (e) { prompt("Copie ce texte :", txt); }
    };
    tb.appendChild(reset); tb.appendChild(copy); box.appendChild(tb);
    document.body.appendChild(box);
    T.forEach(function (o) { o.upd(); });
  }

  // ---------- 2. Les blocs apparaissent en fondu ----------
  if (reduce || !("IntersectionObserver" in window)) return;
  var sel = [".lp-hero-text > *", ".lp-map", ".lp-map-grid > article", ".lp-types-text > *", ".lp-types-grid > *", ".lp-types-cta",
    ".lp-sec .lp-h2", ".lp-sec .lp-kicker", ".lp-quote", ".lp-spirit-side > *", ".lp-steps > *", ".lp-act-i", ".lp-rules > *", ".lp-vals > *", ".lp-cols > *"];
  var seen = [];
  sel.forEach(function (s) {
    Array.prototype.forEach.call(land.querySelectorAll(s), function (el, i) {
      if (seen.indexOf(el) !== -1 || intro.contains(el)) return;
      seen.push(el); el.classList.add("rv"); el.style.setProperty("--d", (Math.min(i, 8) * 70) + "ms");
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  seen.forEach(function (el) { io.observe(el); });
})();
