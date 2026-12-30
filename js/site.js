/* Slack Water: the film, the share button, the clock and the moving pictures. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var settings = window.SLACK_WATER || {};
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function all(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  /* The title card comes up when its lettering is there, or after a second. */
  function ready() {
    root.classList.add("ready");
  }
  setTimeout(ready, 1000);
  if (document.fonts && document.fonts.load) {
    document.fonts.load('40px "Tenor Sans"', "SLACK WATER").then(ready, ready);
  }

  /* ---------- the film ---------- */

  // Turns a normal Vimeo or YouTube link into the address of its player.
  function player(link) {
    var url = String(link || "").trim();
    if (!url) return null;
    var vimeo = /vimeo\.com/i.test(url) && (url.match(/\/videos?\/(\d{6,})(?:\/([0-9a-f]{6,}))?/i) || url.match(/vimeo\.com\/(?:[^?#]*?\/)??(\d{6,})(?:\/([0-9a-f]{6,}))?/i));
    if (vimeo) {
      var hash = vimeo[2] || (url.match(/[?&;]h=([0-9a-z]+)/i) || [])[1];
      return "https://player.vimeo.com/video/" + vimeo[1] + "?autoplay=1&dnt=1&title=0&byline=0&portrait=0&color=4da3ff" + (hash ? "&h=" + hash : "");
    }
    var youtube = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/i);
    if (youtube) return "https://www.youtube-nocookie.com/embed/" + youtube[1] + "?autoplay=1&rel=0&playsinline=1";
    return null;
  }

  var source = player(settings.video);
  var theatre = document.querySelector(".theatre");
  var screen = document.querySelector("[data-screen]");

  function lightsUp() {
    screen.textContent = "";
    root.style.overflow = "";
  }

  function watch() {
    var frame = document.createElement("iframe");
    frame.src = source;
    frame.title = "Slack Water, episode one, One Seat";
    frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    frame.allowFullscreen = true;
    screen.textContent = "";
    screen.appendChild(frame);
    root.style.overflow = "hidden";
    theatre.showModal();
  }

  if (source && theatre.showModal) {
    all("[data-watch]").forEach(function (button) {
      button.disabled = false;
      button.addEventListener("click", watch);
    });
    all("[data-watch-label]").forEach(function (label) {
      label.textContent = "Watch episode one";
    });
    theatre.addEventListener("close", lightsUp);
    document.querySelector("[data-close]").addEventListener("click", function () {
      theatre.close();
    });
  }

  /* ---------- words that come from settings.js ---------- */

  if (settings.length) {
    all("[data-length]").forEach(function (node) {
      node.textContent = settings.length;
    });
  }
  if (settings.creator) {
    var creator = document.querySelector("[data-creator]");
    var name = document.createElement("b");
    name.textContent = settings.creator;
    creator.append("Created by ", name);
    creator.hidden = false;
  }
  if (settings.contact) {
    var contact = document.querySelector("[data-contact]");
    var mail = document.createElement("a");
    mail.href = "mailto:" + settings.contact;
    mail.textContent = settings.contact;
    contact.append("Press and festivals: ", mail, ". ");
    contact.hidden = false;
  }

  /* ---------- share ---------- */

  all("[data-share]").forEach(function (button) {
    var label = button.textContent;
    var timer = 0;
    function say(words) {
      button.textContent = words;
      clearTimeout(timer);
      timer = setTimeout(function () {
        button.textContent = label;
      }, 3000);
    }
    button.addEventListener("click", function () {
      var url = location.origin + "/watch"; // the same page, see README
      if (navigator.share) {
        navigator.share({ title: "Slack Water", text: "Slack Water, a drama thriller series.", url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(
          function () { say("Link copied"); },
          function () { say("Copy the link from the address bar"); }
        );
      } else {
        say("Copy the link from the address bar");
      }
    });
  });

  /* ---------- 3:12 where the visitor is ---------- */

  var clock = document.querySelector("[data-clock]");
  var wall = null;
  var quiet = false;

  function count(n, word) {
    return n + " " + word + (n === 1 ? "" : "s");
  }

  function tellTime() {
    var now = new Date();
    var minutes = now.getHours() * 60 + now.getMinutes();
    var wait = (3 * 60 + 12 - minutes + 1440) % 1440;
    var open = minutes >= 192 && minutes < 196;
    if (open) {
      clock.textContent = "It is 3:" + now.getMinutes() + " where you are. Nobody is reading.";
    } else {
      var parts = [];
      if (wait >= 60) parts.push(count(Math.floor(wait / 60), "hour"));
      if (wait % 60) parts.push(count(wait % 60, "minute"));
      clock.textContent = "Where you are, the next four minutes begin in " + parts.join(" and ") + ".";
    }
    clock.hidden = false;
    if (open !== quiet) {
      quiet = open; // for four minutes the wall goes dark
      if (wall) wall.refresh();
    }
  }
  tellTime();
  setInterval(tellTime, 10000);

  /* ---------- the moving pictures run only while they are on screen ---------- */

  // "make" builds the picture the first time its place comes into view.
  function whileVisible(element, make) {
    var picture;
    function show(visible) {
      if (visible && picture === undefined) picture = make() || null;
      if (picture) visible ? picture.start() : picture.stop();
    }
    if (!window.IntersectionObserver) {
      show(true);
      return;
    }
    new IntersectionObserver(function (entries) {
      show(entries[entries.length - 1].isIntersecting);
    }, { rootMargin: "80px" }).observe(element);
  }

  if (!still && window.SlackWaterSea) {
    all("[data-sea]").forEach(function (box) {
      var dawn = box.getAttribute("data-sea") === "dawn";
      whileVisible(box, function () {
        var sea = window.SlackWaterSea.mount(box.querySelector("canvas"), {
          dawn: dawn,
          horizon: dawn ? 0.36 : 0.385
        });
        if (sea) {
          sea.draw();
          box.classList.add("live");
        }
        return sea;
      });
    });
  }

  var area = document.querySelector("[data-wall]");
  if (window.SlackWaterWall) {
    wall = window.SlackWaterWall.mount(area.querySelector("canvas"), {
      area: area,
      still: still,
      quiet: function () { return quiet; },
      fadeLeft: function () { return window.innerWidth > 860; }
    });
    whileVisible(area, function () { return wall; });
  }
})();
