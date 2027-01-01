/* Slack Water, the 60 clips as a feed of reels.
   Swipe up (or wheel, arrow keys) for the next clip, tap to pause, tap twice to
   like, hold to look at the bare picture. Three players take turns, so that the
   next clip is ready before the finger leaves the glass.
   Films: video/01.mp4 to 60.mp4 and video/trailer.mp4; video/loops has the
   first seconds of each, small and silent, for the first screen. Pictures: img/first
   (first picture of each clip), img/clips (for the list), img/people. */
(function () {
  "use strict";

  var FILMS = "/video/", LAST = 60; // place 0 in the feed is the trailer

  var EPISODES = [
    { from: 1, to: 9, name: "One Seat", about: "Nora, Eli and June have started again in a beach house with some of a roof. Then the country they left is switched off, with her mother, her brother and her sister in it." },
    { from: 10, to: 20, name: "High Water", about: "A silent boy steps out of the drone in the jacket of Nora’s dead father, and the system comes looking for a man who died." },
    { from: 21, to: 30, name: "Three-Twelve", about: "Nora walks through streets where nobody moves and finds her brother, and then her sister." },
    { from: 31, to: 40, name: "An Extra Plate", about: "Ten thousand people wake up and walk home through the snow, over a bridge that nobody can close any more." },
    { from: 41, to: 50, name: "Nobody Objected", about: "While everyone stood still, their houses were sold. At midnight on New Year’s Eve it is final." },
    { from: 51, to: 60, name: "Four Minutes", about: "This time nobody is switched off. An eight-year-old asks a whole country to stand still." }
  ];

  var LINES = [
    "All of it in 88 seconds.",
    "One seat, and two people she loves.",
    "There is no roof. There is a crab.",
    "Three plates for people who can’t come.",
    "Two hours of power a day. Six pills left.",
    "Nora knows that voice. She wrote it.",
    "The taxi thinks it is driving her father.",
    "Three minutes. One seat.",
    "Somebody is in that drone. But who?",
    "A boy nobody expected, in her father’s jacket.",
    "The stars are coming out of the water.",
    "That boat doesn’t float. It has to.",
    "Under the foil, like a burrito.",
    "Her sister finds the jar with June’s notes.",
    "Men left. Women right.",
    "A hall full of people, and nobody speaks.",
    "Wait until the water stands still. Then row.",
    "It can only be switched off from inside.",
    "Her father’s chip goes under her skin.",
    "She says she’ll be back. June sets a plate.",
    "She walks back into the country she left.",
    "Every lamp in the street turns to her.",
    "Danny opens the box. Nothing is broken.",
    "It isn’t a song. It’s a time.",
    "One at the desk, one inside.",
    "Every night Cass draws a line through one name.",
    "Two sisters on the old lock gate.",
    "“If it’s really bad, sing.”",
    "At three in the morning, ten thousand people sit up.",
    "Danny puts the proof where everybody can see it.",
    "Four minutes, and one of them has to stay.",
    "“It only opens from in here.”",
    "Ten thousand lights go out. Nobody dares to breathe.",
    "Every phone in the city rings at once.",
    "Does anybody have her pills?",
    "“Did you eat?”",
    "This time nobody remains where they are.",
    "Forty boats come out of the mist.",
    "Sam stops looking. Then somebody hums.",
    "June counts the plates. One too many.",
    "At twelve past three, the phone rings.",
    "Dinner at the glass: papaya and rice.",
    "Who needs four minutes a night?",
    "Seven days without a word count as a yes.",
    "The man who never shouts sits down to eat.",
    "Somebody used June’s fork.",
    "He is hiding among eighty million dots.",
    "They hate that voice. So she uses her own.",
    "“That’s one. That’s two.”",
    "Window after window says yes.",
    "They go home, or she freezes.",
    "New Year’s Eve. June breathes in.",
    "An eight-year-old asks a country to stand still.",
    "Somebody is still moving.",
    "The only footsteps in the whole city.",
    "On three. She always goes on two.",
    "That seat is taken.",
    "Thirty seconds, and nobody sits down.",
    "How do you switch it off for good?",
    "“Then eat.”",
    "“Today everybody was here.”"
  ];

  var PEOPLE = [
    ["nora", "Nora", "wrote the pause"],
    ["cass", "Cass", "her sister, on duty"],
    ["ruth", "Ruth", "their mother, six pills left"],
    ["danny", "Danny", "stayed with her"],
    ["june", "June", "writes down one good thing a day"],
    ["eli", "Eli", "owns a boat that doesn’t float"],
    ["sam", "Sam", "came in Grandma’s seat"],
    ["director", "The Director", "never shouts"]
  ];

  function $(name) { return document.querySelector("[data-" + name + "]"); }
  function all(name) { return Array.prototype.slice.call(document.querySelectorAll("[data-" + name + "]")); }
  function on(name, what) { all(name).forEach(function (b) { b.addEventListener("click", what); }); }
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function file(k) { return k ? (k < 10 ? "0" : "") + k : "trailer"; }
  function part(k) { var i = 0; while (k > EPISODES[i].to) i++; return i; }
  function nothing() {}
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { localStorage.setItem(key, value); } catch (e) { nothing(); } }
  function readList(key) { try { var l = JSON.parse(read(key)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

  var body = document.body, feed = $("feed"), list = $("list"), bar = $("bar"), middle = document.querySelector(".middle");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wide = window.matchMedia("(min-aspect-ratio: 4/5)");
  var finger = window.matchMedia("(pointer: coarse)");
  var thrifty = !!(navigator.connection && navigator.connection.saveData);

  var now = -1;          // the clip on the screen
  var aim = -1;          // the clip the feed is moving to
  var mode = "cover";    // cover, play, pause, hold, end
  var loud = true;       // does the visitor want sound
  var tapped = false;    // browsers allow sound only after a tap or key
  var pulling = false;   // the finger is on the bar
  var touching = false;  // the finger is on the film
  var likes = readList("likes"), seen = readList("seen");

  /* ------------------------------------------------------------ the feed */
  var reels = [];
  for (var n = 0; n <= LAST; n++) reels.push(reel(n));

  function reel(k) {
    var box = make("section", "reel"), img = make("img", "still"), words = make("div", "words");
    img.alt = "";
    img.decoding = "async";
    words.setAttribute("aria-hidden", "true"); // read out by [data-now] instead
    var who = make("div", "who"), face = make("img"), names = make("span");
    face.alt = "";
    face.width = face.height = 38;
    face.src = "/img/people/series.jpg";
    names.append(make("b", "", "Slack Water"), make("small", "", k ? "Episode " + (part(k) + 1) + ", " + EPISODES[part(k)].name : "Trailer"));
    who.append(face, names);
    words.append(who, make("p", "", LINES[k]));
    box.append(img, words);
    feed.appendChild(box);
    return box;
  }

  function tall() { return reels[0].getBoundingClientRect().height || window.innerHeight; }

  /* Safari can open the feed at its top, or move it when the page changes size:
     put it back to the clip that should be on the screen */
  function settle() {
    if (now < 0 || aim !== now || touching) return;
    if (Math.abs(feed.scrollTop - now * tall()) > 2) feed.scrollTop = now * tall();
  }
  function settleSoon() { [0, 60, 250, 600, 1200].forEach(function (t) { setTimeout(settle, t); }); }

  function pictures(k) { // first pictures, a little ahead
    for (var i = Math.max(0, k - 1); i <= Math.min(LAST, k + 2); i++) {
      var img = reels[i].firstChild;
      if (!img.getAttribute("src")) img.src = "/img/first/" + file(i) + ".jpg";
    }
  }

  /* --------------------------------------------------- the three players */
  var players = [player(), player(), player()];

  function player() {
    var v = document.createElement("video");
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.preload = "auto";
    v.tabIndex = -1;
    v.clip = -1;
    v.addEventListener("playing", function () { if (v.clip === now) { waiting(false); setTimeout(dropIntro, 400); } });
    v.addEventListener("waiting", function () { if (v.clip === now) waiting(true); });
    v.addEventListener("timeupdate", function () {
      if (v.currentTime > 0) v.classList.add("on");
      if (v.clip === now) passed(v);
    });
    v.addEventListener("ended", function () { if (v.clip === now && mode === "play") done(); });
    v.addEventListener("error", function () { if (v.clip === now && mode !== "cover") { waiting(false); $("trouble").hidden = false; } });
    v.addEventListener("pause", function () { if (v.clip === now && mode === "play" && !v.ended && !list.open && !pulling) setMode("pause"); });
    v.addEventListener("play", function () { if (v.clip === now && mode === "pause") setMode("play"); });
    feed.appendChild(v);
    return v;
  }

  /* the first screen: the first seconds of the clip, small and silent */
  var intro = null;
  function showIntro(k) {
    intro = make("video", "intro");
    intro.muted = intro.loop = intro.playsInline = true;
    intro.setAttribute("muted", "");
    intro.setAttribute("playsinline", "");
    intro.tabIndex = -1;
    intro.src = FILMS + "loops/" + file(k) + ".mp4";
    intro.addEventListener("playing", function () { if (intro) intro.classList.add("on"); });
    reels[k].insertBefore(intro, reels[k].lastChild);
    var p = intro.play();
    if (p && p.catch) p.catch(nothing);
  }
  function dropIntro() {
    if (!intro || mode === "cover") return;
    intro.pause();
    intro.remove();
    intro = null;
  }

  function holder(k) { for (var i = 0; i < 3; i++) if (players[i].clip === k) return players[i]; return null; }

  function fetchClip(k) { // gives the clip to the player that is needed least
    if (k < 0 || k > LAST) return null;
    var v = holder(k);
    if (v) return v;
    players.forEach(function (p) {
      if (p.clip === now || p.clip === aim) return;
      if (!v || p.clip < 0 || (v.clip >= 0 && Math.abs(p.clip - now) > Math.abs(v.clip - now))) v = p;
    });
    v.classList.remove("on");
    v.pause();
    v.clip = k;
    v.style.setProperty("--i", k);
    v.preload = mode === "cover" ? "metadata" : "auto"; // the whole film only for people who press play
    v.src = FILMS + file(k) + ".mp4";
    v.load();
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(function () { if (v.clip === k && mode !== "cover") v.classList.add("on"); });
    return v;
  }

  function free() { // phones give sound only to players that were started by a tap
    tapped = true;
    players.forEach(function (v) {
      if (v.free) return;
      v.free = true;
      if (v.clip === now) return;
      v.muted = true;
      var p = v.play();
      if (p && p.catch) p.catch(nothing);
      v.pause();
    });
  }

  function start() {
    var v = holder(now) || fetchClip(now), clip = now;
    setMode("play");
    $("trouble").hidden = true;
    v.preload = "auto";
    if (v.error) v.load();
    if (v.readyState > 1) v.classList.add("on");
    v.muted = !loud || !tapped;
    $("hear").hidden = !(loud && v.muted);
    var p = v.play();
    if (p && p.catch) p.catch(function (e) {
      if (clip !== now || mode !== "play" || e.name !== "NotAllowedError") return;
      if (v.muted) { setMode("pause"); return; }
      v.muted = true; // the browser refuses sound: play without, and say so
      $("hear").hidden = false;
      var q = v.play();
      if (q && q.catch) q.catch(function () { if (clip === now) setMode("pause"); });
    });
  }

  /* ----------------------------------------------------- going somewhere */
  function setMode(m) {
    mode = m;
    body.setAttribute("data-mode", m);
    $("play").querySelector(".hide").textContent = m === "pause" ? "Go on" : "Play";
    if (m === "pause") say("Please remain where you are.");
    if (m === "play") wake(); else body.classList.remove("calm");
  }
  function say(words) { $("say").textContent = words; }

  function arrive(k) { // the clip k is on the screen now
    if (k === now) return;
    var old = holder(now);
    now = aim = k;
    if (old) {
      old.pause();
      setTimeout(function () { if (old.clip !== now && old.readyState) old.currentTime = 0; }, 700);
    }
    pictures(k);
    fetchClip(k);
    waiting(false);
    fill(0);
    label();
    try { history.replaceState(null, "", k === 1 ? location.pathname : "#" + (k || "trailer")); } catch (e) { nothing(); }
    if (k) write("clip", k);
  }

  function go(k, at_once) {
    k = Math.max(0, Math.min(LAST, k));
    var jump = at_once || still.matches || Math.abs(k - now) > 1;
    aim = k;
    feed.scrollTo({ top: k * tall(), behavior: jump ? "auto" : "smooth" });
    if (jump) { land(k); return; }
    setTimeout(function () { // a page in the background does not scroll by itself
      if (aim === k && now !== k) { feed.scrollTop = k * tall(); land(k); }
    }, 1100);
  }

  function land(k) {
    if (k === now) return;
    arrive(k);
    $("hint").hidden = true;
    start();
  }

  function step(by) {
    if (mode === "cover" || mode === "end") { begin(now); return; }
    var k = aim + by;
    if (k > LAST || k < 0) return;
    go(k);
  }

  function begin(k) { // from the first screen, always after a tap or key
    free();
    loud = true;
    sound();
    middle.classList.add("go");
    setTimeout(function () { middle.classList.remove("go"); }, 340);
    if (k !== now) { go(k, true); return; }
    var v = holder(k) || fetchClip(k);
    if (v.readyState) v.currentTime = 0;
    start();
    settle();
    setTimeout(settle, 120);
    if (finger.matches && !read("swiped")) setTimeout(hint, 5000);
  }

  function done() {
    if (now < LAST) { go(now + 1); return; }
    setMode("end");
    $("story").textContent = "That was the whole story. Thank you for watching.";
    all("first").forEach(function (b) { b.hidden = true; });
    say("Watch it again");
  }

  function hint() {
    if (mode !== "play" || now !== aim || read("swiped")) return;
    $("hint").hidden = false;
    setTimeout(function () { $("hint").hidden = true; }, 3600);
  }

  var asked = false;
  feed.addEventListener("scroll", function () {
    if (asked) return;
    asked = true;
    requestAnimationFrame(function () {
      asked = false;
      if (mode === "cover") return;
      var at = feed.scrollTop / tall(), k = Math.round(at);
      if (k !== now && Math.abs(at - k) < 0.36 && k >= 0 && k <= LAST) {
        if (finger.matches) write("swiped", 1);
        land(k);
      }
    });
  }, { passive: true });
  feed.addEventListener("touchstart", function () { touching = true; }, { passive: true });
  ["touchend", "touchcancel"].forEach(function (n) {
    feed.addEventListener(n, function (e) { touching = e.touches.length > 0; }, { passive: true });
  });
  window.addEventListener("resize", settleSoon);
  window.addEventListener("load", settleSoon);
  window.addEventListener("pageshow", settleSoon);
  if (window.ResizeObserver) new ResizeObserver(settle).observe(reels[0]);

  /* -------------------------------------------------- words and pictures */
  function label() {
    var i = now ? part(now) : 0;
    $("part").textContent = now ? "Episode " + (i + 1) : "Slack Water";
    $("name").textContent = now ? EPISODES[i].name : "Trailer";
    $("line").textContent = LINES[now];
    $("nr").textContent = now ? "Clip " + now + " of " + LAST : "";
    $("count").textContent = now ? "Clip " + now + " of " + LAST : "Trailer";
    $("back").disabled = now === 0;
    $("on").disabled = now === LAST;
    $("like").setAttribute("aria-pressed", String(likes.indexOf(now) >= 0));
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new window.MediaMetadata({ title: LINES[now], artist: "Slack Water", album: now ? EPISODES[i].name : "Trailer", artwork: [{ src: "/img/first/" + file(now) + ".jpg", sizes: "540x960", type: "image/jpeg" }] });
    }
  }

  function fill(part) { $("fill").style.transform = "scaleX(" + part + ")"; }

  function passed(v) { // called a few times a second
    var d = v.duration;
    if (!d) return;
    $("bar").setAttribute("aria-valuenow", Math.round(v.currentTime / d * 100));
    $("bar").setAttribute("aria-valuetext", clock(v.currentTime) + " of " + clock(d));
    if (now < LAST && mode !== "cover" && !holder(now + 1) && aim === now && v.currentTime > (thrifty ? d - 20 : 1.2)) fetchClip(now + 1);
    if (now && mode === "play" && v.currentTime / d > 0.8 && seen.indexOf(now) < 0) { seen.push(now); write("seen", JSON.stringify(seen)); }
  }

  var slow = 0;
  function waiting(yes) {
    clearTimeout(slow);
    if (yes) slow = setTimeout(function () { body.classList.add("wait"); }, 400); else body.classList.remove("wait");
  }

  var rest = 0;
  function wake() { // the words go after a while, the picture stays
    body.classList.remove("calm");
    clearTimeout(rest);
    rest = setTimeout(function () { if (mode === "play") body.classList.add("calm"); }, 6000);
  }

  function toast(words) {
    var t = $("toast");
    t.textContent = words;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* the bar runs with the film, and on wide screens the film lights the room */
  var pen = $("light").getContext("2d"), lit = 0, lamp = -1;
  (function run(t) {
    requestAnimationFrame(run);
    var v = holder(now);
    if (v && v.duration && !pulling && mode !== "cover") fill(Math.min(1, v.currentTime / v.duration));
    if (mode === "cover") settle();
    if (!wide.matches || !pen || t - lit < 90 || !reels[now]) return;
    var shown = v && v.readyState > 1 && v.classList.contains("on") ? v : intro && intro.readyState > 1 ? intro : reels[now].firstChild;
    if (shown.tagName === "IMG" && !(shown.complete && shown.naturalWidth)) return;
    lit = t;
    pen.globalAlpha = lamp < 0 ? 1 : 0.14;
    lamp = now;
    try { pen.drawImage(shown, 0, 0, 12, 12); } catch (e) { nothing(); }
  })(0);

  /* ------------------------------------------------ fingers on the film */
  function toggle() {
    var v = holder(now);
    if (!v) return;
    if (mode === "play") { setMode("pause"); v.pause(); } else if (mode === "pause") resume();
  }
  function resume() {
    middle.classList.add("go");
    setTimeout(function () { middle.classList.remove("go"); }, 340);
    start();
  }

  function like(yes) {
    var at = likes.indexOf(now);
    if (yes && at < 0) likes.push(now);
    if (!yes && at >= 0) likes.splice(at, 1);
    write("likes", JSON.stringify(likes));
    $("like").setAttribute("aria-pressed", String(yes));
  }

  function love(x, y) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 32 32");
    s.setAttribute("class", "love");
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.setProperty("--r", (Math.random() * 36 - 18).toFixed(0) + "deg");
    s.innerHTML = $("like").querySelector("svg").innerHTML;
    body.appendChild(s);
    setTimeout(function () { s.remove(); }, 950);
  }

  var press = { x: 0, y: 0, timer: 0, held: false }, one = 0, loved = 0;
  feed.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  feed.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    press.x = e.clientX;
    press.y = e.clientY;
    press.held = false;
    clearTimeout(press.timer);
    press.timer = setTimeout(function () {
      if (mode !== "play" || now !== aim) return;
      press.held = true;
      setMode("hold");
      holder(now).pause();
    }, 420);
  });
  feed.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" && !e.buttons && mode === "play") wake();
    if (Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 12) clearTimeout(press.timer);
  });
  function release() {
    clearTimeout(press.timer);
    if (mode === "hold") start();
  }
  feed.addEventListener("pointerup", release);
  feed.addEventListener("pointercancel", release);

  feed.addEventListener("click", function (e) {
    if (press.held) { press.held = false; return; }
    if (mode === "cover") { begin(now); return; }
    if (mode === "end") { begin(1); return; }
    if (e.target.closest(".who")) { openList(true); return; }
    if (one || Date.now() - loved < 500) { // the second tap, and every quick one after it
      clearTimeout(one);
      one = 0;
      loved = Date.now();
      love(e.clientX, e.clientY);
      like(true);
      return;
    }
    one = setTimeout(function () { one = 0; toggle(); }, 260);
  });

  /* a swipe that begins on a button or on the first screen, where the feed
     does not feel it; on the first screen it starts the film */
  var from = null;
  document.addEventListener("touchstart", function (e) {
    var t = e.target;
    from = e.touches.length === 1 && !list.open && !bar.contains(t) && (mode === "cover" || !feed.contains(t)) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (!from) return;
    var up = from.y - e.changedTouches[0].clientY, aside = Math.abs(from.x - e.changedTouches[0].clientX);
    from = null;
    if (Math.abs(up) < 45 || Math.abs(up) < aside) return;
    if (mode === "cover") { if (up > 0) begin(now); } else step(up > 0 ? 1 : -1);
  }, { passive: true });

  /* mouse wheel and touchpad: one turn, one clip */
  var wheel = { last: 0, until: 0, size: 0 };
  window.addEventListener("wheel", function (e) {
    if (list.open || e.ctrlKey) return;
    e.preventDefault();
    var t = Date.now(), size = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1);
    var fresh = t - wheel.last > 160 || size > wheel.size * 1.6; // not the rest of the last push
    wheel.last = t;
    wheel.size = size;
    if (size < 4 || t < wheel.until || !fresh) return;
    wheel.until = t + 520;
    step(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  /* --------------------------------------------------------- the buttons */
  function sound() {
    $("sound").setAttribute("aria-pressed", String(loud));
    $("sound-word").textContent = loud ? "Sound" : "Muted";
  }
  $("play").addEventListener("click", function () {
    if (mode === "cover") begin(now); else if (mode === "end") begin(1); else resume();
  });
  on("back", function () { step(-1); });
  on("on", function () { step(1); });
  on("hear", function () { loud = true; free(); sound(); start(); });
  on("sound", function () {
    var v = holder(now);
    if ($("hear").hidden === false) loud = true; else loud = !loud;
    free();
    $("hear").hidden = true;
    sound();
    if (v) v.muted = !loud;
    if (v && v.paused && mode === "play") start();
  });
  on("like", function (e) {
    var yes = likes.indexOf(now) < 0, r = e.currentTarget.getBoundingClientRect();
    like(yes);
    if (yes) love(r.left + r.width / 2, r.top);
  });
  on("share", function () {
    var url = location.origin + "/clips#" + (now || "trailer");
    if (navigator.share && finger.matches) { navigator.share({ title: "Slack Water", text: LINES[now], url: url }).catch(nothing); return; }
    var shown = function () { toast(url); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Link copied"); }, shown); else shown();
  });
  on("retry", function () {
    var v = holder(now);
    $("trouble").hidden = true;
    if (v) { v.load(); start(); }
  });
  on("trailer", function () { if (list.open) { again = false; list.close(); } begin(0); });
  on("first", function () { if (list.open) { again = false; list.close(); } begin(1); });

  /* the bar: pull it to go somewhere else in the clip */
  function clock(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + s % 60; }
  var to = 0, sought = 0;
  function pull(e) {
    var v = holder(now), r = bar.getBoundingClientRect();
    if (!v || !v.duration) return;
    to = Math.max(0, Math.min(0.995, (e.clientX - r.left) / r.width));
    fill(to);
    $("time").textContent = clock(to * v.duration) + " / " + clock(v.duration);
    if (Date.now() - sought > 110) { sought = Date.now(); v.currentTime = to * v.duration; }
  }
  bar.addEventListener("pointerdown", function (e) {
    if (e.button || !holder(now)) return;
    pulling = true;
    bar.setPointerCapture(e.pointerId);
    body.classList.add("pull");
    $("time").hidden = false;
    holder(now).pause();
    pull(e);
  });
  bar.addEventListener("pointermove", function (e) { if (pulling) pull(e); });
  function letGo() {
    if (!pulling) return;
    var v = holder(now);
    body.classList.remove("pull");
    $("time").hidden = true;
    if (v && v.duration) v.currentTime = to * v.duration;
    pulling = false;
    start();
  }
  bar.addEventListener("pointerup", letGo);
  bar.addEventListener("pointercancel", letGo);

  document.addEventListener("keydown", function (e) {
    if (list.open || e.ctrlKey || e.metaKey || e.altKey) return;
    var v = holder(now), key = e.key, button = e.target.closest && e.target.closest("button, a");
    if (e.target === bar && (key === "ArrowLeft" || key === "ArrowRight") && v && v.duration) {
      e.preventDefault();
      v.currentTime = Math.max(0, Math.min(v.duration - 0.5, v.currentTime + (key === "ArrowRight" ? 5 : -5)));
      return;
    }
    if (key === "ArrowDown" || key === "ArrowRight" || key === "PageDown") { e.preventDefault(); step(1); }
    else if (key === "ArrowUp" || key === "ArrowLeft" || key === "PageUp") { e.preventDefault(); if (mode !== "cover") step(-1); }
    else if ((key === " " || key === "Enter") && !button) { e.preventDefault(); if (mode === "cover") begin(now); else if (mode === "end") begin(1); else toggle(); }
    else if (key === "m" || key === "M") $("sound").click();
    else if ((key === "l" || key === "L") && mode !== "cover") $("like").click();
  });

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
      navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
    } catch (e) { nothing(); }
  }

  /* ------------------------------------------------------ the episodes */
  var again = false;
  PEOPLE.forEach(function (p) {
    var li = make("li"), img = make("img");
    img.src = "/img/people/" + p[0] + ".jpg";
    img.alt = "";
    img.width = img.height = 68;
    img.loading = "lazy";
    li.append(img, make("b", "", p[1]), p[2]);
    $("people").appendChild(li);
  });
  EPISODES.forEach(function (e, i) {
    var box = make("section", "part"), grid = make("div", "grid"), tab = make("button", "", e.name);
    tab.type = "button";
    tab.setAttribute("aria-label", "Episode " + (i + 1) + ", " + e.name);
    tab.addEventListener("click", function () { box.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" }); });
    $("tabs").appendChild(tab);
    for (var k = e.from; k <= e.to; k++) grid.appendChild(tile(k));
    box.append(make("h3", "", "Episode " + (i + 1) + ", " + e.name), make("p", "", e.about), grid);
    $("episodes").appendChild(box);
  });

  function tile(k) {
    var b = make("button"), img = make("img"), nr = make("span");
    b.type = "button";
    b.setAttribute("data-clip", k);
    b.setAttribute("aria-label", "Clip " + k + ": " + LINES[k]);
    img.src = "/img/clips/" + file(k) + ".jpg";
    img.alt = "";
    img.width = 360;
    img.height = 640;
    img.loading = "lazy";
    nr.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 9.500c0-2.800 3-4.500 5.400-3.100l22 13.600c2.300 1.400 2.300 4.700 0 6.100l-22 13.600c-2.400 1.400-5.400-.3-5.400-3.100z"/></svg>';
    nr.append(String(k));
    b.append(img, nr);
    b.insertAdjacentHTML("beforeend", '<svg class="kept" viewBox="0 0 32 32" aria-hidden="true">' + $("like").querySelector("svg").innerHTML + "</svg>");
    return b;
  }

  function openList(top) { // opens at the clip that runs, or at the top with the people
    var v = holder(now), here = part(now || 1);
    again = mode === "play";
    all("clip").forEach(function (b) {
      var k = +b.getAttribute("data-clip");
      if (k === now && mode !== "cover") b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      b.classList.toggle("liked", likes.indexOf(k) >= 0);
      b.classList.toggle("seen", seen.indexOf(k) >= 0);
    });
    list.showModal();
    if (again && v) v.pause();
    list.scrollTop = 0;
    var run = top === true || mode === "cover" || mode === "end" ? null : list.querySelector("[aria-current][data-clip]");
    if (run) {
      var box = run.closest(".part");
      box.scrollIntoView();
      if (run.offsetTop + run.offsetHeight > list.scrollTop + list.clientHeight - 20) run.scrollIntoView({ block: "center" });
    }
    tabs(run ? here : 0);
  }
  function tabs(i) {
    var row = $("tabs");
    Array.prototype.forEach.call(row.children, function (t, j) {
      if (i === j) { if (!t.hasAttribute("aria-current")) { t.setAttribute("aria-current", "true"); row.scrollLeft = t.offsetLeft - 60; } } else t.removeAttribute("aria-current");
    });
  }
  on("open", openList);
  on("close", function () { list.close(); });
  list.addEventListener("close", function () { if (again && mode === "play") start(); again = false; });
  list.addEventListener("scroll", function () {
    var i = 0;
    Array.prototype.forEach.call($("episodes").children, function (box, j) { if (box.getBoundingClientRect().top - list.getBoundingClientRect().top < 130) i = j; });
    tabs(i);
  }, { passive: true });
  list.addEventListener("click", function (e) {
    if (e.target === list) { // beside the sheet
      var r = list.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) list.close();
      return;
    }
    var b = e.target.closest("[data-clip]");
    if (!b) return;
    again = false;
    list.close();
    feed.focus({ preventScroll: true }); // so that the space bar pauses the film again
    var k = +b.getAttribute("data-clip");
    if (k === now && mode !== "cover" && mode !== "end") { resume(); return; }
    begin(k);
  });

  /* ------------------------------------------------- where to begin: the
     address (#12, #trailer), else where the visitor stopped last time */
  function place() { var h = location.hash.slice(1); return h === "trailer" ? 0 : /^\d+$/.test(h) && +h >= 1 && +h <= LAST ? +h : -1; }
  var first = place();
  if (first < 0) { first = +read("clip") || 1; if (first < 1 || first > LAST) first = 1; }
  arrive(first);
  settleSoon();
  settle();
  say(first === 1 ? "Play with sound" : first ? "Play clip " + first + " with sound" : "Play the trailer with sound");
  $("cover").querySelector("[data-first]").hidden = first === 1;
  $("cover").querySelector("[data-trailer]").hidden = first === 0;
  window.addEventListener("hashchange", function () { var k = place(); if (k >= 0 && k !== now) { if (mode === "cover") begin(k); else go(k, true); } });

  if (!still.matches && !thrifty) showIntro(first); // the film already moves behind the title
})();
