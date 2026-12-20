(function () {
  "use strict";

  var grid = document.getElementById("grid");
  var loader = document.getElementById("loader");
  var viewer = document.getElementById("viewer");
  var vImg = document.getElementById("vImg");
  var vMark = document.getElementById("vMark");
  var vLoad = document.getElementById("vLoad");
  var vClose = document.getElementById("vClose");
  var vPrev = document.getElementById("vPrev");
  var vNext = document.getElementById("vNext");
  var vFs = document.getElementById("vFs");

  var photos = [];
  var colCount = 0;
  var cur = -1;
  var lastFocus = null;

  var canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  var ctx = canvas.getContext("2d", { willReadFrequently: true });

  /* ---------- masonry ---------- */

  function pickCols() {
    var w = window.innerWidth;
    return w >= 1500 ? 5 : w >= 1100 ? 4 : w >= 700 ? 3 : 2;
  }

  function tile(p, i, eager) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tile";
    b.style.aspectRatio = p.w + " / " + p.h; // reserves the space, so nothing jumps while images load
    var im = new Image();
    im.alt = p.alt || "Photo " + (i + 1);
    im.width = p.w;
    im.height = p.h;
    im.decoding = "async";
    if (!eager) im.loading = "lazy";
    im.addEventListener("load", function () { im.classList.add("in"); });
    im.src = p.thumb;
    if (im.complete && im.naturalWidth) im.classList.add("in");
    b.appendChild(im);
    b.addEventListener("click", function () { open(i, b); });
    return b;
  }

  function layout() {
    var n = pickCols();
    if (n === colCount && grid.children.length) return;
    colCount = n;
    grid.textContent = "";
    var cols = [], heights = [];
    for (var i = 0; i < n; i++) {
      var c = document.createElement("div");
      c.className = "col";
      grid.appendChild(c);
      cols.push(c);
      heights.push(0);
    }
    photos.forEach(function (p, i) {
      var k = heights.indexOf(Math.min.apply(null, heights)); // shortest column wins
      heights[k] += p.h / p.w;
      cols[k].appendChild(tile(p, i, i < n * 2));
    });
  }

  /* ---------- viewer ---------- */

  function preload(i) {
    var p = photos[(i + photos.length) % photos.length];
    if (p) new Image().src = p.full;
  }

  // Samples the corner of the photo the mark sits on, then picks a light or dark
  // version of that corner's own colour so the mark follows the image.
  function tint() {
    var W = vImg.naturalWidth, H = vImg.naturalHeight;
    var r = vImg.getBoundingClientRect(), m = vMark.getBoundingClientRect();
    var pad = 14, sx = W / r.width, sy = H / r.height;
    var x = Math.max(0, (m.left - r.left - pad) * sx);
    var y = Math.max(0, (m.top - r.top - pad) * sy);
    var w = Math.min(W - x, (m.width + pad * 2) * sx);
    var h = Math.min(H - y, (m.height + pad * 2) * sy);
    var light = true, color = "#e8edf7";
    try {
      if (w < 1 || h < 1) throw new Error("no area");
      ctx.drawImage(vImg, x, y, w, h, 0, 0, 16, 16);
      var d = ctx.getImageData(0, 0, 16, 16).data;
      var R = 0, G = 0, B = 0, n = d.length / 4;
      for (var i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; }
      R /= n; G /= n; B /= n;
      var lum = (0.299 * R + 0.587 * G + 0.114 * B) / 255;
      light = lum < 0.55;
      var target = light ? 255 : 0, k = light ? 0.7 : 0.7;
      color = "rgb(" + [R, G, B].map(function (v) {
        return Math.round(v * (1 - k) + target * k);
      }).join(",") + ")";
    } catch (e) { /* canvas blocked or no area: fall back to the plain light mark */ }
    vMark.style.color = color;
    vMark.style.filter = "drop-shadow(0 0 3px " + (light ? "rgba(0,0,0,.4)" : "rgba(255,255,255,.4)") + ")";
    vMark.style.visibility = "visible";
  }

  function show(i) {
    cur = (i + photos.length) % photos.length;
    var p = photos[cur];
    vMark.style.visibility = "hidden";
    vImg.classList.remove("in");
    vLoad.style.display = "";
    vImg.onload = function () {
      vLoad.style.display = "none";
      vImg.classList.add("in");
      tint();
      preload(cur + 1);
      preload(cur - 1);
    };
    vImg.alt = p.alt || "Photo " + (cur + 1);
    vImg.src = p.full;
  }

  function open(i, from) {
    lastFocus = from || document.activeElement;
    viewer.hidden = false;
    document.body.style.overflow = "hidden";
    show(i);
    vClose.focus();
  }

  function close() {
    if (document.fullscreenElement) document.exitFullscreen();
    viewer.hidden = true;
    document.body.style.overflow = "";
    vImg.onload = null;
    vImg.removeAttribute("src");
    if (lastFocus) lastFocus.focus();
  }

  function trap(e) {
    var list = [vFs, vClose, vPrev, vNext].filter(function (b) { return !b.hidden; });
    var i = list.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { list[list.length - 1].focus(); e.preventDefault(); }
    else if (!e.shiftKey && i === list.length - 1) { list[0].focus(); e.preventDefault(); }
  }

  vClose.addEventListener("click", close);
  vPrev.addEventListener("click", function () { show(cur - 1); });
  vNext.addEventListener("click", function () { show(cur + 1); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) close(); });

  vFs.hidden = !document.fullscreenEnabled;
  vFs.addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else viewer.requestFullscreen();
  });
  document.addEventListener("fullscreenchange", function () {
    if (!viewer.hidden && vImg.complete && vImg.naturalWidth) tint();
  });

  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(cur - 1);
    else if (e.key === "ArrowRight") show(cur + 1);
    else if (e.key === "Tab") trap(e);
  });

  var sx0 = 0, sy0 = 0;
  viewer.addEventListener("touchstart", function (e) {
    sx0 = e.touches[0].clientX; sy0 = e.touches[0].clientY;
  }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx0, dy = e.changedTouches[0].clientY - sy0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (photos.length) layout();
      if (!viewer.hidden && vImg.complete && vImg.naturalWidth) tint();
    }, 150);
  });

  /* ---------- start ---------- */

  function firstImagesReady() {
    var imgs = [].slice.call(grid.querySelectorAll("img:not([loading])"));
    var all = Promise.all(imgs.map(function (im) {
      return im.decode ? im.decode().catch(function () {}) : Promise.resolve();
    }));
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 4000); })]);
  }

  fetch("photos.json")
    .then(function (r) { if (!r.ok) throw new Error("photos.json " + r.status); return r.json(); })
    .then(function (data) { photos = data; layout(); return firstImagesReady(); })
    .catch(function () {
      var p = document.createElement("p");
      p.className = "msg";
      p.textContent = "The photos could not be loaded. If you opened index.html directly, run it with Live Server instead.";
      grid.appendChild(p);
    })
    .then(function () { loader.hidden = true; });
})();
