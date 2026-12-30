/* The sea from the title card, drawn live.
   Night: moonlight on black water. Dawn: the same water at first light.
   Without WebGL, or when the visitor prefers less motion, the still picture
   underneath stays visible instead. */
(function () {
  "use strict";

  var VERTEX =
    "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

  var FRAGMENT = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 uRes; uniform float uTime; uniform float uHorizon; uniform float uDawn; uniform float uCalm;",

    "float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }",

    // value noise with its slope
    "vec3 noised(vec2 x){",
    "  vec2 i = floor(x), w = fract(x);",
    "  vec2 u = w*w*w*(w*(w*6.-15.)+10.), d = 30.*w*w*(w*(w-2.)+1.);",
    "  float a = hash(i), b = hash(i+vec2(1.,0.)), c = hash(i+vec2(0.,1.)), e = hash(i+vec2(1.,1.));",
    "  float k1 = b-a, k2 = c-a, k4 = a-b-c+e;",
    "  return vec3(a+k1*u.x+k2*u.y+k4*u.x*u.y, d*vec2(k1+k4*u.y, k2+k4*u.x));",
    "}",

    "vec3 sky(vec3 r){",
    "  float h = max(r.y, 0.);",
    "  vec3 night = mix(vec3(.062,.112,.150), vec3(.012,.040,.066), smoothstep(0., .42, h));",
    "  night += vec3(.060,.082,.098) * exp(-(r.x*r.x*5. + h*h*16.));",
    "  vec3 dawn = vec3(.022,.080,.106) + vec3(.235,.335,.315) * exp(-h * 6.2) + vec3(.47,.25,.085) * exp(-h * 24.);",
    "  dawn += vec3(.20,.12,.045) * exp(-(r.x*r.x*6. + h*h*700.));",
    "  return mix(night, dawn, uDawn);",
    "}",

    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1. - uv.y;",
    "  float aspect = uRes.x / uRes.y;",
    "  float fov = .74;",
    "  float x = (uv.x - .5) * aspect * fov;",
    "  float y = (uHorizon - uv.y) * fov;",
    "  vec3 dir = normalize(vec3(x, y, 1.));",
    "  vec3 col;",

    "  if (y > 0.) {",
    "    col = sky(dir);",
    "  } else {",
    "    float pitch = max(-dir.y, .0012);",
    "    float dist = min(1.5 / pitch, 900.);",
    "    vec2 pos = vec2(dir.x, dir.z) * dist;",
    "    float px = fov / uRes.y;",
    "    float fx = dist * px, fz = dist * dist * px / 1.5;",
    "    float foot = max(fx, fz), fine = sqrt(fx * fz);",

    "    vec2 slope = vec2(0.), sparkle = vec2(0.); float rough = 0., rest = 0.; float f = .42; float t = uTime;",
    "    for (int i = 0; i < 9; i++) {",
    "      float k = float(i);",
    "      float an = sin(k * 2.4) * .55; float ca = cos(an), sa = sin(an);",
    "      mat2 m = mat2(ca, -sa, sa, ca);",
    "      vec2 q = m * pos; q.y += t * (.55 / sqrt(f) + .08); q.x += t * .05 * sin(k * 1.7);",
    "      vec3 n = noised(q * vec2(.46, 1.) * f + k * 17.3);",
    "      float amp = mix(.060, .105, k / 8.) * uCalm;",
    "      float seen = 1. - smoothstep(.22, .95, foot * f);",
    "      float spark = 1. - smoothstep(.30, 1.10, fine * f);",
    "      vec2 g = (n.yz * vec2(.46, 1.)) * m * amp;",
    "      slope += g * seen; rough += (1. - seen * seen) * amp * amp * .17;",
    "      sparkle += g * spark; rest += (1. - spark * spark) * amp * amp * .17;",
    "      f *= 1.88;",
    "    }",

    "    vec3 v = -dir;",
    "    vec3 nrm = normalize(vec3(-slope.x, 1., -slope.y));",
    "    float c = clamp(dot(nrm, v), 0., 1.);",
    "    float fres = .02 + .98 * pow(1. - c, 5.);",
    "    vec3 refl = reflect(dir, nrm); refl.y = abs(refl.y) + sqrt(rough) * .5;",
    "    vec3 deep = mix(vec3(.004,.014,.022), vec3(.012,.070,.074), uDawn);",
    "    col = deep + sky(normalize(refl)) * fres * mix(.62, .84, uDawn);",

    // the light on the water: where the slope sends the moon to the viewer
    "    vec3 l = normalize(mix(vec3(-.012, .335, 1.), vec3(0., .10, 1.), uDawn));",
    "    vec3 h = normalize(v + l);",
    "    vec2 need = -h.xz / h.y;",
    "    vec2 dd = sparkle - need; dd.x *= mix(1.95, 1.25, uDawn);",
    "    float s2 = .00034 + rest;",
    "    float glint = exp(-dot(dd, dd) / (2. * s2)) / (6.2832 * s2);",
    "    float below = uv.y - uHorizon;",
    "    float gap = 1. - (1. - uDawn) * .93 * smoothstep(.006, .05, below) * (1. - smoothstep(.20, .42, below));",
    "    vec3 lamp = mix(vec3(.80,.92,1.), vec3(1.,.70,.36), uDawn);",
    "    col += lamp * glint * (.012 + fres) * mix(.115, .016, uDawn) * gap;",

    // the thin silver line where the moonlight meets the horizon
    "    float line = exp(-x * x * 95.) * exp(-below * below * 9000.) * (1. - uDawn);",
    "    col += vec3(.70,.84,.94) * line * (.42 + .30 * noised(vec2(uv.x * 210., below * 900. + t * .5)).x);",
    "    col = mix(sky(vec3(dir.x, 0., dir.z)), col, smoothstep(0., mix(.0035, .009, uDawn), below));",
    "  }",

    "  vec2 e = uv - .5; col *= 1. - dot(e, e) * mix(.95, .55, uDawn);",
    "  col = col / (1. + max(max(col.r, max(col.g, col.b)) - .72, 0.));",
    "  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .016;",
    "  gl_FragColor = vec4(col, 1.);",
    "}"
  ].join("\n");

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  /* options: dawn (0 or 1), horizon (share of the height), animate, scale */
  function mount(canvas, options) {
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    var vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var where = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, 2, gl.FLOAT, false, 0, 0);

    var at = {};
    ["uRes", "uTime", "uHorizon", "uDawn", "uCalm"].forEach(function (name) {
      at[name] = gl.getUniformLocation(program, name);
    });

    var frame = 0;
    var last = 0;
    var clock = options.start || 40;

    function size() {
      var box = canvas.getBoundingClientRect();
      var ratio = options.scale || Math.min(window.devicePixelRatio || 1, 1.5);
      var w = box.width * ratio;
      var h = box.height * ratio;
      var most = 1.7e6; // keep the picture smooth on large screens
      if (!options.scale && w * h > most) {
        var less = Math.sqrt(most / (w * h));
        w *= less;
        h *= less;
      }
      w = Math.max(2, Math.round(w));
      h = Math.max(2, Math.round(h));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function draw() {
      size();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.uRes, canvas.width, canvas.height);
      gl.uniform1f(at.uTime, clock);
      gl.uniform1f(at.uHorizon, typeof options.horizon === "function" ? options.horizon() : options.horizon);
      gl.uniform1f(at.uDawn, options.dawn ? 1 : 0);
      gl.uniform1f(at.uCalm, options.calm || 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function tick(now) {
      frame = requestAnimationFrame(tick);
      if (now - last < 30) return; // about thirty pictures a second is plenty for calm water
      clock += Math.min(now - last, 100) / 1000;
      last = now;
      draw();
    }

    return {
      draw: draw,
      start: function () {
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(tick);
        }
      },
      stop: function () {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
  }

  window.SlackWaterSea = { mount: mount };
})();
