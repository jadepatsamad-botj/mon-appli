// Cadrage intelligent des photos : enlève les bandes inutiles (noires ou blanches) autour d'une photo,
// par exemple une capture d'écran de téléphone avec l'heure et la batterie en haut.
// 1) À l'envoi d'une photo de profil, la photo est recadrée avant d'être enregistrée.
// 2) Pour les photos déjà en ligne, le recadrage se fait à l'affichage (la photo enregistrée ne change pas).

function trimKind(r, g, b) {
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx <= 45) return 1;                        // presque noir
  if (mn >= 236 && mx - mn <= 14) return 2;      // presque blanc
  return 0;
}

// Renvoie la zone utile de la photo { x, y, w, h } (en pixels de l'image d'origine), ou null s'il n'y a rien à couper
function trimBox(src) {
  var W = src.naturalWidth || src.width, H = src.naturalHeight || src.height;
  if (!W || !H) return null;
  var k = Math.min(1, 240 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  var c = document.createElement("canvas"); c.width = w; c.height = h;
  var ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(src, 0, 0, w, h);
  var d = ctx.getImageData(0, 0, w, h).data;   // impossible si l'image n'autorise pas la lecture : on laisse tel quel
  function kindAt(x, y) { var i = (y * w + x) * 4; return trimKind(d[i], d[i + 1], d[i + 2]); }

  // Combien de lignes (ou colonnes) de bande sur un côté
  function scan(side) {
    var horiz = side === "top" || side === "bottom", n = horiz ? w : h, len = horiz ? h : w;
    function at(j, i) {
      if (side === "top") return kindAt(i, j);
      if (side === "bottom") return kindAt(i, h - 1 - j);
      if (side === "left") return kindAt(j, i);
      return kindAt(w - 1 - j, i);
    }
    function frac(j, kind) { var ok = 0; for (var i = 0; i < n; i++) if (at(j, i) === kind) ok++; return ok / n; }
    var dark = frac(0, 1), light = frac(0, 2);
    var bg = dark >= 0.9 ? 1 : light >= 0.9 ? 2 : 0;
    if (!bg) return 0;
    var need = bg === 1 ? 0.9 : 0.95;
    // On tolère de petites interruptions (l'heure, les icônes, la barre du bas d'un téléphone)
    var maxGap = Math.max(2, Math.round(len * 0.06)), lastBg = -1, gap = 0;
    for (var j = 0; j < len * 0.45; j++) {
      if (frac(j, bg) >= need) { lastBg = j; gap = 0; }
      else if (++gap > maxGap) break;
    }
    var cut = lastBg + 1;
    if (cut < len * 0.03) return 0;               // moins de 3 % : on ne touche pas
    // La bande doit s'arrêter net sur la photo (sinon c'est peut-être un ciel de nuit ou un mur blanc)
    var after = 0, cnt = 0;
    for (var a = cut; a < Math.min(len, cut + 3); a++) { after += frac(a, bg); cnt++; }
    return cnt && after / cnt < 0.6 ? cut : 0;
  }

  var t = scan("top"), b = scan("bottom"), l = scan("left"), r = scan("right");
  if (!t && !b && !l && !r) return null;
  var nw = w - l - r, nh = h - t - b;
  if (nw < w * 0.4 || nh < h * 0.4) return null;  // on garde toujours l'essentiel de la photo
  return { x: Math.round(l / k), y: Math.round(t / k), w: Math.round(nw / k), h: Math.round(nh / k) };
}

function cropToCanvas(img, box) {
  var c = document.createElement("canvas"); c.width = box.w; c.height = box.h;
  c.getContext("2d").drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return c;
}

// 1) À l'envoi : renvoie un fichier recadré (ou le même fichier s'il n'y a rien à couper)
function autoTrimFile(file) {
  return new Promise(function (resolve) {
    try {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var box = null; try { box = trimBox(img); } catch (e) {}
        if (!box) { URL.revokeObjectURL(url); return resolve(file); }
        var c = cropToCanvas(img, box); URL.revokeObjectURL(url);
        c.toBlob(function (b) { resolve(b ? new File([b], "photo.jpg", { type: "image/jpeg" }) : file); }, "image/jpeg", 0.88);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch (e) { resolve(file); }
  });
}

// 2) À l'affichage : les photos de profil déjà enregistrées
var TRIM_CACHE = {};
function trimmedUrl(url) {
  if (TRIM_CACHE[url]) return TRIM_CACHE[url];
  TRIM_CACHE[url] = new Promise(function (resolve) {
    var im = new Image(); im.crossOrigin = "anonymous";
    im.onload = function () {
      try {
        var box = trimBox(im); if (!box) return resolve(null);
        cropToCanvas(im, box).toBlob(function (b) { resolve(b ? URL.createObjectURL(b) : null); }, "image/jpeg", 0.9);
      } catch (e) { resolve(null); }
    };
    im.onerror = function () { resolve(null); };
    im.src = url;
  });
  return TRIM_CACHE[url];
}
document.addEventListener("load", function (e) {
  var img = e.target;
  if (!img || img.tagName !== "IMG") return;
  var src = img.getAttribute("src") || "";
  if (src.indexOf("/storage/v1/object/public/photos/") === -1) return;
  trimmedUrl(src).then(function (u) { if (u && img.getAttribute("src") === src) img.src = u; });
}, true);
