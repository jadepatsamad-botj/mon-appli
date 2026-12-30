// Page d'accueil : ouverture en plein écran avec le cadenas de jade chinois (长命锁).
//  1. Écran plein, sans barre du haut ni texte : le cadenas ouvert et « Faites défiler » en bas.
//  2. Au premier défilement (ou toucher, ou touche du clavier), l'anse se referme : « Ce qui est précieux se garde. »
//     avec, en petit italique, la signification du cadenas.
//  3. 5 secondes plus tard : « Trouvez votre précieux. »
//  4. Une clé arrive par la droite, entre dans le trou carré de la pièce, tourne : le cadenas s'ouvre.
//  5. Un bouton « Accéder à la suite » montre le reste de la page.
// Elle s'affiche à chaque ouverture et à chaque rechargement de Jade, pour tout le monde (visiteurs et membres),
// sauf pour un lien de mot de passe / de confirmation reçu par e-mail, ou avec ?immersif=0.

(function () {
  var q = new URLSearchParams(location.search);
  var land = $("landing"), hero = land && land.querySelector(".lp-hero");
  if (!land || !hero) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Les blocs de la page apparaissent en fondu ----------
  var revealed = false;
  function reveals() {
    if (revealed || reduce || !("IntersectionObserver" in window)) return;
    revealed = true;
    document.documentElement.classList.add("imm");
    var sel = [".lp-hero-text > *", ".lp-map", ".lp-map-grid > article", ".lp-types-text > *", ".lp-types-grid > *", ".lp-types-cta",
      ".lp-sec .lp-h2", ".lp-sec .lp-kicker", ".lp-quote", ".lp-spirit-side > *", ".lp-steps > *", ".lp-act-i", ".lp-rules > *", ".lp-vals > *", ".lp-cols > *"];
    var seen = [];
    sel.forEach(function (s) {
      Array.prototype.forEach.call(land.querySelectorAll(s), function (el, i) {
        if (seen.indexOf(el) !== -1) return;
        seen.push(el); el.classList.add("rv"); el.style.setProperty("--d", (Math.min(i, 8) * 70) + "ms");
      });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    seen.forEach(function (el) { io.observe(el); });
  }

  var seenGate = false;
  try { seenGate = sessionStorage.getItem("jade_gate") === "1"; } catch (e) {}
  var special = /token_hash|code=|type=|error/.test(location.search) || !!location.hash;
  var gateOpen = false;

  function openGate() {
    if (gateOpen) return;
    gateOpen = true;

    // ---------- Textes ----------
    var IMM_TXT = {
      fr: { imm_l2_lock: "Ce qui est précieux se garde.", imm_l3: "Trouvez votre précieux.", imm_hint: "Faites défiler", imm_enter: "Accéder à la suite",
        imm_note_lock: "En Chine, le « cadenas de longue vie » (长命锁) est un porte-bonheur que l'on offre à ceux qu'on aime, pour les protéger et leur souhaiter une longue vie. Chez Jade, il garde ce qui compte vraiment : la personne que vous cherchez." },
      en: { imm_l2_lock: "What is precious is worth keeping.", imm_l3: "Find your precious one.", imm_hint: "Scroll", imm_enter: "Continue",
        imm_note_lock: "In China, the “longevity lock” (长命锁) is a good-luck charm given to loved ones to protect them and wish them a long life. At Jade, it keeps what truly matters: the person you are looking for." }
    };
    function tx(k) { var v = t(k); return v !== k ? v : ((IMM_TXT[lang] || IMM_TXT.fr)[k] || IMM_TXT.fr[k]); }

    // ---------- L'écran d'ouverture ----------
    document.documentElement.classList.add("imm-gated");
    var gate = document.createElement("section");
    gate.className = "imm-gate"; gate.setAttribute("aria-label", "Jade");
    gate.innerHTML =
      '<canvas class="imm-canvas" aria-hidden="true"></canvas>' +
      '<svg class="imm-svg" viewBox="-200 -190 400 380" aria-hidden="true"></svg>' +
      '<p class="imm-line imm-l2" data-i18n="imm_l2_lock"></p>' +
      '<p class="imm-line imm-l3" data-i18n="imm_l3"></p>' +
      '<p class="imm-note" data-i18n="imm_note_lock"></p>' +
      '<button type="button" class="imm-enter" data-i18n="imm_enter" hidden></button>' +
      '<div class="imm-hint"><span data-i18n="imm_hint"></span><i aria-hidden="true"></i></div>';
    document.body.appendChild(gate);   // par-dessus tout : page d'accueil comme appli
    function paintTexts() { Array.prototype.forEach.call(gate.querySelectorAll("[data-i18n]"), function (el) { el.textContent = tx(el.getAttribute("data-i18n")); }); }
    paintTexts();
    gatePaint = paintTexts;

    var canvas = gate.querySelector(".imm-canvas"), svg = gate.querySelector(".imm-svg");
    var l2 = gate.querySelector(".imm-l2"), l3 = gate.querySelector(".imm-l3"), note = gate.querySelector(".imm-note");
    var hint = gate.querySelector(".imm-hint"), enter = gate.querySelector(".imm-enter");
    var bar = land.querySelector(".lp-bar"); if (bar) bar.setAttribute("inert", "");

    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function ease(x) { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function seg(t, a, b) { return ease((t - a) / (b - a)); }            // 0 → 1 entre a et b secondes
    function fade(el, v) { el.style.opacity = v; el.style.transform = "translateY(" + ((1 - v) * 14) + "px)"; }

    // Déroulé, en secondes après le premier défilement
    var T_CLOSE = 1.3, T_L2 = 0.6, T_L3 = 6.4, T_BTN = 7.6;
    // Après le clic sur « Accéder à la suite » : la clé arrive (0 → 1,6 s), tourne (→ 2,3 s), le cadenas s'ouvre (→ 3,1 s), puis on entre
    var K_IN = 1.6, K_TURN = 2.3, K_OPEN = 3.1, K_END = 3.7;
    var tKey = 0, keying = false;
    var started = false, t0 = 0, done = false;

    // ---------- Contour du cadenas (côté droit en courbes, le gauche en miroir) ----------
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

    // ---------- Dessin plat (si la 3D n'est pas possible) ----------
    (function () {
      var d = "";
      lockOutline(function (x, y) { d += "M" + (x * 70).toFixed(1) + " " + (-y * 70).toFixed(1); },
        function (a, b, c) { d += "C" + [a, b, c].map(function (p) { return (p[0] * 70).toFixed(1) + " " + (-p[1] * 70).toFixed(1); }).join(" "); }, 1, -0.2);
      svg.innerHTML = '<defs><linearGradient id="imm-lk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9dcc8"/><stop offset="1" stop-color="#5f9277"/></linearGradient></defs>' +
        '<path class="imm-shackle" d="M-52 -48 L-52 -78 A52 52 0 0 1 52 -78 L52 -48" fill="none" stroke="#c9a24a" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="' + d + 'Z" fill="url(#imm-lk)"/>' +
        '<circle cx="0" cy="10" r="28" fill="#c9a24a"/><rect x="-9" y="1" width="18" height="18" fill="#e8f1ea"/>' +
        '<path d="M0 80 L0 96" stroke="#b8312b" stroke-width="3"/><circle cx="0" cy="102" r="9" fill="#b8312b"/><path d="M-10 111 L10 111 L6 170 L-6 170 Z" fill="#b8312b"/>' +
        '<g class="imm-key" transform="translate(400 0)"><circle cx="96" cy="10" r="20" fill="none" stroke="#c9a24a" stroke-width="8"/><rect x="0" y="6" width="76" height="8" rx="3" fill="#c9a24a"/><rect x="10" y="14" width="10" height="16" fill="#c9a24a"/><rect x="26" y="14" width="7" height="11" fill="#c9a24a"/></g>';
    })();
    var svgShackle = svg.querySelector(".imm-shackle"), svgKey = svg.querySelector(".imm-key");

    var three = null;

    // État du cadenas selon le temps écoulé
    function state(t) {
      if (!started) return { open: 1, face: 0, key: 0, turn: 0, glow: 0, click: 0 };
      var kt = keying ? (performance.now() - tKey) / 1000 : -1;
      var close = seg(t, 0, T_CLOSE), reopen = keying ? seg(kt, K_TURN, K_OPEN) : 0;
      var click = t > T_CLOSE - 0.1 && t < T_CLOSE + 0.25 ? Math.sin((t - T_CLOSE + 0.1) / 0.35 * Math.PI) * 0.05 : 0;
      return { open: (1 - close) + reopen, face: close, key: keying ? seg(kt, 0, K_IN) : 0, turn: keying ? seg(kt, K_IN + 0.1, K_TURN) : 0, glow: keying ? seg(kt, K_TURN, K_END) : 0, click: click };
    }

    function paint(now) {
      var t = started ? (now - t0) / 1000 : 0, s = state(t);
      if (!reduce) {
        fade(l2, started ? Math.min(seg(t, T_L2, T_L2 + 0.8), 1 - seg(t, T_L3 - 0.6, T_L3)) : 0);
        fade(l3, started ? seg(t, T_L3, T_L3 + 0.8) : 0);
        fade(note, started && !keying ? seg(t, T_L2 + 0.3, T_L2 + 1.1) * (1 - seg(t, T_BTN - 0.5, T_BTN)) : 0);   // le bouton prend sa place
        hint.style.opacity = started ? 1 - seg(t, 0, 0.4) : 1;
        if (started && !keying && t >= T_BTN && enter.hidden) { enter.hidden = false; requestAnimationFrame(function () { enter.classList.add("on"); }); }
      }
      if (three) {
        var P = three.parts;
        P.pivot.rotation.y = s.open * 1.15; P.pivot.position.y = s.open * 0.5;
        P.inner.rotation.y = (1 - s.face) * 0.6; P.inner.rotation.x = -0.2 * (1 - s.face);
        three.group.scale.setScalar(three.base * (1 + s.click));
        three.glow.material.opacity = 0.6 * s.glow;
        // La clé : arrive de la droite, entre dans le trou carré, tourne
        var k = P.key, e = s.key;
        k.visible = e > 0;
        k.position.set(0.02 + (1 - e) * 6.5, -0.15 + (1 - e) * 0.9, 0.44 + (1 - e) * 1.2);
        k.rotation.set(s.turn * Math.PI / 3, -0.55 * e, (1 - e) * 0.5);
        three.group.rotation.y = Math.sin(now / 1000 * 0.6) * (keying ? 0.03 : 0.12);
        three.group.position.y = three.lift + Math.sin(now / 1000 * 0.9) * 0.05;
        P.tassel.rotation.z = Math.sin(now / 1000 * 1.3) * 0.09;
        three.renderer.render(three.scene, three.camera);
      } else {
        svgShackle.setAttribute("transform", "translate(0 " + (-s.open * 34) + ")");
        svgKey.setAttribute("transform", "translate(" + ((1 - s.key) * 260 + 2) + " 0)");
      }
    }

    // ---------- La 3D (Three.js) ----------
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
        var jade = new T.MeshPhysicalMaterial({ color: "#7fb394", roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.5, sheenColor: new T.Color("#e9f5ee") });
        var jadeDark = new T.MeshPhysicalMaterial({ color: "#5c8f73", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.3 });
        var gold = new T.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.85, roughness: 0.32 });
        var red = new T.MeshStandardMaterial({ color: "#b8312b", roughness: 0.75 });
        function shapeOf(sc) { var sh = new T.Shape(); lockOutline(function (x, y) { sh.moveTo(x, y); }, function (a, b, c) { sh.bezierCurveTo(a[0], a[1], b[0], b[1], c[0], c[1]); }, sc, -0.2); return sh; }

        var group = new T.Group(), inner = new T.Group();
        var bodyG = new T.ExtrudeGeometry(shapeOf(1), { depth: 0.46, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 6, curveSegments: 40 });
        bodyG.translate(0, 0, -0.23); inner.add(new T.Mesh(bodyG, jade));
        var ring = new T.Shape(shapeOf(0.84).getPoints(60)); ring.holes.push(new T.Path(shapeOf(0.76).getPoints(60).reverse()));
        var ringG = new T.ExtrudeGeometry(ring, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
        ringG.translate(0, 0, 0.3); inner.add(new T.Mesh(ringG, jadeDark));
        var coin = new T.Shape(); coin.absarc(0, -0.15, 0.4, 0, Math.PI * 2, false);
        var hole = new T.Path(); hole.moveTo(-0.13, -0.28); hole.lineTo(-0.13, -0.02); hole.lineTo(0.13, -0.02); hole.lineTo(0.13, -0.28); hole.lineTo(-0.13, -0.28); coin.holes.push(hole);
        var coinG = new T.ExtrudeGeometry(coin, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 48 });
        coinG.translate(0, 0, 0.3); inner.add(new T.Mesh(coinG, gold));
        var pivot = new T.Group(); pivot.position.x = -0.75;
        var arc = new T.Mesh(new T.TorusGeometry(0.75, 0.1, 16, 48, Math.PI), gold); arc.position.set(0.75, 1.0, 0); pivot.add(arc);
        [0, 1.5].forEach(function (x) { var leg = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.4, 16), gold); leg.position.set(x, 0.8, 0); pivot.add(leg); });
        inner.add(pivot);
        var tassel = new T.Group(); tassel.position.y = -1.2;
        var cord = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.22, 8), red); cord.position.y = -0.1; tassel.add(cord);
        var knot = new T.Mesh(new T.SphereGeometry(0.13, 20, 16), red); knot.position.y = -0.28; tassel.add(knot);
        var cap = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.08, 20), gold); cap.position.y = -0.44; tassel.add(cap);
        var fringe = new T.Mesh(new T.CylinderGeometry(0.06, 0.17, 0.95, 24), red); fringe.position.y = -0.95; tassel.add(fringe);
        inner.add(tassel);
        // La clé dorée (pointe à gauche, anneau à droite)
        var key = new T.Group();
        var shaft = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 1.15, 16), gold); shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.575; key.add(shaft);
        var bow = new T.Mesh(new T.TorusGeometry(0.3, 0.065, 14, 40), gold); bow.position.x = 1.45; key.add(bow);
        var bead = new T.Mesh(new T.SphereGeometry(0.09, 16, 12), gold); bead.position.x = 1.15; key.add(bead);
        var tooth1 = new T.Mesh(new T.BoxGeometry(0.2, 0.26, 0.05), gold); tooth1.position.set(0.16, -0.15, 0); key.add(tooth1);
        var tooth2 = new T.Mesh(new T.BoxGeometry(0.1, 0.17, 0.05), gold); tooth2.position.set(0.38, -0.11, 0); key.add(tooth2);
        key.visible = false; inner.add(key);
        inner.position.y = 0.3; group.add(inner); scene.add(group);

        var gc = document.createElement("canvas"); gc.width = gc.height = 256;
        var gx = gc.getContext("2d"), rg = gx.createRadialGradient(128, 128, 10, 128, 128, 128);
        rg.addColorStop(0, "rgba(243,217,208,1)"); rg.addColorStop(1, "rgba(243,217,208,0)");
        gx.fillStyle = rg; gx.fillRect(0, 0, 256, 256);
        var glow = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ map: new T.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false }));
        glow.position.z = -1.4; scene.add(glow);

        scene.add(new T.HemisphereLight("#fff8f2", "#5b5d92", 1.1));
        var keyL = new T.DirectionalLight("#fff3e6", 1.7); keyL.position.set(3, 4, 5); scene.add(keyL);
        var rim = new T.PointLight("#f3b8c4", 30, 20); rim.position.set(-4, -1, 2); scene.add(rim);
        var back = new T.PointLight("#b9bbf0", 18, 20); back.position.set(2, -3, -3); scene.add(back);

        three = { renderer: renderer, scene: scene, camera: camera, group: group, glow: glow, base: 1, lift: 0, parts: { inner: inner, pivot: pivot, tassel: tassel, key: key } };
        gate.classList.add("imm-3d");
        resize();
      }).catch(function () {});
    }

    function resize() {
      if (!three) return;
      var w = gate.clientWidth, h = gate.clientHeight, a = w / h;
      three.renderer.setSize(w, h, false);
      three.camera.aspect = a;
      // Le cadenas (anse + pompon) occupe environ 60 % de la hauteur, et jamais plus de 80 % de la largeur
      var visH = Math.max(4.4 / 0.56, 3.6 / (0.8 * a));
      three.camera.position.set(0, 0, visH / (2 * Math.tan(16 * Math.PI / 180)));
      three.camera.updateProjectionMatrix();
      three.lift = visH * 0.075;           // un peu au-dessus du centre, pour laisser la place aux phrases en bas
    }
    window.addEventListener("resize", resize);

    // ---------- Le premier défilement lance l'histoire ----------
    function go() {
      if (started || done) return;
      started = true; t0 = performance.now();
    }
    if (reduce) {
      // Animations réduites : tout est affiché tout de suite, sans mouvement
      hint.style.display = "none"; fade(l2, 0); fade(l3, 1); fade(note, 1); enter.hidden = false; enter.classList.add("on");
    } else {
      gate.addEventListener("wheel", function (e) { if (e.deltaY > 4) go(); }, { passive: true });
      var ty = null;
      gate.addEventListener("touchstart", function (e) { ty = e.touches[0].clientY; }, { passive: true });
      gate.addEventListener("touchmove", function (e) { if (ty !== null && ty - e.touches[0].clientY > 20) go(); }, { passive: true });
      gate.addEventListener("click", function (e) { if (e.target !== enter) go(); });
      document.addEventListener("keydown", function (e) {
        if (done) return;
        if (["ArrowDown", "PageDown", " ", "Spacebar", "Enter"].indexOf(e.key) !== -1 && document.activeElement !== enter) { e.preventDefault(); go(); }
      });
    }

    // ---------- « Accéder à la suite » : la clé vient ouvrir le cadenas, puis on entre ----------
    function finish() {
      if (done) return;
      done = true; gateOpen = false;
      try { sessionStorage.setItem("jade_gate", "1"); } catch (e) {}
      try { mo.disconnect(); } catch (e) {}
      window.removeEventListener("resize", resize);
      gate.classList.add("out");
      if (bar) bar.removeAttribute("inert");
      document.documentElement.classList.remove("imm-gated");
      if (document.body.classList.contains("landing-on")) window.scrollTo(0, 0);
      reveals();
      setTimeout(function () {
        gate.remove();
        if (three) { try { three.renderer.dispose(); } catch (e) {} three = null; }
      }, 900);
    }
    enter.addEventListener("click", function () {
      if (done || keying) return;
      if (reduce) { finish(); return; }
      if (!started) { started = true; t0 = performance.now() - T_BTN * 1000; }
      keying = true; tKey = performance.now();
      enter.classList.remove("on"); enter.disabled = true;
      setTimeout(finish, K_END * 1000);
    });

    // (voir plus haut) On ne dessine que tant que l'écran d'ouverture est affiché
    var looping = false, started3D = false;
    function frame(now) {
      if (done) { looping = false; return; }
      requestAnimationFrame(frame);
      paint(now);
    }
    function kick() {
      var cl = document.body.classList;
      if (done) return;
      if (!started3D) { started3D = true; start3D(); }
      if (!looping) { looping = true; requestAnimationFrame(frame); }
    }
    // La page d'accueil s'affiche quand on sait que personne n'est connecté
    var mo = new MutationObserver(kick);
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    kick();
  }

  var gatePaint = null;
  var _applyI18nImm = applyI18n;
  applyI18n = function () { var out = _applyI18nImm.apply(this, arguments); try { if (gatePaint) gatePaint(); } catch (e) {} return out; };

  // À chaque ouverture de Jade : l'ouverture (sauf lien reçu par e-mail, ou ?immersif=0)
  if (q.get("immersif") === "0" || special) reveals();
  else openGate();

  // Quand on sort de Jade (déconnexion), le cadenas réapparaît
  // (pas après une suppression de compte, un nouveau mot de passe ou une déconnexion automatique : un message est alors affiché)
  var hadUser = false;
  var _showGate = show;
  show = function (user) {
    var out = _showGate.apply(this, arguments);
    if (user) hadUser = true;
    else if (hadUser) {
      hadUser = false;
      try { sessionStorage.removeItem("jade_gate"); } catch (e) {}
      setTimeout(function () {
        var m = $("msg");
        if (m && m.textContent.trim()) return;
        window.scrollTo(0, 0);
        openGate();
      }, 50);
    }
    return out;
  };
})();
