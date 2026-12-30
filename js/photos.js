// Photos du profil (compression, emplacements) et chargement du profil

// Réduit la photo (max 1600 px, JPEG) : évite les photos trop lourdes des téléphones
function compressImage(file, maxSide) {
  maxSide = maxSide || 1600;
  return new Promise(function (resolve) {
    try {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b || (b.size >= file.size && /^image\/(jpeg|png|webp)$/.test(file.type))) return resolve(file);
          resolve(new File([b], "photo.jpg", { type: "image/jpeg" }));
        }, "image/jpeg", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch (e) { resolve(file); }
  });
}

var slots = [];   // 5 emplacements : { path, file, url }
var removedPaths = [];
// Chaque nouvelle photo a un nom unique : on peut ensuite changer l'ordre sans écraser une autre photo
function slotPath(i) { return currentUser.id + "/ph-" + Date.now().toString(36) + "-" + i; }
function initSlots(p) {
  slots = []; removedPaths = [];
  for (var i = 0; i < 5; i++) slots.push({ path: null, file: null, url: null });
  var urls = p ? photoUrls(p) : [];
  // Les photos gardent l'ordre choisi par le membre (la première est la photo principale)
  photoPaths(p).forEach(function (path, k) { if (k < 5) slots[k] = { path: path, file: null, url: urls[k] }; });
  renderSlots();
}
function moveSlot(from, to) {
  var tmp = slots[from]; slots[from] = slots[to]; slots[to] = tmp;
  // Pas de trou au début : les photos se suivent, la première reste la principale
  var full = slots.filter(function (s) { return s.url; });
  while (full.length < 5) full.push({ path: null, file: null, url: null });
  slots = full;
  renderSlots();
  var b = $("slots").children[Math.min(to, full.filter(function (s) { return s.url; }).length - 1)];
  if (b) { var f = b.querySelector(".slot-move button"); if (f) f.focus(); }
}
function renderSlots() {
  var box = $("slots"); box.textContent = "";
  slots.forEach(function (s, i) {
    var d = document.createElement("div"); d.className = "slot";
    if (s.url) {
      var im = document.createElement("img"); im.src = s.url; im.alt = ""; d.appendChild(im);
      var x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "✕"; x.setAttribute("aria-label", t("photo_remove"));
      x.onclick = function () { if (s.path) removedPaths.push(s.path); slots[i] = { path: null, file: null, url: null }; renderSlots(); };
      d.appendChild(x);
      if (i === 0) { var main = document.createElement("span"); main.className = "slot-main"; main.textContent = "★"; main.title = t("photo_main"); main.setAttribute("aria-label", t("photo_main")); d.appendChild(main); }
      // Flèches pour changer l'ordre : la photo avance ou recule d'une place
      var nav = document.createElement("div"); nav.className = "slot-move";
      [[-1, "‹", "photo_left"], [1, "›", "photo_right"]].forEach(function (a) {
        var j = i + a[0]; if (j < 0 || j > 4 || !slots[j].url) return;
        var b = document.createElement("button"); b.type = "button"; b.textContent = a[1]; b.className = a[0] < 0 ? "mv-l" : "mv-r";
        b.setAttribute("aria-label", t(a[2])); b.title = t(a[2]);
        b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); moveSlot(i, j); };
        nav.appendChild(b);
      });
      if (nav.children.length) d.appendChild(nav);
      d.draggable = true; d.dataset.i = i;
      d.ondragstart = function (e) { e.dataTransfer.setData("text/plain", String(i)); d.classList.add("dragging"); };
      d.ondragend = function () { d.classList.remove("dragging"); };
    } else {
      d.appendChild(document.createTextNode("+"));
      d.setAttribute("aria-label", t("photo_add"));
    }
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/jpeg,image/png,image/webp";
    inp.onchange = async function () {
      var f = inp.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) return say($("pmsg"), t("e_photo_type"), "err");
      say($("pmsg"), t("compressing"), "");
      f = await compressImage(f);
      if (typeof autoTrimFile === "function") f = await autoTrimFile(f);   // enlève les bandes noires/blanches inutiles
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return say($("pmsg"), t("e_photo_type"), "err");
      if (f.size > 5 * 1024 * 1024) return say($("pmsg"), t("e_photo_size"), "err");
      say($("pmsg"), "", "");
      slots[i] = { path: s.path || null, file: f, url: URL.createObjectURL(f) };
      say($("err-photo"), "", "err field-err");
      renderSlots();
    };
    d.appendChild(inp);
    // Glisser-déposer (ordinateur) : déposer une photo sur une autre échange leurs places
    d.ondragover = function (e) { e.preventDefault(); d.classList.add("drop"); };
    d.ondragleave = function () { d.classList.remove("drop"); };
    d.ondrop = function (e) { e.preventDefault(); d.classList.remove("drop"); var from = parseInt(e.dataTransfer.getData("text/plain"), 10); if (!isNaN(from) && from !== i) moveSlot(from, i); };
    box.appendChild(d);
  });
}

function fillForm(p) {
  $("first_name").value = (p && p.first_name) || "";
  $("country").value = (p && p.country) || "";
  $("gender").value = (p && p.gender) || "";
  $("looking_for").value = (p && p.looking_for) || "";
  $("bio").value = (p && p.bio) || "";
  $("city").value = (p && p.city) || "";
  $("intention").value = (p && p.intention) || "";
  buildInterests();
  buildOrigins();
  var orr = (p && p.origins) || [];
  Array.prototype.forEach.call($("origins").querySelectorAll("input"), function (c) { c.checked = orr.indexOf(c.value) !== -1; });
  var it = (p && p.interests) || [];
  Array.prototype.forEach.call($("interests").querySelectorAll("input"), function (c) { c.checked = it.indexOf(c.value) !== -1; });
  buildSpoken();
  var sp = (p && p.spoken) || [];
  Array.prototype.forEach.call($("spoken").querySelectorAll("input"), function (c) { c.checked = sp.indexOf(c.value) !== -1; });
  if (typeof paintBio === "function") paintBio(); else $("bio-count").textContent = $("bio").value.length;
  initSlots(p);
  $("pcancel").hidden = !p;
  say($("pmsg"), "", "");
}

async function loadProfile(user) {
  currentUser = user;
  var r = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (r.error) { showSection("auth"); return say($("msg"), t("e_profile_load") + r.error.message, "err"); }
  if (r.data && r.data.suspended) {
    try { await db.auth.signOut({ scope: "local" }); } catch (x) {}
    currentUser = null; currentProfile = null; showSection("auth");
    return say($("msg"), "Compte suspendu / Account suspended.", "err");
  }
  currentProfile = r.data;
  if (r.data) { touchSeen(); startRealtime(); renderView(user, r.data); }
  else { fillForm(null); showSection("profile"); }
}
