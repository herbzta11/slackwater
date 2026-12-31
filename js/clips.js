/* Slack Water, the 60 clips, played like a story: bars on top, tap right for the
   next clip, tap left to go back, hold to pause. Files: video/01.mp4 to 60.mp4,
   video/trailer.mp4 and the stills in img/clips/. */
(function () {
  "use strict";

  var LAST = 60;
  var EPISODES = [
    [1, 9, "One Seat"],
    [10, 20, "High Water"],
    [21, 30, "Three-Twelve"],
    [31, 40, "An Extra Plate"],
    [41, 50, "Nobody Objected"],
    [51, 60, "Four Minutes"]
  ];

  function $(name) { return document.querySelector("[data-" + name + "]"); }
  function all(name) { return Array.prototype.slice.call(document.querySelectorAll("[data-" + name + "]")); }
  function two(k) { return (k < 10 ? "0" : "") + k; }

  var film = $("film"), stage = $("stage"), start = $("start"), list = $("list"), bars = $("bars"), trouble = $("trouble");
  var clip = 1;       // 1 to 60, 0 is the trailer
  var running = false; // false while the first picture with the big button is up
  var ahead = null;

  function episode(k) {
    for (var i = 0; i < EPISODES.length; i++) if (k <= EPISODES[i][1]) return i;
    return EPISODES.length - 1;
  }

  function remember(k) { try { localStorage.setItem("clip", k); } catch (e) {} }
  function remembered() { try { return +localStorage.getItem("clip") || 1; } catch (e) { return 1; } }

  /* the bars on top: one for each clip of the episode */
  function drawBars() {
    var e = EPISODES[episode(clip || 1)], from = clip ? e[0] : 0, to = clip ? e[1] : 0;
    bars.textContent = "";
    for (var k = from; k <= to; k++) {
      var bar = document.createElement("i"), fill = document.createElement("b");
      if (k < clip) fill.style.width = "100%";
      if (k === clip) fill.id = "fill";
      bar.appendChild(fill);
      bars.appendChild(bar);
    }
  }

  function label() {
    var now = $("now"), strong = document.createElement("b");
    now.textContent = "";
    if (clip) {
      var i = episode(clip);
      strong.textContent = EPISODES[i][2];
      now.append(strong, "Clip " + clip + " of " + LAST);
    } else {
      strong.textContent = "Trailer";
      now.append(strong, "88 seconds");
    }
    $("back").disabled = clip <= 1;
    $("on").disabled = clip === LAST;
    all("clip").forEach(function (b) {
      if (+b.getAttribute("data-clip") === clip) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }

  function load(k) {
    clip = Math.max(0, Math.min(LAST, k));
    ahead = null;
    trouble.hidden = true;
    film.src = clip ? "/video/" + two(clip) + ".mp4" : "/video/trailer.mp4";
    drawBars();
    label();
    if (clip) {
      remember(clip);
      history.replaceState(null, "", clip === 1 ? location.pathname : "#" + clip);
    } else {
      history.replaceState(null, "", "#trailer");
    }
  }

  function play(k) {
    running = true;
    start.hidden = true;
    stage.classList.remove("idle");
    if (k !== undefined) load(k);
    var p = film.play();
    if (p && p.catch) p.catch(function () { state(); });
  }

  function front(words) { // the picture with the big button
    running = false;
    film.pause();
    start.hidden = false;
    stage.classList.add("idle");
    $("play-label").textContent = words;
  }

  function step(by) {
    if (!running) return;
    if (by > 0 && clip === LAST) return;
    if (by < 0 && (film.currentTime > 4 || clip <= 1)) { film.currentTime = 0; film.play(); return; }
    play(clip + by);
  }

  function toggle() {
    if (!running) return;
    if (film.paused) film.play(); else film.pause();
  }

  function state() { $("pause").textContent = film.paused ? "Play" : "Pause"; }

  film.addEventListener("play", state);
  film.addEventListener("pause", state);
  film.addEventListener("waiting", function () { stage.classList.add("wait"); });
  film.addEventListener("playing", function () { stage.classList.remove("wait"); });
  film.addEventListener("error", function () { if (running) { stage.classList.remove("wait"); trouble.hidden = false; } });
  film.addEventListener("ended", function () {
    if (clip < LAST) { play(clip + 1); return; }
    front("Watch it again");
    load(1);
  });
  film.addEventListener("timeupdate", function () {
    var fill = document.getElementById("fill"), d = film.duration;
    if (fill && d) fill.style.width = Math.min(100, film.currentTime / d * 100) + "%";
    if (!ahead && clip < LAST && d && d - film.currentTime < 25) { // fetch the next clip early
      ahead = document.createElement("video");
      ahead.preload = "auto";
      ahead.muted = true;
      ahead.src = "/video/" + two(clip + 1) + ".mp4";
    }
  });

  /* tap, hold and swipe on the picture */
  all("tap").forEach(function (side) {
    var by = +side.getAttribute("data-tap"), timer = 0, held = false, x = 0, y = 0, down = false;
    side.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    side.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      down = true; held = false; x = e.clientX; y = e.clientY;
      if (side.setPointerCapture) side.setPointerCapture(e.pointerId);
      timer = setTimeout(function () { if (running && !film.paused) { held = true; film.pause(); } }, 260);
    });
    side.addEventListener("pointerup", function (e) {
      if (!down) return;
      down = false;
      clearTimeout(timer);
      if (held) { film.play(); return; }
      var dx = e.clientX - x, dy = e.clientY - y;
      if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx)) { step(dy < 0 ? 1 : -1); return; }
      if (Math.abs(dx) > 50) { step(dx < 0 ? 1 : -1); return; }
      if (film.paused && running) film.play(); else step(by);
    });
    side.addEventListener("pointercancel", function () { clearTimeout(timer); down = false; if (held) film.play(); });
  });

  $("back").addEventListener("click", function () { step(-1); });
  $("on").addEventListener("click", function () { if (running) step(1); else play(clip); });
  $("pause").addEventListener("click", toggle);
  $("sound").addEventListener("click", function () { film.muted = !film.muted; $("sound").textContent = film.muted ? "Sound" : "Mute"; });
  $("play").addEventListener("click", function () { play(); });
  $("trailer").addEventListener("click", function () { play(0); });

  /* the list of all clips */
  EPISODES.forEach(function (e, i) {
    var box = document.createElement("section"), head = document.createElement("h2"), small = document.createElement("small"), grid = document.createElement("div");
    small.textContent = "Episode " + (i + 1) + ", clips " + e[0] + " to " + e[1];
    head.append(e[2], small);
    grid.className = "grid";
    for (var k = e[0]; k <= e[1]; k++) {
      var b = document.createElement("button"), img = document.createElement("img");
      b.type = "button";
      b.setAttribute("data-clip", k);
      b.setAttribute("aria-label", "Play clip " + k);
      img.src = "/img/clips/" + two(k) + ".jpg";
      img.alt = "";
      img.width = 360;
      img.height = 640;
      img.loading = "lazy";
      b.append(img, String(k));
      grid.appendChild(b);
    }
    box.append(head, grid);
    $("episodes").appendChild(box);
  });
  var again = false;
  all("open").forEach(function (b) {
    b.addEventListener("click", function () {
      again = running && !film.paused;
      film.pause();
      list.showModal();
      var now = list.querySelector("[aria-current]");
      if (now) now.scrollIntoView({ block: "center" });
    });
  });
  $("close").addEventListener("click", function () { list.close(); });
  list.addEventListener("close", function () { if (again) film.play(); again = false; });
  $("episodes").addEventListener("click", function (e) {
    var b = e.target.closest("[data-clip]");
    if (!b) return;
    again = false;
    list.close();
    play(+b.getAttribute("data-clip"));
  });

  document.addEventListener("keydown", function (e) {
    if (list.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); step(-1); }
    if (e.key === " " && !(e.target.closest && e.target.closest("button, a"))) { e.preventDefault(); toggle(); }
  });

  /* where to begin: the address (#12, #trailer), else where the visitor stopped */
  var asked = location.hash.slice(1), first = asked === "trailer" ? 0 : +asked || remembered();
  if (!(first >= 0 && first <= LAST)) first = 1;
  front(first === 0 ? "Play the trailer" : first > 1 ? "Play from clip " + first : "Play all 60 clips");
  load(first);
  if (first > 1) film.poster = "/img/clips/" + two(first) + ".jpg";
})();
