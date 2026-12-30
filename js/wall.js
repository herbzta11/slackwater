/* The wall of lights. Every amber lamp is a paused wrist chip and stands still.
   One blue light is somebody moving: it goes from lamp to lamp, and it goes
   towards your pointer when you are over the wall. */
(function () {
  "use strict";

  // The same wall for every visitor.
  function random(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sprite(size, paint) {
    var c = document.createElement("canvas");
    c.width = c.height = Math.ceil(size);
    paint(c.getContext("2d"), c.width / 2);
    return c;
  }

  function lamp(r, core, body, rim, glow) {
    return sprite(r * 9, function (g, m) {
      if (glow) {
        var halo = g.createRadialGradient(m, m, r * 0.6, m, m, r * 4.4);
        halo.addColorStop(0, glow);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = halo;
        g.fillRect(0, 0, m * 2, m * 2);
      }
      var dome = g.createRadialGradient(m - r * 0.12, m - r * 0.2, r * 0.05, m, m, r);
      dome.addColorStop(0, core);
      dome.addColorStop(0.5, body);
      dome.addColorStop(1, rim);
      g.fillStyle = dome;
      g.beginPath();
      g.arc(m, m, r, 0, 7);
      g.fill();
    });
  }

  function mount(canvas, options) {
    var g = canvas.getContext("2d");
    if (!g) return null;
    var still = options.still;
    var lamps = [];
    var columns = 0;
    var rows = 0;
    var step = 0;
    var rise = 0;
    var width = 0;
    var height = 0;
    var ratio = 1;
    var art = null;
    var backdrop = null;
    var walker = null;
    var goal = null;
    var pointer = null;
    var trail = [];
    var frame = 0;
    var nextHop = 0;
    var roll = random(312);

    function at(c, r) {
      return lamps[r * columns + c];
    }

    function layout() {
      var box = canvas.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      var small = width < 560;
      step = small ? 25 : 33;
      rise = small ? 27 : 34;
      var r = (small ? 3.7 : 4.7) * ratio;
      columns = Math.ceil(width / step) + 1;
      rows = Math.ceil(height / rise) + 1;
      art = {
        bright: lamp(r, "#fff0c4", "#ffab3d", "#d96a0c", "rgba(255,138,30,.34)"),
        warm: lamp(r, "#ffd089", "#ef8a22", "#8d420a", "rgba(255,120,20,.16)"),
        low: lamp(r, "#a8672c", "#6f3d15", "#35200f", ""),
        off: lamp(r, "#33363c", "#1d2127", "#12161b", ""),
        blue: sprite(r * 34, function (c, m) {
          var halo = c.createRadialGradient(m, m, 0, m, m, m);
          halo.addColorStop(0, "rgba(120,190,255,.95)");
          halo.addColorStop(0.07, "rgba(61,145,255,.72)");
          halo.addColorStop(0.24, "rgba(30,96,255,.26)");
          halo.addColorStop(0.55, "rgba(20,70,220,.07)");
          halo.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = halo;
          c.fillRect(0, 0, m * 2, m * 2);
          var core = c.createRadialGradient(m, m, 0, m, m, r * 1.25);
          core.addColorStop(0, "#ffffff");
          core.addColorStop(0.45, "#dff0ff");
          core.addColorStop(0.8, "#6db4ff");
          core.addColorStop(1, "rgba(61,145,255,0)");
          c.fillStyle = core;
          c.beginPath();
          c.arc(m, m, r * 1.25, 0, 7);
          c.fill();
        })
      };

      var pick = random(2029);
      lamps = [];
      for (var row = 0; row < rows; row++) {
        for (var col = 0; col < columns; col++) {
          var n = pick();
          // the lamps thin out towards the words and leave them clear
          var edge = options.fadeLeft() ? Math.min(1, Math.max(0, (col * step - width * 0.42) / (width * 0.24))) : 1;
          var lit = n < 0.7 * edge * edge * (3 - 2 * edge);
          var kind = lit ? (pick() < 0.42 ? "bright" : pick() < 0.72 ? "warm" : "low") : "off";
          lamps.push({ x: (col + 0.35) * step, y: (row + 0.5) * rise, kind: kind, dim: options.fadeLeft() ? Math.min(1, edge * 3) : 1 });
        }
      }
      paintBackdrop();
      if (!walker || walker.c >= columns || walker.r >= rows) {
        walker = { c: Math.floor(columns * 0.62), r: Math.floor(rows * 0.5) };
      }
      trail = [];
      wander();
      paint(performance.now());
    }

    function put(c, image, x, y, alpha) {
      c.globalAlpha = alpha;
      c.drawImage(image, Math.round(x * ratio - image.width / 2), Math.round(y * ratio - image.height / 2));
      c.globalAlpha = 1;
    }

    function paintBackdrop() {
      backdrop = document.createElement("canvas");
      backdrop.width = canvas.width;
      backdrop.height = canvas.height;
      var c = backdrop.getContext("2d");
      lamps.forEach(function (l) {
        c.fillStyle = "rgba(150,165,180," + 0.085 * l.dim + ")";
        c.fillRect((l.x - step * 0.2) * ratio, (l.y + rise * 0.31) * ratio, step * 0.4 * ratio, 1.5 * ratio);
        put(c, art[l.kind], l.x, l.y, options.quiet() && l.kind !== "off" ? 0.13 : l.dim);
      });
    }

    function wander() {
      var from = options.fadeLeft() ? 0.5 : 0.08;
      goal = {
        c: Math.floor(columns * (from + (0.94 - from) * roll())),
        r: Math.floor(rows * (0.1 + 0.78 * roll()))
      };
    }

    function hop(now) {
      var target = pointer || goal;
      var dc = target.c - walker.c;
      var dr = target.r - walker.r;
      if (!dc && !dr) {
        if (!pointer) wander();
        nextHop = now + 900; // stops for a breath, then goes on
        return;
      }
      trail.push({ c: walker.c, r: walker.r, t: now });
      var sideways = Math.abs(dc) > Math.abs(dr) ? roll() < 0.82 : roll() < 0.22;
      if (!dr) sideways = true;
      if (!dc) sideways = false;
      if (sideways) walker.c += Math.sign(dc);
      else walker.r += Math.sign(dr);
      nextHop = now + (pointer ? 105 : 330 + roll() * 190);
    }

    function paint(now) {
      if (!backdrop) return;
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(backdrop, 0, 0);
      g.globalCompositeOperation = "lighter";
      trail = trail.filter(function (step) {
        var age = (now - step.t) / 1100;
        if (age >= 1) return false;
        var l = at(step.c, step.r);
        if (l) put(g, art.blue, l.x, l.y, 0.42 * (1 - age) * (1 - age));
        return true;
      });
      var here = at(walker.c, walker.r);
      if (here) put(g, art.blue, here.x, here.y, 1);
      g.globalCompositeOperation = "source-over";
    }

    function tick(now) {
      frame = requestAnimationFrame(tick);
      if (now >= nextHop) hop(now);
      paint(now);
    }

    function point(event) {
      var box = canvas.getBoundingClientRect();
      pointer = {
        c: Math.max(0, Math.min(columns - 1, Math.round((event.clientX - box.left) / step - 0.35))),
        r: Math.max(0, Math.min(rows - 1, Math.round((event.clientY - box.top) / rise - 0.5)))
      };
    }

    if (!still) {
      var area = options.area || canvas;
      area.addEventListener("pointermove", point);
      area.addEventListener("pointerdown", point);
      area.addEventListener("pointerleave", function () {
        pointer = null;
        wander();
      });
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(canvas);

    return {
      refresh: layout,
      start: function () {
        if (!still && !frame) frame = requestAnimationFrame(tick);
      },
      stop: function () {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
  }

  window.SlackWaterWall = { mount: mount };
})();
