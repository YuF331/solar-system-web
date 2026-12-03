/* ==========================================================================
   《深空漫游：3D 太阳系交互探索站》 - 3D 渲染引擎、着色器、运镜与交响原声 (js/solar.js)
   基于 Three.js r128 UMD | 全程序化 FBM 贴图与 GLSL 着色器 | 纯 Web Audio 合成原声
   ========================================================================== */

(function (global) {
  "use strict";

  var DATA = global.SOLAR_DATA;
  var UI = global.SOLAR_UI;

  function showFallback(message) {
    var box = document.getElementById("webgl-fallback");
    var msg = document.getElementById("webgl-fallback-msg");
    if (msg && message) msg.textContent = message;
    if (box) box.classList.add("is-visible");
  }

  /* ========================================================================
     1. Web Audio API《星际迷航》风格太空交响原声引擎（默认关闭，点击手动开启）
     ======================================================================== */
  function createSpaceMusicEngine() {
    var ctx = null;
    var masterGain = null;
    var reverbNode = null;
    var dryGain = null;
    var wetGain = null;
    var isPlaying = false;
    var timerId = null;
    var stepIndex = 0;
    var nextNoteTime = 0;

    var BPM = 104;
    var BEAT = 60 / BPM; // ~0.577s
    var HALF = BEAT / 2;

    // 音名转频率
    var NOTE_FREQ = {
      Bb1: 58.27, C2: 65.41, D2: 73.42, Eb2: 77.78, F2: 87.31, G2: 98.0, A2: 110.0,
      Bb2: 116.54, C3: 130.81, D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.0, A3: 220.0,
      Bb3: 233.08, C4: 261.63, D4: 293.66, Eb4: 311.13, F4: 349.23, G4: 392.0, A4: 440.0,
      Bb4: 466.16, C5: 523.25, D5: 587.33, Eb5: 622.25, F5: 698.46, G5: 783.99, A5: 880.0, Bb5: 932.33
    };

    // 64 个八分音符（32 拍完整循环）：
    // 前半段为经典宇宙探索抒情号角呼唤，后半段为宏伟星际航行进行曲旋律
    var MELODY = [
      // Bar 1-2: 太空呼唤开篇（经典四度/五度上扬）
      { s: 0, n: "F4", d: 2.0, v: 0.55, inst: "horn" },
      { s: 2, n: "Bb4", d: 3.5, v: 0.72, inst: "horn" },
      { s: 6, n: "Eb5", d: 4.5, v: 0.78, inst: "horn" },
      { s: 11, n: "D5", d: 1.5, v: 0.62, inst: "horn" },
      { s: 13, n: "Bb4", d: 1.5, v: 0.58, inst: "horn" },
      { s: 15, n: "G4", d: 1.5, v: 0.55, inst: "horn" },
      // Bar 3-4: 辉光延展
      { s: 16, n: "C5", d: 3.5, v: 0.7, inst: "horn" },
      { s: 20, n: "F5", d: 4.0, v: 0.82, inst: "lead" },
      { s: 24, n: "Eb5", d: 2.0, v: 0.65, inst: "lead" },
      { s: 26, n: "D5", d: 2.0, v: 0.62, inst: "lead" },
      { s: 28, n: "C5", d: 3.5, v: 0.6, inst: "horn" },
      // Bar 5-6: 宏伟跃迁号角主题
      { s: 32, n: "Bb3", d: 1.0, v: 0.58, inst: "horn" },
      { s: 33, n: "F4", d: 1.0, v: 0.68, inst: "horn" },
      { s: 34, n: "Bb4", d: 3.0, v: 0.84, inst: "horn" },
      { s: 38, n: "C5", d: 1.0, v: 0.7, inst: "horn" },
      { s: 39, n: "D5", d: 1.0, v: 0.75, inst: "horn" },
      { s: 40, n: "C5", d: 2.0, v: 0.72, inst: "horn" },
      { s: 42, n: "Bb4", d: 2.0, v: 0.68, inst: "horn" },
      { s: 44, n: "G4", d: 2.0, v: 0.64, inst: "horn" },
      { s: 46, n: "A4", d: 2.0, v: 0.68, inst: "horn" },
      // Bar 7-8: 飞跃深空高潮收束
      { s: 48, n: "F4", d: 1.5, v: 0.65, inst: "horn" },
      { s: 50, n: "Bb4", d: 1.5, v: 0.74, inst: "horn" },
      { s: 52, n: "D5", d: 2.0, v: 0.82, inst: "lead" },
      { s: 54, n: "F5", d: 3.5, v: 0.88, inst: "lead" },
      { s: 58, n: "Eb5", d: 1.5, v: 0.7, inst: "horn" },
      { s: 60, n: "D5", d: 1.5, v: 0.66, inst: "horn" },
      { s: 62, n: "C5", d: 2.0, v: 0.62, inst: "horn" }
    ];

    // 8 小节管弦乐弦乐和弦铺底（每 8 步 = 4 拍换一次和声）
    var CHORDS = [
      { s: 0, bass: "Bb1", notes: ["Bb2", "F3", "A3", "D4"], arp: ["Bb4", "D5", "F5", "A5"] },
      { s: 8, bass: "Eb2", notes: ["Eb3", "G3", "Bb3", "D4"], arp: ["Eb4", "G4", "Bb4", "D5"] },
      { s: 16, bass: "C2", notes: ["C3", "G3", "Bb3", "Eb4"], arp: ["C5", "Eb5", "G5", "Bb5"] },
      { s: 24, bass: "F2", notes: ["F3", "Bb3", "C4", "Eb4"], arp: ["F4", "Bb4", "C5", "F5"] },
      { s: 32, bass: "Bb1", notes: ["Bb2", "F3", "Bb3", "D4"], arp: ["Bb4", "F5", "D5", "Bb5"] },
      { s: 40, bass: "G2", notes: ["G2", "D3", "G3", "Bb3"], arp: ["G4", "Bb4", "D5", "F5"] },
      { s: 48, bass: "Eb2", notes: ["Eb3", "Bb3", "D4", "G4"], arp: ["Eb4", "G4", "Bb4", "F5"] },
      { s: 56, bass: "F2", notes: ["F2", "C3", "G3", "A3"], arp: ["F4", "A4", "C5", "Eb5"] }
    ];

    function buildImpulseResponse(audioCtx) {
      var duration = 2.6;
      var rate = audioCtx.sampleRate;
      var len = Math.floor(rate * duration);
      var buffer = audioCtx.createBuffer(2, len, rate);
      for (var ch = 0; ch < 2; ch++) {
        var data = buffer.getChannelData(ch);
        for (var i = 0; i < len; i++) {
          var decay = Math.pow(1 - i / len, 2.7);
          data[i] = (Math.random() * 2 - 1) * decay * 0.45;
        }
      }
      return buffer;
    }

    function ensureContext() {
      if (ctx) return true;
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      ctx = new AudioCtx();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3.5;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      dryGain = ctx.createGain();
      dryGain.gain.value = 0.62;

      wetGain = ctx.createGain();
      wetGain.gain.value = 0.56;

      reverbNode = ctx.createConvolver();
      reverbNode.buffer = buildImpulseResponse(ctx);

      var wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2600;

      dryGain.connect(comp);
      wetGain.connect(reverbNode);
      reverbNode.connect(wetFilter);
      wetFilter.connect(comp);

      comp.connect(masterGain);
      masterGain.connect(ctx.destination);
      return true;
    }

    function sendOutput(node) {
      node.connect(dryGain);
      node.connect(wetGain);
    }

    // 温暖管弦圆号 / 太空主奏音色
    function playHorn(freq, start, dur, vel, isLead) {
      var osc1 = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();

      osc1.type = isLead ? "triangle" : "sawtooth";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, start);
      osc2.frequency.setValueAtTime(freq * (isLead ? 2.0 : 1.003), start);

      // 柔和颤音
      var lfo = ctx.createOscillator();
      var lfoGain = ctx.createGain();
      lfo.frequency.value = 5.1;
      lfoGain.gain.value = freq * 0.0045;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      filter.type = "lowpass";
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(isLead ? 650 : 420, start);
      filter.frequency.exponentialRampToValueAtTime(isLead ? 2400 : 1450, start + 0.18);
      filter.frequency.exponentialRampToValueAtTime(isLead ? 1200 : 720, start + dur);

      var peak = vel * (isLead ? 0.16 : 0.14);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.09);
      gain.gain.setValueAtTime(peak * 0.86, start + Math.max(0.12, dur - 0.18));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.25);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      sendOutput(gain);

      lfo.start(start);
      osc1.start(start);
      osc2.start(start);
      lfo.stop(start + dur + 0.3);
      osc1.stop(start + dur + 0.3);
      osc2.stop(start + dur + 0.3);
    }

    // 丝绒交响弦乐铺底 + 深空低音
    function playStringChord(chord, start, dur) {
      // 深空大提琴/低音提琴根音
      var bassFreq = NOTE_FREQ[chord.bass];
      if (bassFreq) {
        var bOsc = ctx.createOscillator();
        var bFilter = ctx.createBiquadFilter();
        var bGain = ctx.createGain();
        bOsc.type = "sawtooth";
        bOsc.frequency.setValueAtTime(bassFreq, start);
        bFilter.type = "lowpass";
        bFilter.frequency.value = 260;
        bGain.gain.setValueAtTime(0.0001, start);
        bGain.gain.linearRampToValueAtTime(0.14, start + 0.45);
        bGain.gain.setValueAtTime(0.12, start + dur - 0.45);
        bGain.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.4);
        bOsc.connect(bFilter);
        bFilter.connect(bGain);
        sendOutput(bGain);
        bOsc.start(start);
        bOsc.stop(start + dur + 0.45);
      }

      // 宽广弦乐声部
      chord.notes.forEach(function (noteName, idx) {
        var f = NOTE_FREQ[noteName];
        if (!f) return;
        var o1 = ctx.createOscillator();
        var o2 = ctx.createOscillator();
        var flt = ctx.createBiquadFilter();
        var g = ctx.createGain();
        o1.type = "sawtooth";
        o2.type = "triangle";
        o1.frequency.setValueAtTime(f * (1 - 0.0025), start);
        o2.frequency.setValueAtTime(f * (1 + 0.0025), start);

        flt.type = "lowpass";
        flt.frequency.setValueAtTime(980 + idx * 140, start);

        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.042, start + 0.55);
        g.gain.setValueAtTime(0.036, start + dur - 0.4);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.45);

        o1.connect(flt);
        o2.connect(flt);
        flt.connect(g);
        sendOutput(g);

        o1.start(start);
        o2.start(start);
        o1.stop(start + dur + 0.5);
        o2.stop(start + dur + 0.5);
      });
    }

    // 星空竖琴 / 钢片琴晶莹琶音点缀
    function playCelesta(freq, start) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.048, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
      osc.connect(gain);
      sendOutput(gain);
      osc.start(start);
      osc.stop(start + 1.2);
    }

    function scheduleStep(step, when) {
      // 触发弦乐和弦
      for (var c = 0; c < CHORDS.length; c++) {
        if (CHORDS[c].s === step) {
          playStringChord(CHORDS[c], when, HALF * 8);
          break;
        }
      }

      // 触发竖琴星光琶音（每 2 步轻轻拨动一颗音符）
      if (step % 2 === 0) {
        var chordIdx = Math.floor(step / 8) % CHORDS.length;
        var arpArr = CHORDS[chordIdx].arp;
        var arpNote = arpArr[(step / 2) % arpArr.length];
        if (NOTE_FREQ[arpNote]) {
          playCelesta(NOTE_FREQ[arpNote], when);
        }
      }

      // 触发主旋律圆号 / 高音独奏
      for (var m = 0; m < MELODY.length; m++) {
        var ev = MELODY[m];
        if (ev.s === step && NOTE_FREQ[ev.n]) {
          playHorn(NOTE_FREQ[ev.n], when, ev.d * HALF, ev.v, ev.inst === "lead");
        }
      }
    }

    function scheduler() {
      if (!isPlaying || !ctx) return;
      while (nextNoteTime < ctx.currentTime + 0.22) {
        scheduleStep(stepIndex, nextNoteTime);
        nextNoteTime += HALF;
        stepIndex = (stepIndex + 1) % 64;
      }
    }

    function start() {
      if (!ensureContext()) return false;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      isPlaying = true;
      stepIndex = 0;
      nextNoteTime = ctx.currentTime + 0.08;
      var now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.linearRampToValueAtTime(0.42, now + 0.85);
      if (timerId) clearInterval(timerId);
      timerId = setInterval(scheduler, 60);
      scheduler();
      return true;
    }

    function stop() {
      isPlaying = false;
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      if (ctx && masterGain) {
        var now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      }
    }

    function toggle() {
      if (isPlaying) {
        stop();
        return false;
      }
      return start();
    }

    return {
      toggle: toggle,
      stop: stop,
      isPlaying: function () {
        return isPlaying;
      }
    };
  }

  /* ========================================================================
     2. 轻量无接缝 2D 分形噪声（FBM）与域扭曲纹理工具
     ======================================================================== */
  function hash2D(ix, iy, seed) {
    var h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967295;
  }

  function tileNoise(u, v, periodX, periodY, seed) {
    var x = u * periodX;
    var y = v * periodY;
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var sx = fx * fx * (3 - 2 * fx);
    var sy = fy * fy * (3 - 2 * fy);

    var x0 = ((ix % periodX) + periodX) % periodX;
    var x1 = (x0 + 1) % periodX;
    var y0 = iy;
    var y1 = iy + 1;

    var n00 = hash2D(x0, y0, seed);
    var n10 = hash2D(x1, y0, seed);
    var n01 = hash2D(x0, y1, seed);
    var n11 = hash2D(x1, y1, seed);

    var nx0 = n00 + (n10 - n00) * sx;
    var nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function fbm2D(u, v, baseX, baseY, octaves, seed) {
    var val = 0;
    var amp = 0.5;
    var norm = 0;
    var fx = baseX;
    var fy = baseY;
    for (var i = 0; i < octaves; i++) {
      val += tileNoise(u, v, fx, fy, seed + i * 31) * amp;
      norm += amp;
      fx *= 2;
      fy *= 2;
      amp *= 0.5;
    }
    return val / norm;
  }

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function lerpColor(a, b, t) {
    var k = clamp01(t);
    return [
      Math.round(a[0] + (b[0] - a[0]) * k),
      Math.round(a[1] + (b[1] - a[1]) * k),
      Math.round(a[2] + (b[2] - a[2]) * k)
    ];
  }

  function hexToRgb(hex) {
    var s = hex.replace("#", "");
    return [
      parseInt(s.substring(0, 2), 16),
      parseInt(s.substring(2, 4), 16),
      parseInt(s.substring(4, 6), 16)
    ];
  }

  function createRng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  /* ========================================================================
     3. 3D 太阳系主初始化函数
     ======================================================================== */
  function initSolarSystem() {
    if (!DATA) return;

    if (typeof global.THREE === "undefined" || typeof global.THREE.OrbitControls === "undefined") {
      showFallback(
        "未能连接到公共 CDN 加载 Three.js r128 渲染引擎（请确认网络畅通后刷新页面）。其余 8 个科普探索页面完全支持纯离线访问："
      );
      return;
    }

    var THREE = global.THREE;
    var canvas = document.getElementById("solar-canvas");
    if (!canvas) return;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
    } catch (err) {
      showFallback("当前浏览器环境未能初始化 WebGL 上下文，您可以直接浏览以下科普与实验子页面：");
      return;
    }

    /* ---------------- 渲染器与场景初始化（像素比封顶 <= 2，开启电影级 ACES 色调映射） ---------------- */
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(global.innerWidth, global.innerHeight);
    renderer.setClearColor(0x03040a, 1);
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
    }

    var scene = new THREE.Scene();

    var camera = new THREE.PerspectiveCamera(
      46,
      global.innerWidth / global.innerHeight,
      0.15,
      1600
    );

    var INTRO_CAM_POS = new THREE.Vector3(26, 108, 196);
    var DEFAULT_CAM_POS = new THREE.Vector3(0, 54, 112);
    var DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
    camera.position.copy(INTRO_CAM_POS);

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 2.4;
    controls.maxDistance = 300;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.55;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();

    /* ---------------- 电影感昼夜光影系统 ---------------- */
    var ambientLight = new THREE.AmbientLight(0x3a4f78, 0.34);
    scene.add(ambientLight);

    var hemiLight = new THREE.HemisphereLight(0x7caaff, 0x0c1224, 0.2);
    scene.add(hemiLight);

    var sunLight = new THREE.PointLight(0xfff1dc, 2.05, 0, 0.25);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    /* ---------------- 柔光圆斑星点贴图 + 多层深空星空 + 28° 倾斜银河带 ---------------- */
    function createSoftStarTexture() {
      var size = 64;
      var c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      var ctx = c.getContext("2d");
      var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.24, "rgba(235, 245, 255, 0.88)");
      g.addColorStop(0.55, "rgba(155, 200, 255, 0.25)");
      g.addColorStop(1, "rgba(120, 175, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function createNebulaGlowTexture(c1, c2) {
      var size = 256;
      var c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      var ctx = c.getContext("2d");
      var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, c1);
      g.addColorStop(0.45, c2);
      g.addColorStop(1, "rgba(6, 12, 30, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    var starMaterials = [];
    function createDeepSpaceSky() {
      var skyGroup = new THREE.Group();
      var starTex = createSoftStarTexture();
      var rng = createRng(20261202);
      var palette = [
        new THREE.Color(0xdceaff),
        new THREE.Color(0x9ec4ff),
        new THREE.Color(0xffffff),
        new THREE.Color(0xffe6c2),
        new THREE.Color(0xb4d5ff)
      ];

      // 三层不同星等深空星辰
      var layers = [
        { count: 2200, size: 1.7, opacity: 0.85, minR: 300, maxR: 620 },
        { count: 650, size: 3.1, opacity: 0.92, minR: 280, maxR: 540 }
      ];

      layers.forEach(function (cfg) {
        var pos = new Float32Array(cfg.count * 3);
        var col = new Float32Array(cfg.count * 3);
        for (var i = 0; i < cfg.count; i++) {
          var r = cfg.minR + rng() * (cfg.maxR - cfg.minR);
          var u = rng();
          var v = rng();
          var theta = 2 * Math.PI * u;
          var phi = Math.acos(2 * v - 1);
          pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
          pos[i * 3 + 1] = r * Math.cos(phi);
          pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

          var c = palette[Math.floor(rng() * palette.length)];
          var b = 0.5 + rng() * 0.5;
          col[i * 3] = c.r * b;
          col[i * 3 + 1] = c.g * b;
          col[i * 3 + 2] = c.b * b;
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        var mat = new THREE.PointsMaterial({
          size: cfg.size,
          map: starTex,
          vertexColors: true,
          transparent: true,
          opacity: cfg.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        starMaterials.push({ mat: mat, baseOpacity: cfg.opacity });
        skyGroup.add(new THREE.Points(geo, mat));
      });

      // 28° 倾角淡雅银河星带
      var mwCount = 2400;
      var mwPos = new Float32Array(mwCount * 3);
      var mwCol = new Float32Array(mwCount * 3);
      var mwGroup = new THREE.Group();
      mwGroup.rotation.z = THREE.MathUtils.degToRad(28);
      mwGroup.rotation.x = THREE.MathUtils.degToRad(14);

      for (var m = 0; m < mwCount; m++) {
        var rM = 340 + rng() * 190;
        var angM = rng() * Math.PI * 2;
        // 高斯近似聚集在银河赤道附近
        var lat = (rng() + rng() + rng() - 1.5) * 0.22;
        mwPos[m * 3] = rM * Math.cos(lat) * Math.cos(angM);
        mwPos[m * 3 + 1] = rM * Math.sin(lat);
        mwPos[m * 3 + 2] = rM * Math.cos(lat) * Math.sin(angM);

        var tint = rng();
        var cr = tint > 0.65 ? 0.62 : 0.48;
        var cg = tint > 0.65 ? 0.72 : 0.68;
        var cb = 0.98;
        var lum = 0.25 + rng() * 0.55;
        mwCol[m * 3] = cr * lum;
        mwCol[m * 3 + 1] = cg * lum;
        mwCol[m * 3 + 2] = cb * lum;
      }

      var mwGeo = new THREE.BufferGeometry();
      mwGeo.setAttribute("position", new THREE.BufferAttribute(mwPos, 3));
      mwGeo.setAttribute("color", new THREE.BufferAttribute(mwCol, 3));
      var mwMat = new THREE.PointsMaterial({
        size: 2.1,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mwGroup.add(new THREE.Points(mwGeo, mwMat));

      // 远景微弱蓝紫星云薄雾
      var nebTex1 = createNebulaGlowTexture("rgba(68, 128, 255, 0.14)", "rgba(42, 68, 168, 0.05)");
      var nebTex2 = createNebulaGlowTexture("rgba(116, 86, 224, 0.12)", "rgba(38, 92, 180, 0.04)");
      for (var n = 0; n < 8; n++) {
        var nAng = (n / 8) * Math.PI * 2 + 0.3;
        var sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: n % 2 === 0 ? nebTex1 : nebTex2,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        sp.position.set(Math.cos(nAng) * 430, (rng() - 0.5) * 40, Math.sin(nAng) * 430);
        sp.scale.set(220, 130, 1);
        mwGroup.add(sp);
      }

      skyGroup.add(mwGroup);
      scene.add(skyGroup);
      return skyGroup;
    }

    /* ---------------- 真实地理投影 2048×1024 高精物理地球仪贴图（1:50m 真实海岸线与台湾岛/海南岛等 117 处陆地岛屿 + 地形凹凸 + 海洋高光 + 夜景灯光） ---------------- */
    function generateRealEarthMaps() {
      var w = 2048;
      var h = 1024;

      var diffCanvas = document.createElement("canvas");
      diffCanvas.width = w;
      diffCanvas.height = h;
      var dCtx = diffCanvas.getContext("2d");

      var bumpCanvas = document.createElement("canvas");
      bumpCanvas.width = w;
      bumpCanvas.height = h;
      var bCtx = bumpCanvas.getContext("2d");

      var roughCanvas = document.createElement("canvas");
      roughCanvas.width = w;
      roughCanvas.height = h;
      var rCtx = roughCanvas.getContext("2d");

      function lonToX(lon) {
        return ((lon + 180) / 360) * w;
      }
      function latToY(lat) {
        return ((90 - lat) / 180) * h;
      }
      function traceFlatPoly(ctx, pts) {
        ctx.beginPath();
        for (var i = 0; i < pts.length; i += 2) {
          var px = lonToX(pts[i]);
          var py = latToY(pts[i + 1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      function appendFlatPath(ctx, pts) {
        for (var i = 0; i < pts.length; i += 2) {
          var px = lonToX(pts[i]);
          var py = latToY(pts[i + 1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }

      // 1. 深海大洋基底（含深海盆地与洋中脊质感）
      var oceanGrad = dCtx.createLinearGradient(0, 0, 0, h);
      oceanGrad.addColorStop(0.0, "#12345e");
      oceanGrad.addColorStop(0.16, "#0b2a5e");
      oceanGrad.addColorStop(0.5, "#072052");
      oceanGrad.addColorStop(0.84, "#0b2b60");
      oceanGrad.addColorStop(1.0, "#143560");
      dCtx.fillStyle = oceanGrad;
      dCtx.fillRect(0, 0, w, h);

      // 粗糙度基底：海洋镜面高光（~0.24）
      rCtx.fillStyle = "rgb(60, 60, 60)";
      rCtx.fillRect(0, 0, w, h);

      // 凹凸基底：海平面基准
      bCtx.fillStyle = "rgb(68, 68, 68)";
      bCtx.fillRect(0, 0, w, h);

      var land50m = DATA.earthLand50m || { polygons: [], holes: [] };
      var polys = land50m.polygons || [];
      var holes = land50m.holes || [];

      // 2. 浅海大陆架双层青蓝晕边（渤海/黄海/东海/台湾海峡/南海/加勒比/北海真实浅水反光）
      dCtx.save();
      dCtx.lineJoin = "round";
      dCtx.lineCap = "round";
      polys.forEach(function (poly) {
        traceFlatPoly(dCtx, poly.pts);
        dCtx.strokeStyle = "rgba(32, 146, 206, 0.36)";
        dCtx.lineWidth = 14;
        dCtx.stroke();
        dCtx.strokeStyle = "rgba(68, 192, 232, 0.30)";
        dCtx.lineWidth = 5;
        dCtx.stroke();
      });
      dCtx.restore();

      // 3. 填充 117 处 1:50m 真实陆地与重点岛屿（配合 evenodd 规则抠出里海等内陆水域）
      dCtx.save();
      dCtx.beginPath();
      polys.forEach(function (poly) {
        appendFlatPath(dCtx, poly.pts);
      });
      holes.forEach(function (hl) {
        appendFlatPath(dCtx, hl.pts);
      });
      dCtx.clip("evenodd");

      // 全球纬度气候植被基底
      var landLatGrad = dCtx.createLinearGradient(0, 0, 0, h);
      landLatGrad.addColorStop(0.0, "#e2ecf6");
      landLatGrad.addColorStop(0.11, "#72876d");
      landLatGrad.addColorStop(0.24, "#366840");
      landLatGrad.addColorStop(0.36, "#588346");
      landLatGrad.addColorStop(0.50, "#1c5e31");
      landLatGrad.addColorStop(0.64, "#67894a");
      landLatGrad.addColorStop(0.79, "#577052");
      landLatGrad.addColorStop(0.86, "#e6eff8");
      landLatGrad.addColorStop(1.0, "#f0f6fc");
      dCtx.fillStyle = landLatGrad;
      dCtx.fillRect(0, 0, w, h);

      // 叠加全球真实物理地理自然带（沙漠 / 热带雨林 / 高原雪峰 / 冰盖）
      var biomes = [
        // 撒哈拉 + 阿拉伯 + 伊朗/塔尔沙漠
        { lon: 13, lat: 23, rx: 220, ry: 66, c0: "rgba(212,180,120,0.94)", c1: "rgba(212,180,120,0)" },
        { lon: 46, lat: 23, rx: 102, ry: 54, c0: "rgba(208,172,114,0.90)", c1: "rgba(208,172,114,0)" },
        { lon: 62, lat: 31, rx: 78, ry: 42, c0: "rgba(192,162,112,0.82)", c1: "rgba(192,162,112,0)" },
        // 中亚 / 塔克拉玛干 / 戈壁荒漠
        { lon: 84, lat: 41, rx: 162, ry: 46, c0: "rgba(188,160,110,0.86)", c1: "rgba(188,160,110,0)" },
        // 澳大利亚中西部内陆红土荒漠
        { lon: 132, lat: -25, rx: 108, ry: 52, c0: "rgba(198,132,80,0.90)", c1: "rgba(198,132,80,0)" },
        // 非洲纳米布/卡拉哈里 + 北美索诺兰荒漠
        { lon: 20, lat: -24, rx: 52, ry: 40, c0: "rgba(192,158,104,0.78)", c1: "rgba(192,158,104,0)" },
        { lon: -112, lat: 34, rx: 74, ry: 44, c0: "rgba(182,148,102,0.76)", c1: "rgba(182,148,102,0)" },
        // 亚马孙 / 刚果 / 东南亚（加里曼丹、苏门答腊、新几内亚）热带雨林
        { lon: -61, lat: -4, rx: 132, ry: 68, c0: "rgba(20,84,40,0.90)", c1: "rgba(20,84,40,0)" },
        { lon: 22, lat: -1, rx: 92, ry: 52, c0: "rgba(22,86,42,0.86)", c1: "rgba(22,86,42,0)" },
        { lon: 112, lat: 0, rx: 120, ry: 54, c0: "rgba(24,94,46,0.84)", c1: "rgba(24,94,46,0)" },
        // 中国东部平原与华南/台湾翠绿季风林带
        { lon: 116, lat: 28, rx: 86, ry: 62, c0: "rgba(42,118,58,0.78)", c1: "rgba(42,118,58,0)" },
        // 青藏高原、喜马拉雅与昆仑雪峰
        { lon: 88, lat: 32, rx: 96, ry: 38, c0: "rgba(220,224,230,0.82)", c1: "rgba(154,142,126,0)" },
        // 安第斯山脉、落基山脉与阿尔卑斯山脉
        { lon: -70, lat: -22, rx: 28, ry: 136, c0: "rgba(166,152,134,0.76)", c1: "rgba(166,152,134,0)" },
        { lon: -112, lat: 46, rx: 44, ry: 96, c0: "rgba(154,146,132,0.68)", c1: "rgba(154,146,132,0)" },
        { lon: 10, lat: 46, rx: 36, ry: 16, c0: "rgba(210,218,226,0.62)", c1: "rgba(210,218,226,0)" },
        // 格陵兰巨型大陆冰盖
        { lon: -42, lat: 73, rx: 98, ry: 68, c0: "rgba(240,247,255,0.97)", c1: "rgba(240,247,255,0)" }
      ];
      biomes.forEach(function (bm) {
        var cx = lonToX(bm.lon);
        var cy = latToY(bm.lat);
        dCtx.save();
        dCtx.translate(cx, cy);
        dCtx.scale(bm.rx, bm.ry);
        var g = dCtx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
        g.addColorStop(0, bm.c0);
        g.addColorStop(1, bm.c1);
        dCtx.fillStyle = g;
        dCtx.beginPath();
        dCtx.arc(0, 0, 1, 0, Math.PI * 2);
        dCtx.fill();
        dCtx.restore();
      });

      // 细腻地表地形颗粒肌理
      var rng = createRng(314159);
      for (var k = 0; k < 4200; k++) {
        var gx = rng() * w;
        var gy = rng() * h;
        var gr = 1.6 + rng() * 7.5;
        dCtx.fillStyle = rng() > 0.5 ? "rgba(255,250,235,0.055)" : "rgba(12,26,16,0.075)";
        dCtx.beginPath();
        dCtx.arc(gx, gy, gr, 0, Math.PI * 2);
        dCtx.fill();
      }
      dCtx.restore();

      // 精细海岸线轮廓线，让台湾岛、海南岛、日本、英国与地中海轮廓清晰如真实地球仪
      dCtx.save();
      polys.forEach(function (poly) {
        traceFlatPoly(dCtx, poly.pts);
        dCtx.strokeStyle = "rgba(188, 224, 210, 0.22)";
        dCtx.lineWidth = 1.0;
        dCtx.stroke();
      });
      dCtx.restore();

      // 补绘地球仪经典内陆大湖（北美五大湖、贝加尔湖、维多利亚湖）
      var inlandLakes = [
        [-84.5, 45.2, 22, 11, -0.25], // 北美五大湖区
        [107.8, 53.5, 13, 3.2, -0.58], // 贝加尔湖
        [33.0, -1.2, 6.5, 6.5, 0] // 维多利亚湖
      ];
      inlandLakes.forEach(function (lk) {
        dCtx.save();
        dCtx.translate(lonToX(lk[0]), latToY(lk[1]));
        dCtx.rotate(lk[4]);
        dCtx.fillStyle = "#103a7a";
        dCtx.beginPath();
        dCtx.ellipse(0, 0, lk[2], lk[3], 0, 0, Math.PI * 2);
        dCtx.fill();
        dCtx.restore();
      });

      // 极地海冰薄边
      dCtx.fillStyle = "rgba(234, 244, 255, 0.85)";
      dCtx.fillRect(0, 0, w, h * 0.028);

      // 4. 同步生成 2048×1024 大陆粗糙度贴图与地形凹凸贴图（含里海抠洞）
      rCtx.save();
      rCtx.beginPath();
      polys.forEach(function (poly) {
        appendFlatPath(rCtx, poly.pts);
      });
      holes.forEach(function (hl) {
        appendFlatPath(rCtx, hl.pts);
      });
      rCtx.fillStyle = "rgb(228, 228, 228)";
      rCtx.fill("evenodd");
      rCtx.restore();

      bCtx.save();
      bCtx.beginPath();
      polys.forEach(function (poly) {
        appendFlatPath(bCtx, poly.pts);
      });
      holes.forEach(function (hl) {
        appendFlatPath(bCtx, hl.pts);
      });
      bCtx.fillStyle = "rgb(140, 140, 140)";
      bCtx.fill("evenodd");
      bCtx.restore();

      // 主要山脉地形隆起高光（青藏高原/喜马拉雅、安第斯、落基、阿尔卑斯、东非高原、台湾中央山脉）
      var ridges = [
        [86, 31, 92, 28],
        [-70, -22, 22, 132],
        [-112, 46, 36, 96],
        [10, 46, 36, 16],
        [36, 0, 20, 64],
        [121.0, 23.6, 5, 11] // 台湾中央山脉微隆起
      ];
      ridges.forEach(function (rg) {
        var cx = lonToX(rg[0]);
        var cy = latToY(rg[1]);
        bCtx.save();
        bCtx.translate(cx, cy);
        bCtx.scale(rg[2], rg[3]);
        var bg = bCtx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
        bg.addColorStop(0, "rgba(255,255,255,0.92)");
        bg.addColorStop(1, "rgba(255,255,255,0)");
        bCtx.fillStyle = bg;
        bCtx.beginPath();
        bCtx.arc(0, 0, 1, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();
      });

      // 5. 2048×1024 高精夜半球城市灯光贴图（含京津冀/长三角/珠三角/台湾西部走廊/成渝/日韩/欧印美等）
      var nw = 2048;
      var nh = 1024;
      var nCanvas = document.createElement("canvas");
      nCanvas.width = nw;
      nCanvas.height = nh;
      var nCtx = nCanvas.getContext("2d");
      nCtx.fillStyle = "#000000";
      nCtx.fillRect(0, 0, nw, nh);

      var cityClusters = [
        [117, 36, 14, 9, 76],    // 华北、京津冀与环渤海
        [119.5, 31, 9, 6, 58],   // 长三角都市圈
        [114, 23.2, 9, 5, 48],   // 粤港澳大湾区与东南沿海
        [120.8, 24.0, 1.4, 2.4, 22], // 中国台湾西部城市走廊（台北-台中-高雄）
        [105.5, 30.2, 7, 5, 30], // 成渝都市圈
        [136.5, 35.8, 9, 5, 46], // 日本与韩国
        [78, 26, 16, 10, 62],    // 印度恒河平原
        [8, 49, 18, 9, 72],      // 西欧与中欧
        [37, 55, 10, 6, 30],     // 莫斯科都市圈
        [31.2, 30.2, 4, 4, 26],  // 尼罗河三角洲
        [-77, 40, 16, 9, 68],    // 北美东海岸
        [-118, 35, 8, 9, 34],    // 北美西海岸
        [-47, -23, 8, 6, 28],    // 圣保罗/里约
        [150, -34, 7, 5, 20]     // 澳大利亚东岸
      ];
      var cRng = createRng(8848);
      cityClusters.forEach(function (cl) {
        for (var i = 0; i < cl[4]; i++) {
          var lon = cl[0] + (cRng() - 0.5) * cl[2];
          var lat = cl[1] + (cRng() - 0.5) * cl[3];
          var px = ((lon + 180) / 360) * nw;
          var py = ((90 - lat) / 180) * nh;
          var r = 1.4 + cRng() * 3.8;
          var g = nCtx.createRadialGradient(px, py, 0, px, py, r * 2.1);
          g.addColorStop(0, "rgba(255, 232, 162, 0.98)");
          g.addColorStop(0.42, "rgba(255, 176, 68, 0.54)");
          g.addColorStop(1, "rgba(255, 140, 40, 0)");
          nCtx.fillStyle = g;
          nCtx.beginPath();
          nCtx.arc(px, py, r * 2.1, 0, Math.PI * 2);
          nCtx.fill();
        }
      });

      var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      var dTex = new THREE.CanvasTexture(diffCanvas);
      var bTex = new THREE.CanvasTexture(bumpCanvas);
      var rTex = new THREE.CanvasTexture(roughCanvas);
      var nTex = new THREE.CanvasTexture(nCanvas);
      dTex.anisotropy = maxAniso;
      bTex.anisotropy = maxAniso;
      rTex.anisotropy = maxAniso;
      nTex.anisotropy = maxAniso;
      dTex.needsUpdate = bTex.needsUpdate = rTex.needsUpdate = nTex.needsUpdate = true;

      return { map: dTex, bumpMap: bTex, roughnessMap: rTex, nightMap: nTex };
    }

    /* ---------------- 地球夜半球城市灯光 GLSL 着色器 ---------------- */
    function createEarthNightLightsMesh(radius, nightTex) {
      var geo = new THREE.SphereGeometry(radius * 1.004, 72, 48);
      var mat = new THREE.ShaderMaterial({
        uniforms: { uNightMap: { value: nightTex } },
        vertexShader: [
          "varying vec2 vUv;",
          "varying vec3 vWorldNormal;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vUv = uv;",
          "  vec4 wp = modelMatrix * vec4(position, 1.0);",
          "  vWorldPos = wp.xyz;",
          "  vWorldNormal = normalize(mat3(modelMatrix) * normal);",
          "  gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform sampler2D uNightMap;",
          "varying vec2 vUv;",
          "varying vec3 vWorldNormal;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vec3 N = normalize(vWorldNormal);",
          "  vec3 L = normalize(-vWorldPos);",
          "  float nightMask = smoothstep(0.14, -0.22, dot(N, L));",
          "  vec3 city = texture2D(uNightMap, vUv).rgb;",
          "  float alpha = max(city.r, max(city.g, city.b)) * nightMask * 0.92;",
          "  if (alpha < 0.02) discard;",
          "  gl_FragColor = vec4(city * 1.35, alpha);",
          "}"
        ].join("\n"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      return new THREE.Mesh(geo, mat);
    }

    /* ---------------- 高清电影级 FBM + 域扭曲程序化贴图生成器（行星 1024×512 / 卫星 512×256 + 各向异性过滤） ---------------- */
    function generatePlanetMaps(item) {
      if (item.id === "earth") {
        return generateRealEarthMaps();
      }
      var id = item.id;
      var isPlanet =
        id === "mercury" ||
        id === "venus" ||
        id === "mars" ||
        id === "jupiter" ||
        id === "saturn" ||
        id === "uranus" ||
        id === "neptune";
      var w = isPlanet ? 1024 : 512;
      var h = w / 2;

      var diffCanvas = document.createElement("canvas");
      diffCanvas.width = w;
      diffCanvas.height = h;
      var dCtx = diffCanvas.getContext("2d");
      var dImg = dCtx.createImageData(w, h);
      var dData = dImg.data;

      var needsBump =
        id === "mars" ||
        id === "mercury" ||
        id === "venus" ||
        id === "jupiter" ||
        id === "saturn" ||
        id === "moon" ||
        id === "europa" ||
        id === "ganymede" ||
        id === "callisto" ||
        id === "triton" ||
        id === "miranda" ||
        id === "phobos" ||
        id === "deimos";

      var bCanvas, bCtx, bImg, bData;
      if (needsBump) {
        bCanvas = document.createElement("canvas");
        bCanvas.width = w;
        bCanvas.height = h;
        bCtx = bCanvas.getContext("2d");
        bImg = bCtx.createImageData(w, h);
        bData = bImg.data;
      }

      var seed = 0;
      for (var s = 0; s < id.length; s++) seed += id.charCodeAt(s) * (s + 23);
      var palRgb = (item.palette || ["#c2d0e2", "#889cb8", "#506480", "#263448"]).map(hexToRgb);
      var p0 = palRgb[0], p2 = palRgb[2];

      for (var y = 0; y < h; y++) {
        var v = y / h;
        var latAbs = Math.abs(v - 0.5) * 2; // 0 赤道 -> 1 两极

        for (var x = 0; x < w; x++) {
          var u = x / w;
          var idx = (y * w + x) * 4;
          var cr = 128, cg = 128, cb = 128;
          var bumpVal = 128;

          if (id === "jupiter") {
            // 多层域扭曲湍流云带 + 急流涡旋 + 蓝灰节斑（NEB Festoons）+ 大红斑 + 白卵风暴
            var warp1 = (fbm2D(u, v, 8, 6, 3, seed + 7) - 0.5) * 0.068;
            var eddy = (fbm2D(u + warp1 * 1.5, v, 20, 12, 3, seed + 41) - 0.5) * 0.028;
            var fine = (fbm2D(u * 1.5 + eddy, v, 32, 18, 2, seed + 83) - 0.5) * 0.015;
            var vy = v + warp1 + eddy + fine;
            var bandPhase = vy * 15.2;
            var bWave = 0.5 + 0.5 * Math.sin(bandPhase * Math.PI);
            var subWave = 0.5 + 0.5 * Math.cos(bandPhase * Math.PI * 2.05 + u * 6.28318 + eddy * 14.0);
            var microStripe = 0.5 + 0.5 * Math.sin(vy * 82.0 + warp1 * 28.0);

            // 铁锈红褐 -> 赭石橙 -> 奶油亮带
            cr = 158 + (214 - 158) * bWave;
            cg = 84 + (154 - 84) * bWave;
            cb = 54 + (102 - 54) * bWave;

            var creamK = clamp01(subWave * 0.62 + microStripe * 0.16);
            cr += (244 - cr) * creamK;
            cg += (230 - cg) * creamK;
            cb += (206 - cb) * creamK;

            // 赤道亮带（Equatorial Zone）偏暖白
            var eqZone = Math.exp(-Math.pow((vy - 0.5) / 0.062, 2));
            cr += (248 - cr) * eqZone * 0.45;
            cg += (234 - cg) * eqZone * 0.45;
            cb += (208 - cb) * eqZone * 0.45;

            // 北赤道暗带（NEB）微蓝灰节斑
            var nebMask = Math.exp(-Math.pow((vy - 0.415) / 0.032, 2));
            var festoon = clamp01(Math.sin(u * 50.265 + warp1 * 32.0) * 0.5 + 0.5);
            if (nebMask * festoon > 0.35) {
              var fk = (nebMask * festoon - 0.35) * 0.72;
              cr += (124 - cr) * fk;
              cg += (130 - cg) * fk;
              cb += (144 - cb) * fk;
            }

            // 极区蓝灰风暴帽
            if (latAbs > 0.7) {
              var pk = clamp01((latAbs - 0.7) / 0.3);
              cr += (110 - cr) * pk;
              cg += (104 - cg) * pk;
              cb += (98 - cb) * pk;
            }

            // 标志性多环漩涡大红斑（Great Red Spot）
            var dx = (u - 0.62) / 0.068;
            var dy = (v - 0.64) / 0.044;
            var d2 = dx * dx + dy * dy;
            if (d2 < 1.55) {
              var dist = Math.sqrt(d2);
              var swirl = Math.sin(dist * 12.5 + Math.atan2(dy, dx) * 2.0 + eddy * 18.0) * 0.5 + 0.5;
              var sr = 186 + (242 - 186) * swirl * 0.62;
              var sg = 58 + (134 - 58) * swirl * 0.62;
              var sb = 36 + (86 - 36) * swirl * 0.62;
              var coreRing = dist < 0.38 ? 0.25 : 0;
              sr += (216 - sr) * coreRing;
              sg += (76 - sg) * coreRing;
              sb += (46 - sb) * coreRing;
              var blend = clamp01(1 - (dist - 0.58) / 0.58);
              var rk = blend * 0.94;
              cr += (sr - cr) * rk;
              cg += (sg - cg) * rk;
              cb += (sb - cb) * rk;
              bumpVal = Math.round(140 + blend * 75);
            } else {
              bumpVal = Math.round(112 + creamK * 46 + microStripe * 16);
            }

            // 次级风暴白卵（Oval BA）
            var ox = (u - 0.44) / 0.026;
            var oy = (v - 0.71) / 0.017;
            var od2 = ox * ox + oy * oy;
            if (od2 < 1.0) {
              var ok = (1 - od2) * 0.75;
              cr += (246 - cr) * ok;
              cg += (234 - cg) * ok;
              cb += (214 - cb) * ok;
            }
          } else if (id === "saturn") {
            // 卡西尼号实拍风格丝绸般柔滑氨冰云带 + 北极微蓝灰六边形急流带
            var sw = (fbm2D(u, v, 8, 6, 3, seed + 11) - 0.5) * 0.028;
            var sFineNoise = (fbm2D(u + sw, v, 24, 14, 2, seed + 53) - 0.5) * 0.012;
            var sv = v + sw + sFineNoise;
            var sBand = 0.5 + 0.5 * Math.sin(sv * 28.0);
            var sFine = 0.5 + 0.5 * Math.cos(sv * 74.0);
            var sMicro = 0.5 + 0.5 * Math.sin(sv * 140.0);
            var k = clamp01(sBand * 0.62 + sFine * 0.26 + sMicro * 0.12);

            cr = 176 + (236 - 176) * k;
            cg = 148 + (216 - 148) * k;
            cb = 98 + (168 - 98) * k;

            // 赤道奶油亮带
            var sEq = Math.exp(-Math.pow((sv - 0.5) / 0.11, 2));
            cr += (246 - cr) * sEq * 0.35;
            cg += (230 - cg) * sEq * 0.35;
            cb += (186 - cb) * sEq * 0.35;

            if (latAbs > 0.74) {
              var spk = clamp01((latAbs - 0.74) / 0.26);
              // 北极略带卡西尼冷蓝灰调，南极偏暖灰棕
              var pr = v < 0.5 ? 116 : 138;
              var pg = v < 0.5 ? 132 : 128;
              var pb = v < 0.5 ? 138 : 108;
              cr += (pr - cr) * spk * 0.82;
              cg += (pg - cg) * spk * 0.82;
              cb += (pb - cb) * spk * 0.82;
            }
            bumpVal = Math.round(118 + k * 28);
          } else if (id === "venus") {
            // 金星超级旋转硫酸云层：经典水平 Y/V 字形赤道人字纹气旋
            var yChev = Math.abs(v - 0.5) * 0.36;
            var vw = (fbm2D(u + yChev, v, 8, 5, 3, seed + 5) - 0.5) * 0.15;
            var vCloud = fbm2D(u + vw + yChev * 0.6, v + vw * 0.25, 10, 6, 4, seed + 19);
            var vStreak = 0.5 + 0.5 * Math.sin((v + vw * 0.35) * 34.0 + (u + yChev) * 6.28318);
            var vk = clamp01(vCloud * 0.78 + vStreak * 0.22);
            cr = 166 + (250 - 166) * vk;
            cg = 114 + (232 - 114) * vk;
            cb = 48 + (182 - 48) * vk;
            bumpVal = Math.round(110 + vk * 44);
          } else if (id === "mars") {
            // 火星高清地貌：塔尔西斯高原/奥林匹斯山、水手号大峡谷、大瑟提斯暗玄武岩区、赫拉斯盆地、极地冰冠
            var m1 = fbm2D(u, v, 8, 4, 4, seed);
            var m2 = fbm2D(u, v, 24, 12, 3, seed + 33);
            var m3 = fbm2D(u, v, 48, 24, 2, seed + 71);
            var mh = m1 * 0.62 + m2 * 0.26 + m3 * 0.12;

            if (latAbs > 0.885 - m2 * 0.055) {
              cr = 240; cg = 246; cb = 252;
              bumpVal = 176;
            } else {
              var mt = clamp01((mh - 0.2) / 0.62);
              cr = 114 + (232 - 114) * mt;
              cg = 42 + (132 - 42) * mt;
              cb = 22 + (78 - 22) * mt;

              // 大瑟提斯（Syrtis Major）暗玄武岩盾区
              var smx = (u - 0.72) / 0.095;
              var smy = (v - 0.44) / 0.11;
              var smd = smx * smx + smy * smy;
              if (smd < 1.2) {
                var smk = clamp01((1.2 - smd) * 0.55) * (0.65 + 0.35 * m2);
                cr += (74 - cr) * smk;
                cg += (34 - cg) * smk;
                cb += (24 - cb) * smk;
              }

              // 塔尔西斯火山群与奥林匹斯山（Olympus Mons）高地亮尘
              var omx = (u - 0.22) / 0.055;
              var omy = (v - 0.39) / 0.055;
              var omd = omx * omx + omy * omy;
              if (omd < 1.0) {
                var omk = 1 - Math.sqrt(omd);
                cr += (238 - cr) * omk * 0.45;
                cg += (158 - cg) * omk * 0.45;
                cb += (104 - cb) * omk * 0.45;
                mh += omk * 0.34;
              }

              // 水手号大峡谷（Valles Marineris）赤道南侧巨型裂谷
              var vmCenter = 0.53 + Math.sin((u - 0.34) * 18.0) * 0.012 + (m2 - 0.5) * 0.014;
              var vmDist = Math.abs(v - vmCenter);
              if (u > 0.31 && u < 0.56 && vmDist < 0.026) {
                var taper = Math.sin(((u - 0.31) / 0.25) * Math.PI);
                var vmk = clamp01(1 - vmDist / (0.024 * taper + 0.002)) * 0.76;
                cr += (62 - cr) * vmk;
                cg += (22 - cg) * vmk;
                cb += (14 - cb) * vmk;
                mh -= vmk * 0.35;
              }

              // 赫拉斯盆地（Hellas Planitia）浅沙尘盆地
              var hlx = (u - 0.76) / 0.08;
              var hly = (v - 0.69) / 0.065;
              if (hlx * hlx + hly * hly < 1.0) {
                var hlk = (1 - (hlx * hlx + hly * hly)) * 0.45;
                cr += (234 - cr) * hlk;
                cg += (166 - cg) * hlk;
                cb += (112 - cb) * hlk;
                mh -= hlk * 0.22;
              }

              bumpVal = Math.round(clamp01(mh) * 255);
            }
          } else if (id === "mercury") {
            // 水星高分辨岩质平原 + 卡路里盆地 + 细致凹凸
            var mc1 = fbm2D(u, v, 10, 5, 4, seed);
            var mc2 = fbm2D(u, v, 28, 14, 3, seed + 47);
            var mch = mc1 * 0.68 + mc2 * 0.32;
            var mct = clamp01((mch - 0.16) / 0.68);
            cr = 92 + (196 - 92) * mct;
            cg = 88 + (190 - 88) * mct;
            cb = 86 + (182 - 86) * mct;

            // 卡路里盆地（Caloris Basin）光滑熔岩平原
            var cbx = (u - 0.58) / 0.075;
            var cby = (v - 0.36) / 0.068;
            var cbd = cbx * cbx + cby * cby;
            if (cbd < 1.15) {
              var cbk = clamp01(1 - cbd / 1.15);
              cr += (178 - cr) * cbk * 0.4;
              cg += (166 - cg) * cbk * 0.4;
              cb += (146 - cb) * cbk * 0.4;
              mch -= cbk * 0.14;
            }
            bumpVal = Math.round(clamp01(mch) * 255);
          } else if (id === "uranus") {
            // 天王星柔和青碧甲烷层 + 细微高纬亮雾帽
            var uFbm = fbm2D(u, v, 6, 4, 3, seed);
            var uBand = 0.5 + 0.5 * Math.sin(v * 20.0 + uFbm * 1.4);
            var ut = clamp01(0.32 + uFbm * 0.28 + uBand * 0.18 + latAbs * 0.28);
            cr = 104 + (208 - 104) * ut;
            cg = 202 + (248 - 202) * ut;
            cb = 216 + (254 - 216) * ut;
          } else if (id === "neptune") {
            // 海王星深蔚蓝纬向急流带 + 大暗斑 + 高空甲烷冰卷云
            var nw = (fbm2D(u, v, 10, 6, 3, seed + 13) - 0.5) * 0.055;
            var nBand = 0.5 + 0.5 * Math.sin((v + nw) * 26.0);
            var nFine = 0.5 + 0.5 * Math.cos((v + nw * 0.6) * 58.0);
            var nDetail = fbm2D(u + nw, v, 16, 8, 3, seed + 29);
            var nt = clamp01(nBand * 0.48 + nFine * 0.18 + nDetail * 0.34);
            cr = 24 + (102 - 24) * nt;
            cg = 56 + (160 - 56) * nt;
            cb = 162 + (254 - 162) * nt;

            // 大暗斑（Great Dark Spot）
            var ndx = (u - 0.44) / 0.062;
            var ndy = (v - 0.57) / 0.04;
            var nd2 = ndx * ndx + ndy * ndy;
            if (nd2 < 1.0) {
              var nk = (1 - nd2) * 0.78;
              cr += (14 - cr) * nk;
              cg += (28 - cg) * nk;
              cb += (96 - cb) * nk;
            }
            // 大暗斑伴生亮白甲烷高空云（Companion Cloud）
            var scx = (u - 0.47) / 0.036;
            var scy = (v - 0.62) / 0.011;
            if (scx * scx + scy * scy < 1.0) {
              var sck = (1 - (scx * scx + scy * scy)) * 0.76;
              cr += (234 - cr) * sck;
              cg += (245 - cg) * sck;
              cb += (255 - cb) * sck;
            }
          } else if (id === "moon") {
            // 月球高分辨月海（暗玄武岩）+ 明亮月陆高地
            var lm1 = fbm2D(u, v, 6, 3, 4, seed);
            var lm2 = fbm2D(u, v, 18, 9, 3, seed + 61);
            var lm = lm1 * 0.72 + lm2 * 0.28;
            var mareMask = clamp01((0.46 - lm1) * 4.2) * (1 - latAbs * 0.55);
            var ht = clamp01((lm - 0.2) / 0.65);
            cr = 152 + (226 - 152) * ht;
            cg = 154 + (226 - 154) * ht;
            cb = 160 + (230 - 160) * ht;
            // 暗月海压低反照率
            cr += (86 - cr) * mareMask * 0.72;
            cg += (90 - cg) * mareMask * 0.72;
            cb += (98 - cb) * mareMask * 0.72;
            bumpVal = Math.round(clamp01(lm * (1 - mareMask * 0.35)) * 255);
          } else if (id === "titan") {
            // 土卫六浓密橙金氮甲烷大气雾霾带 + 北极暗色极地涡旋
            var tiN = fbm2D(u, v, 6, 4, 3, seed);
            var tiBand = 0.5 + 0.5 * Math.sin(v * 14.0 + tiN * 0.9);
            var tit = clamp01(tiN * 0.48 + tiBand * 0.52);
            cr = 186 + (242 - 186) * tit;
            cg = 128 + (194 - 128) * tit;
            cb = 52 + (104 - 52) * tit;
            if (v < 0.22) {
              var hood = clamp01((0.22 - v) / 0.22) * 0.42;
              cr += (120 - cr) * hood;
              cg += (86 - cg) * hood;
              cb += (48 - cb) * hood;
            }
          } else if (id === "iapetus") {
            var inoise = fbm2D(u, v, 10, 5, 3, seed);
            var side = u < 0.5 ? clamp01((0.5 - u) * 8) : clamp01((u - 0.5) * 8);
            var darkFace = u < 0.5;
            var br = darkFace ? 46 : 228;
            var bg = darkFace ? 36 : 224;
            var bb = darkFace ? 32 : 218;
            var ik = (1 - side) * 0.45 + inoise * 0.2;
            cr = br + (142 - br) * ik;
            cg = bg + (132 - bg) * ik;
            cb = bb + (122 - bb) * ik;
          } else if (id === "io") {
            var ioN = fbm2D(u, v, 10, 5, 4, seed);
            var ioV = fbm2D(u, v, 20, 10, 2, seed + 51);
            cr = 188 + (248 - 188) * ioN;
            cg = 94 + (226 - 94) * ioN;
            cb = 32 + (112 - 32) * ioN;
            if (ioV < 0.24) {
              cr = 48; cg = 34; cb = 26; // 活火山暗口
            } else if (ioV < 0.30) {
              cr = 204; cg = 72; cb = 34; // 硫磺火山喷发红环
            }
          } else if (id === "europa") {
            var euN = fbm2D(u, v, 8, 4, 3, seed);
            cr = 202 + (246 - 202) * euN;
            cg = 194 + (242 - 194) * euN;
            cb = 178 + (234 - 178) * euN;
            bumpVal = Math.round(126 + euN * 36);
          } else if (id === "enceladus") {
            var enN = fbm2D(u, v, 8, 4, 3, seed);
            cr = 208 + (252 - 208) * enN;
            cg = 228 + (254 - 228) * enN;
            cb = 248 + (255 - 248) * enN;
            // 南极冰蓝虎纹裂隙（Tiger Stripes）
            if (v > 0.76 && Math.sin(u * 48 + enN * 7) > 0.72) {
              cr = 108; cg = 186; cb = 244;
            }
          } else if (id === "triton") {
            // 海卫一粉白氮冰南极帽 + 哈密瓜地形（Cantaloupe Terrain）
            var trN = fbm2D(u, v, 12, 6, 4, seed);
            var trDimple = Math.sin(u * 90 + trN * 9) * Math.cos(v * 52 + trN * 7);
            if (v > 0.54 + (trN - 0.5) * 0.14) {
              cr = 228 + trN * 20; cg = 204 + trN * 22; cb = 208 + trN * 24;
            } else {
              var trt = clamp01(trN + trDimple * 0.12);
              cr = 148 + (208 - 148) * trt;
              cg = 142 + (192 - 142) * trt;
              cb = 152 + (186 - 152) * trt;
            }
            bumpVal = Math.round(clamp01(0.5 + trDimple * 0.25 + (trN - 0.5) * 0.4) * 255);
          } else {
            // 木卫三、木卫四、天卫五及火卫一/二高分辨地貌
            var gN = fbm2D(u, v, 10, 5, 4, seed);
            var gFine = fbm2D(u, v, 24, 12, 2, seed + 37);
            var gh = gN * 0.74 + gFine * 0.26;
            var gt = clamp01((gh - 0.18) / 0.65);
            cr = p2[0] + (p0[0] - p2[0]) * gt;
            cg = p2[1] + (p0[1] - p2[1]) * gt;
            cb = p2[2] + (p0[2] - p2[2]) * gt;
            bumpVal = Math.round(clamp01(gh) * 255);
          }

          dData[idx] = cr < 0 ? 0 : cr > 255 ? 255 : cr | 0;
          dData[idx + 1] = cg < 0 ? 0 : cg > 255 ? 255 : cg | 0;
          dData[idx + 2] = cb < 0 ? 0 : cb > 255 ? 255 : cb | 0;
          dData[idx + 3] = 255;

          if (needsBump) {
            bData[idx] = bumpVal;
            bData[idx + 1] = bumpVal;
            bData[idx + 2] = bumpVal;
            bData[idx + 3] = 255;
          }
        }
      }

      dCtx.putImageData(dImg, 0, 0);
      if (needsBump) bCtx.putImageData(bImg, 0, 0);

      // 叠加高精矢量陨石坑、辐射纹、冰壳双脊裂纹与高空卷云细节
      var rng = createRng(seed * 73);
      if (id === "mercury" || id === "moon" || id === "callisto" || id === "ganymede" || id === "mars") {
        var craterCount = id === "mars" ? 90 : id === "mercury" ? 165 : 135;
        for (var c = 0; c < craterCount; c++) {
          var cx = rng() * w;
          var cy = h * 0.06 + rng() * h * 0.88;
          var crR = (isPlanet ? 2.5 : 1.8) + Math.pow(rng(), 2.3) * (w * 0.04);

          dCtx.fillStyle = id === "callisto" && rng() > 0.72 ? "rgba(225, 232, 240, 0.34)" : "rgba(0, 0, 0, 0.24)";
          dCtx.beginPath();
          dCtx.arc(cx, cy, crR, 0, Math.PI * 2);
          dCtx.fill();

          dCtx.strokeStyle = "rgba(255, 255, 255, 0.20)";
          dCtx.lineWidth = Math.max(0.9, crR * 0.13);
          dCtx.beginPath();
          dCtx.arc(cx, cy, crR * 1.05, 0, Math.PI * 2);
          dCtx.stroke();

          // 水星与月球亮白辐射纹撞击坑（如第谷坑 / 柯伊伯坑）
          if ((id === "moon" || id === "mercury") && c < 6 && crR > w * 0.01) {
            dCtx.save();
            dCtx.strokeStyle = "rgba(240, 244, 250, 0.16)";
            dCtx.lineWidth = 1.4;
            for (var ray = 0; ray < 9; ray++) {
              var rAng = (ray / 9) * Math.PI * 2 + rng() * 0.3;
              var rLen = crR * (2.6 + rng() * 2.8);
              dCtx.beginPath();
              dCtx.moveTo(cx + Math.cos(rAng) * crR, cy + Math.sin(rAng) * crR);
              dCtx.lineTo(cx + Math.cos(rAng) * rLen, cy + Math.sin(rAng) * rLen);
              dCtx.stroke();
            }
            dCtx.restore();
          }

          if (needsBump) {
            bCtx.fillStyle = "rgba(32, 32, 32, 0.58)";
            bCtx.beginPath();
            bCtx.arc(cx, cy, crR * 0.84, 0, Math.PI * 2);
            bCtx.fill();
            bCtx.strokeStyle = "rgba(246, 246, 246, 0.68)";
            bCtx.lineWidth = Math.max(1.1, crR * 0.17);
            bCtx.beginPath();
            bCtx.arc(cx, cy, crR * 1.04, 0, Math.PI * 2);
            bCtx.stroke();
          }
        }
      } else if (id === "europa") {
        // 木卫二错综复杂的红褐色冰壳构造双脊裂纹（Lineae）
        for (var l = 0; l < 88; l++) {
          var sx = rng() * w;
          var sy = rng() * h;
          var ex = sx + (rng() - 0.5) * w * 0.58;
          var ey = sy + (rng() - 0.5) * h * 0.58;
          var mx = (sx + ex) / 2 + (rng() - 0.5) * 34;
          var my = (sy + ey) / 2 + (rng() - 0.5) * 34;

          dCtx.strokeStyle = l % 3 === 0 ? "rgba(136, 74, 44, 0.54)" : "rgba(164, 104, 72, 0.36)";
          dCtx.lineWidth = l % 4 === 0 ? 1.8 : 1.0;
          dCtx.beginPath();
          dCtx.moveTo(sx, sy);
          dCtx.quadraticCurveTo(mx, my, ex, ey);
          dCtx.stroke();

          if (needsBump) {
            bCtx.strokeStyle = "rgba(235, 235, 235, 0.45)";
            bCtx.lineWidth = 1.4;
            bCtx.beginPath();
            bCtx.moveTo(sx, sy);
            bCtx.quadraticCurveTo(mx, my, ex, ey);
            bCtx.stroke();
          }
        }
      } else if (id === "neptune") {
        // 海王星高空白色甲烷卷云带
        for (var nc = 0; nc < 44; nc++) {
          dCtx.fillStyle = "rgba(226, 242, 255, " + (0.14 + rng() * 0.28).toFixed(2) + ")";
          dCtx.beginPath();
          dCtx.ellipse(rng() * w, h * 0.14 + rng() * h * 0.72, 22 + rng() * 68, 1.8 + rng() * 3.8, 0, 0, Math.PI * 2);
          dCtx.fill();
        }
      }

      var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      var result = { map: new THREE.CanvasTexture(diffCanvas) };
      result.map.anisotropy = maxAniso;
      result.map.needsUpdate = true;
      if (needsBump) {
        result.bumpMap = new THREE.CanvasTexture(bCanvas);
        result.bumpMap.anisotropy = maxAniso;
        result.bumpMap.needsUpdate = true;
      }
      return result;
    }

    /* ---------------- 地球独立旋转云层贴图（1024×512 高清信风与气旋云带） ---------------- */
    function createEarthCloudTexture() {
      var w = 1024;
      var h = 512;
      var c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      var ctx = c.getContext("2d");
      var img = ctx.createImageData(w, h);
      var data = img.data;

      for (var y = 0; y < h; y++) {
        var v = y / h;
        // 热带辐合带（ITCZ）与中纬度西风带云量增强
        var latZone = 0.85 + 0.18 * Math.cos((v - 0.5) * Math.PI * 4.5);
        for (var x = 0; x < w; x++) {
          var u = x / w;
          var warp = (fbm2D(u, v, 8, 5, 3, 777) - 0.5) * 0.15;
          var n = fbm2D(u + warp, v + warp * 0.36, 12, 7, 4, 888) * latZone;
          var alpha = clamp01((n - 0.475) * 3.5);
          var idx = (y * w + x) * 4;
          data[idx] = 248;
          data[idx + 1] = 251;
          data[idx + 2] = 255;
          data[idx + 3] = (alpha * 218) | 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      var tex = new THREE.CanvasTexture(c);
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      return tex;
    }

    /* ---------------- 自定义 GLSL 着色器 1：太阳实时沸腾等离子体 + 临边昏暗 ---------------- */
    var sunUniforms = { uTime: { value: 0 } };
    function createSunShaderMaterial() {
      var vert = [
        "varying vec3 vNormal;",
        "varying vec3 vObjPos;",
        "varying vec3 vViewDir;",
        "void main() {",
        "  vObjPos = normalize(position);",
        "  vNormal = normalize(normalMatrix * normal);",
        "  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);",
        "  vViewDir = normalize(-mvPos.xyz);",
        "  gl_Position = projectionMatrix * mvPos;",
        "}"
      ].join("\n");

      var frag = [
        "uniform float uTime;",
        "varying vec3 vNormal;",
        "varying vec3 vObjPos;",
        "varying vec3 vViewDir;",
        "float hash(vec3 p) {",
        "  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));",
        "  p *= 17.0;",
        "  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));",
        "}",
        "float noise3(vec3 x) {",
        "  vec3 i = floor(x);",
        "  vec3 f = fract(x);",
        "  f = f * f * (3.0 - 2.0 * f);",
        "  return mix(",
        "    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),",
        "        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),",
        "    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),",
        "        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);",
        "}",
        "float fbm3(vec3 p) {",
        "  float v = 0.0;",
        "  float a = 0.5;",
        "  for (int i = 0; i < 4; i++) {",
        "    v += a * noise3(p);",
        "    p = p * 2.07 + vec3(0.14, -0.11, 0.19);",
        "    a *= 0.5;",
        "  }",
        "  return v;",
        "}",
        "void main() {",
        "  vec3 p = vObjPos * 5.6;",
        "  float t = uTime * 0.22;",
        "  float q = fbm3(p + vec3(t, -t * 0.6, t * 0.4));",
        "  float plasma = fbm3(p * 1.45 + vec3(q * 2.2) - vec3(t * 0.7, t * 0.5, -t * 0.3));",
        "  float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);",
        "  float limb = pow(ndv, 0.52);",
        "  vec3 colDark = vec3(0.76, 0.18, 0.02);",
        "  vec3 colMid  = vec3(1.0, 0.54, 0.12);",
        "  vec3 colHot  = vec3(1.0, 0.94, 0.68);",
        "  vec3 col = mix(colDark, colMid, smoothstep(0.22, 0.62, plasma));",
        "  col = mix(col, colHot, smoothstep(0.56, 0.88, plasma) * (0.65 + 0.35 * limb));",
        "  col *= (0.62 + 0.48 * limb);",
        "  float rim = pow(1.0 - ndv, 3.2);",
        "  col += vec3(1.0, 0.45, 0.1) * rim * 0.85;",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n");

      return new THREE.ShaderMaterial({
        uniforms: sunUniforms,
        vertexShader: vert,
        fragmentShader: frag
      });
    }

    /* ---------------- 自定义 GLSL 着色器 2：向阳面菲涅尔大气散射光晕 ---------------- */
    function createAtmosphereMesh(radius, hexColor, intensity, power) {
      var geo = new THREE.SphereGeometry(radius, 48, 34);
      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(hexColor) },
          uIntensity: { value: intensity },
          uPower: { value: power }
        },
        vertexShader: [
          "varying vec3 vWorldNormal;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vec4 wp = modelMatrix * vec4(position, 1.0);",
          "  vWorldPos = wp.xyz;",
          "  vWorldNormal = normalize(mat3(modelMatrix) * normal);",
          "  gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform vec3 uColor;",
          "uniform float uIntensity;",
          "uniform float uPower;",
          "varying vec3 vWorldNormal;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vec3 N = normalize(vWorldNormal);",
          "  vec3 V = normalize(cameraPosition - vWorldPos);",
          "  vec3 L = normalize(-vWorldPos);",
          "  float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), uPower);",
          "  float sunlit = smoothstep(-0.32, 0.58, dot(N, L));",
          "  float alpha = fresnel * (0.16 + 0.84 * sunlit) * uIntensity;",
          "  gl_FragColor = vec4(uColor, alpha);",
          "}"
        ].join("\n"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      return new THREE.Mesh(geo, mat);
    }

    /* ---------------- 太阳双层径向暖橙辉光 Sprite 贴图 ---------------- */
    function createGlowSpriteTexture(innerColor, midColor) {
      var size = 256;
      var c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      var ctx = c.getContext("2d");
      var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, innerColor);
      g.addColorStop(0.32, midColor);
      g.addColorStop(0.7, "rgba(255, 94, 26, 0.12)");
      g.addColorStop(1, "rgba(255, 94, 26, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
      var tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    /* ---------------- 自定义 GLSL 着色器 3：超精细 2048px 土星环 + 实时行星本影 ---------------- */
    var saturnRingUniforms = null;
    function createUltraSaturnRingTexture() {
      var w = 2048;
      var h = 16;
      var c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      var ctx = c.getContext("2d");
      var rng = createRng(40491);

      for (var x = 0; x < w; x++) {
        var t = x / w;
        var alpha = 0;
        var r = 232, g = 212, b = 170;

        if (t > 0.04 && t < 0.245) {
          // C 环（半透明暗冰尘环，含麦克斯韦环缝）
          var maxwell = t > 0.172 && t < 0.18 ? 0.12 : 1.0;
          alpha = (0.14 + 0.22 * ((t - 0.04) / 0.205)) * (0.72 + 0.28 * Math.sin(t * 420)) * maxwell;
          r = 186; g = 168; b = 140;
        } else if (t >= 0.245 && t < 0.578) {
          // B 环（最致密明亮冰晶主环，含高密度精细微环纹与冷暖微色差）
          var wave = 0.76 + 0.16 * Math.sin(t * 720) * Math.cos(t * 290) + 0.08 * Math.sin(t * 1650);
          var tint = 0.5 + 0.5 * Math.sin(t * 185);
          alpha = (0.74 + 0.22 * rng()) * wave;
          r = Math.round(238 + tint * 14);
          g = Math.round(218 + tint * 16);
          b = Math.round(174 + tint * 20);
        } else if (t >= 0.578 && t < 0.642) {
          // 卡西尼环缝（Cassini Division）
          alpha = 0.035;
          r = 38; g = 44; b = 60;
        } else if (t >= 0.642 && t < 0.915) {
          // A 环 + 恩克环缝（Encke Gap）+ 基勒环缝（Keeler Gap）
          var encke = t > 0.848 && t < 0.861 ? 0.06 : 1.0;
          var keeler = t > 0.902 && t < 0.908 ? 0.15 : 1.0;
          var aWave = 0.8 + 0.14 * Math.sin(t * 880) + 0.06 * Math.cos(t * 1900);
          alpha = 0.64 * aWave * encke * keeler * (1 - Math.max(0, (t - 0.88) / 0.045));
          r = 224; g = 206; b = 170;
        } else if (t >= 0.942 && t < 0.958) {
          // 外缘纤细 F 环
          var fProfile = Math.sin(((t - 0.942) / 0.016) * Math.PI);
          alpha = 0.34 * fProfile;
          r = 236; g = 226; b = 204;
        }

        ctx.fillStyle = "rgba(" + r + "," + g + "," + b + "," + clamp01(alpha).toFixed(3) + ")";
        ctx.fillRect(x, 0, 1, h);
      }
      var tex = new THREE.CanvasTexture(c);
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      return tex;
    }

    function createSaturnRingMesh(planetRadius, tiltRad) {
      var innerR = planetRadius * 1.3;
      var outerR = planetRadius * 2.42;
      var ringGeo = new THREE.RingGeometry(innerR, outerR, 160, 1);
      var posAttr = ringGeo.attributes.position;
      var uvAttr = ringGeo.attributes.uv;
      var v3 = new THREE.Vector3();
      for (var ri = 0; ri < posAttr.count; ri++) {
        v3.fromBufferAttribute(posAttr, ri);
        var u = (v3.length() - innerR) / (outerR - innerR);
        uvAttr.setXY(ri, u, 0.5);
      }

      saturnRingUniforms = {
        uMap: { value: createUltraSaturnRingTexture() },
        uPlanetPos: { value: new THREE.Vector3() },
        uPlanetRadius: { value: planetRadius * 0.985 }
      };

      var ringMat = new THREE.ShaderMaterial({
        uniforms: saturnRingUniforms,
        vertexShader: [
          "varying vec2 vUv;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vUv = uv;",
          "  vec4 wp = modelMatrix * vec4(position, 1.0);",
          "  vWorldPos = wp.xyz;",
          "  gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ].join("\n"),
        fragmentShader: [
          "uniform sampler2D uMap;",
          "uniform vec3 uPlanetPos;",
          "uniform float uPlanetRadius;",
          "varying vec2 vUv;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vec4 texel = texture2D(uMap, vUv);",
          "  if (texel.a < 0.015) discard;",
          "  // 分析计算土星球体沿日心方向投射到光环上的真实本影",
          "  vec3 toSun = normalize(-vWorldPos);",
          "  vec3 rel = uPlanetPos - vWorldPos;",
          "  float proj = dot(rel, toSun);",
          "  float shadow = 1.0;",
          "  if (proj > 0.0) {",
          "    float perpSq = dot(rel, rel) - proj * proj;",
          "    float perp = sqrt(max(perpSq, 0.0));",
          "    shadow = mix(0.14, 1.0, smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.04, perp));",
          "  }",
          "  vec3 litColor = texel.rgb * (0.95 * shadow + 0.05);",
          "  gl_FragColor = vec4(litColor, texel.a * 0.95);",
          "}"
        ].join("\n"),
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false
      });

      var ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.rotation.y = tiltRad;
      return ringMesh;
    }

    /* ---------------- 轨道细线与 45° 渐变发光尾迹 ---------------- */
    var orbitLinesGroup = new THREE.Group();
    scene.add(orbitLinesGroup);
    var planetOrbitMats = {}; // id -> LineBasicMaterial
    var planetTrails = [];

    function createOrbitLine(radius, opacity, parentGroup) {
      var segments = radius > 30 ? 180 : 108;
      var pts = [];
      for (var i = 0; i <= segments; i++) {
        var ang = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(ang) * radius, 0, Math.sin(ang) * radius));
      }
      var geo = new THREE.BufferGeometry().setFromPoints(pts);
      var mat = new THREE.LineBasicMaterial({
        color: 0x8cb9ff,
        transparent: true,
        opacity: opacity
      });
      var line = new THREE.Line(geo, mat);
      (parentGroup || orbitLinesGroup).add(line);
      return line;
    }

    function createPlanetTrail(radius, hexColor) {
      var segs = 36;
      var arcSpan = THREE.MathUtils.degToRad(44);
      var positions = new Float32Array((segs + 1) * 3);
      var colors = new Float32Array((segs + 1) * 3);
      var col = new THREE.Color(hexColor).lerp(new THREE.Color(0x5cc8ff), 0.45);

      for (var i = 0; i <= segs; i++) {
        var frac = i / segs; // 0 尾端淡出 -> 1 紧贴行星最亮
        var a = -arcSpan * (1 - frac);
        positions[i * 3] = Math.cos(a) * radius;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = Math.sin(a) * radius;

        var fade = Math.pow(frac, 2.2) * 0.72;
        colors[i * 3] = col.r * fade;
        colors[i * 3 + 1] = col.g * fade;
        colors[i * 3 + 2] = col.b * fade;
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      var mat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      var line = new THREE.Line(geo, mat);
      orbitLinesGroup.add(line);
      return line;
    }

    /* ---------------- 主小行星带（1,800 颗多色调 InstancedMesh） ---------------- */
    function createAsteroidBelt() {
      var count = 1800;
      var geo = new THREE.DodecahedronGeometry(1, 0);
      var mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.08
      });
      var inst = new THREE.InstancedMesh(geo, mat, count);
      var dummy = new THREE.Object3D();
      var rockColor = new THREE.Color();
      var rng = createRng(991042);
      var rockPalette = [0x9c9488, 0x7c756c, 0x625d58, 0xa8927c, 0x868c94];

      for (var i = 0; i < count; i++) {
        var angle = rng() * Math.PI * 2;
        var radius = 32.3 + rng() * 5.8;
        var y = (rng() - 0.5) * 2.2;
        dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
        var sx = 0.065 + rng() * 0.21;
        dummy.scale.set(sx, sx * (0.6 + rng() * 0.65), sx * (0.6 + rng() * 0.65));
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);

        rockColor.setHex(rockPalette[Math.floor(rng() * rockPalette.length)]);
        rockColor.multiplyScalar(0.75 + rng() * 0.4);
        inst.setColorAt(i, rockColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      scene.add(inst);
      return inst;
    }

    /* ---------------- 知名哈雷彗星（1P/Halley）正式 3D 模型（双瓣彗核 + 逆行大偏心轨道 + 反日双彗尾 + 可点击聚焦） ---------------- */
    function createHalleyComet() {
      var halleyData = DATA.getCometById ? DATA.getCometById("halley") : null;
      var cometPlane = new THREE.Group();
      // 倾斜轨道平面，直观体现哈雷彗星高倾角逆行特征
      cometPlane.rotation.x = THREE.MathUtils.degToRad(22);
      cometPlane.rotation.z = THREE.MathUtils.degToRad(-15);
      scene.add(cometPlane);

      var a = 48;
      var e = 0.68;
      var b = a * Math.sqrt(1 - e * e);
      var cFocal = a * e;

      // 哈雷彗星偏心椭圆轨道线
      var cPts = [];
      for (var i = 0; i <= 160; i++) {
        var ang = (i / 160) * Math.PI * 2;
        cPts.push(new THREE.Vector3(Math.cos(ang) * a - cFocal, 0, Math.sin(ang) * b));
      }
      var cOrbitMat = new THREE.LineBasicMaterial({ color: 0x7be3ff, transparent: true, opacity: 0.22 });
      var cOrbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(cPts), cOrbitMat);
      cometPlane.add(cOrbit);
      planetOrbitMats.halley = cOrbitMat;

      var anchorGroup = new THREE.Group();
      cometPlane.add(anchorGroup);

      // 不规则花生/双瓣暗碳质彗核（约 15×8×8 km 比例雕塑）
      var nucGeo = new THREE.IcosahedronGeometry(0.42, 2);
      var nPos = nucGeo.attributes.position;
      var vTmp = new THREE.Vector3();
      for (var vi = 0; vi < nPos.count; vi++) {
        vTmp.fromBufferAttribute(nPos, vi);
        var nx = vTmp.x;
        var ny = vTmp.y;
        var nz = vTmp.z;
        // 双瓣花生状拉伸 + 凹凸坑洼
        var pinch = 0.72 + 0.34 * Math.abs(nx / 0.42);
        var rough = 1 + 0.14 * Math.sin(nx * 14 + ny * 9) * Math.cos(nz * 11);
        vTmp.set(nx * 1.52 * rough, ny * 0.78 * pinch * rough, nz * 0.82 * pinch * rough);
        nPos.setXYZ(vi, vTmp.x, vTmp.y, vTmp.z);
      }
      nucGeo.computeVertexNormals();

      var nucCanvas = document.createElement("canvas");
      nucCanvas.width = 512;
      nucCanvas.height = 256;
      var nCtx = nucCanvas.getContext("2d");
      nCtx.fillStyle = "#262a34";
      nCtx.fillRect(0, 0, 512, 256);
      var nRng = createRng(19862061);
      for (var k = 0; k < 220; k++) {
        nCtx.fillStyle = nRng() > 0.78 ? "rgba(182, 240, 255, 0.54)" : "rgba(12, 15, 22, 0.66)";
        nCtx.beginPath();
        nCtx.arc(nRng() * 512, nRng() * 256, 2.5 + nRng() * 14, 0, Math.PI * 2);
        nCtx.fill();
      }
      var nucTex = new THREE.CanvasTexture(nucCanvas);
      nucTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      nucTex.needsUpdate = true;

      var nucleusMesh = new THREE.Mesh(
        nucGeo,
        new THREE.MeshStandardMaterial({
          map: nucTex,
          roughness: 0.94,
          metalness: 0.06,
          emissive: new THREE.Color(0x18384a),
          emissiveIntensity: 0.35
        })
      );
      nucleusMesh.userData.bodyId = "halley";
      anchorGroup.add(nucleusMesh);

      // 扩大透明点击热区，便于在深空中一键选中哈雷彗星
      var hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 14, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitMesh.userData.bodyId = "halley";
      anchorGroup.add(hitMesh);
      clickableMeshes.push(nucleusMesh, hitMesh);

      // 双层明亮冰晶彗发（Coma）
      var comaInner = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTexture("rgba(245, 253, 255, 0.96)", "rgba(123, 227, 255, 0.58)"),
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false
        })
      );
      comaInner.scale.set(2.3, 2.3, 1);
      anchorGroup.add(comaInner);

      var comaOuter = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTexture("rgba(123, 227, 255, 0.42)", "rgba(72, 168, 255, 0.18)"),
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false
        })
      );
      comaOuter.scale.set(4.4, 4.4, 1);
      anchorGroup.add(comaOuter);

      // 独立彗尾朝向容器（每帧精准指向背离太阳方向）
      var tailGroup = new THREE.Group();
      anchorGroup.add(tailGroup);

      // 程序化柔和渐隐彗尾贴图（两端透明过渡，彻底消除锥体硬切边）
      function createCometTailTexture(hexCss) {
        var tc = document.createElement("canvas");
        tc.width = 16;
        tc.height = 128;
        var tctx = tc.getContext("2d");
        var tg = tctx.createLinearGradient(0, 0, 0, 128);
        tg.addColorStop(0.0, "rgba(255,255,255,0)");
        tg.addColorStop(0.28, hexCss);
        tg.addColorStop(0.84, hexCss);
        tg.addColorStop(1.0, "rgba(255,255,255,0)");
        tctx.fillStyle = tg;
        tctx.fillRect(0, 0, 16, 128);
        var tex = new THREE.CanvasTexture(tc);
        tex.needsUpdate = true;
        return tex;
      }

      // 1) 笔直冷青色等离子体离子尾（32 边平滑圆锥 + 两端柔化）
      var ionGeo = new THREE.ConeGeometry(0.46, 10.5, 32, 1, true);
      ionGeo.translate(0, 5.25, 0);
      ionGeo.rotateX(Math.PI / 2);
      var ionMat = new THREE.MeshBasicMaterial({
        map: createCometTailTexture("rgba(110, 214, 255, 0.92)"),
        color: 0x7be3ff,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      var ionTail = new THREE.Mesh(ionGeo, ionMat);
      tailGroup.add(ionTail);

      // 2) 稍宽微偏暖白色尘埃尾（32 边平滑柔化）
      var dustGeo = new THREE.ConeGeometry(0.92, 7.2, 32, 1, true);
      dustGeo.translate(0, 3.6, 0);
      dustGeo.rotateX(Math.PI / 2);
      var dustMat = new THREE.MeshBasicMaterial({
        map: createCometTailTexture("rgba(255, 236, 204, 0.78)"),
        color: 0xffe9c8,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      var dustTail = new THREE.Mesh(dustGeo, dustMat);
      dustTail.rotation.y = 0.16;
      tailGroup.add(dustTail);

      // 3) 彗尾微光碎冰尘埃粒子流
      var pCount = 110;
      var pPos = new Float32Array(pCount * 3);
      for (var pi = 0; pi < pCount; pi++) {
        var dist = Math.pow(nRng(), 1.4) * 8.6;
        var spread = 0.12 + dist * 0.11;
        pPos[pi * 3] = (nRng() - 0.5) * spread * 2 + dist * 0.08;
        pPos[pi * 3 + 1] = (nRng() - 0.5) * spread * 1.4;
        pPos[pi * 3 + 2] = dist;
      }
      var pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      var pMat = new THREE.PointsMaterial({
        color: 0xcff4ff,
        size: 0.24,
        map: createSoftStarTexture(),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      tailGroup.add(new THREE.Points(pGeo, pMat));

      var cometWorld = new THREE.Vector3();
      var awayTarget = new THREE.Vector3();
      var cometAngle = 1.05;

      function updatePosition(dtStep) {
        // 逆行公转（角速度为负，与八大行星公转方向相反）
        cometAngle -= dtStep * 0.135;
        var px = Math.cos(cometAngle) * a - cFocal;
        var pz = Math.sin(cometAngle) * b;
        anchorGroup.position.set(px, 0, pz);

        if (dtStep > 0) {
          nucleusMesh.rotation.x += dtStep * 0.65;
          nucleusMesh.rotation.y += dtStep * 0.92;
        }

        anchorGroup.getWorldPosition(cometWorld);
        var sunDist = cometWorld.length();
        var intensity = clamp01(1.38 - sunDist / 78);
        var tailLen = 0.45 + intensity * 1.25;
        ionTail.scale.set(1, 1, tailLen);
        dustTail.scale.set(1, 1, tailLen * 0.92);
        ionMat.opacity = 0.1 + intensity * 0.28;
        dustMat.opacity = 0.05 + intensity * 0.16;
        pMat.opacity = 0.22 + intensity * 0.55;

        awayTarget.copy(cometWorld).multiplyScalar(2.0);
        tailGroup.lookAt(awayTarget);
      }

      updatePosition(0);

      // 注册为一级可聚焦互动天体
      if (halleyData) {
        registry.halley = {
          data: halleyData,
          type: "comet",
          anchor: anchorGroup,
          mesh: nucleusMesh,
          labelEl: createLabelElement(halleyData, false),
          angle: cometAngle,
          orbitRadius: 0, // 由自身偏心椭圆轨道更新
          orbitSpeed: 0,
          rotationSpeed: 0,
          radius: 0.95,
          parentId: null
        };
      }

      return {
        orbitLine: cOrbit,
        update: updatePosition
      };
    }

    /* ---------------- 地球专属 3D 地理与天文教具叠加层（地轴 + 赤道 + 回归线 + 黄道面 + 实时太阳直射点） ---------------- */
    var earthGeoOverlay = null;
    var earthEclipticRing = null;
    var earthSubsolarBeacon = null;
    var earthSubsolarBeam = null;
    var earthTiltGroupRef = null;
    var earthNightMesh = null;
    var earthNorthPoleWorld = new THREE.Vector3();
    var earthWorldPosTmp = new THREE.Vector3();
    var earthSunDirTmp = new THREE.Vector3();
    var liveSubsolarLatDeg = 0;

    function buildEarthGeoOverlay(bodyAnchor, tiltGroup, radius) {
      var overlay = new THREE.Group();

      // 1) 地轴（穿越南北两极，倾角 23°26′）
      var axisHalf = radius * 1.68;
      var axisGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -axisHalf, 0),
        new THREE.Vector3(0, axisHalf, 0)
      ]);
      var axisLine = new THREE.Line(
        axisGeo,
        new THREE.LineBasicMaterial({ color: 0x8be4ff, transparent: true, opacity: 0.85 })
      );
      overlay.add(axisLine);

      // 北极星向端点（北极亮青 / 南极淡蓝）
      var northCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x5cc8ff })
      );
      northCap.position.y = axisHalf;
      overlay.add(northCap);

      var southCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x9aaeff })
      );
      southCap.position.y = -axisHalf;
      overlay.add(southCap);

      // 辅助画纬线圈函数
      function makeLatCircle(latDeg, hex, opacity) {
        var rad = THREE.MathUtils.degToRad(latDeg);
        var rLat = radius * 1.045 * Math.cos(rad);
        var yLat = radius * 1.045 * Math.sin(rad);
        var pts = [];
        for (var i = 0; i <= 96; i++) {
          var a = (i / 96) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * rLat, yLat, Math.sin(a) * rLat));
        }
        return new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: opacity })
        );
      }

      // 2) 赤道（0° 青蓝）与南北回归线（23°26′N / S 暖金）
      overlay.add(makeLatCircle(0, 0x5cc8ff, 0.78));
      overlay.add(makeLatCircle(23.433, 0xffc66d, 0.56));
      overlay.add(makeLatCircle(-23.433, 0xffc66d, 0.56));

      tiltGroup.add(overlay);
      earthGeoOverlay = overlay;

      // 3) 水平黄道面参考环（固定于公转水平 XZ 平面，与赤道构成 23°26′ 黄赤交角）
      var ecGeo = new THREE.RingGeometry(radius * 1.32, radius * 1.98, 96);
      ecGeo.rotateX(-Math.PI / 2);
      var ecMat = new THREE.MeshBasicMaterial({
        color: 0xffb84d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.14,
        depthWrite: false
      });
      var ecRing = new THREE.Mesh(ecGeo, ecMat);
      var ecBorderPts = [];
      for (var e = 0; e <= 96; e++) {
        var ea = (e / 96) * Math.PI * 2;
        ecBorderPts.push(new THREE.Vector3(Math.cos(ea) * radius * 1.98, 0, Math.sin(ea) * radius * 1.98));
      }
      ecRing.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ecBorderPts),
          new THREE.LineBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.52 })
        )
      );
      bodyAnchor.add(ecRing);
      earthEclipticRing = ecRing;

      // 4) 实时太阳直射点信标与入射太阳光线
      var beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xffe484 })
      );
      var beaconHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createGlowSpriteTexture("rgba(255, 240, 175, 0.95)", "rgba(255, 157, 59, 0.55)"),
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false
        })
      );
      beaconHalo.scale.set(0.55, 0.55, 1);
      beacon.add(beaconHalo);
      bodyAnchor.add(beacon);
      earthSubsolarBeacon = beacon;

      var beamGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1, 0, 0)
      ]);
      var beamLine = new THREE.Line(
        beamGeo,
        new THREE.LineBasicMaterial({ color: 0xffd26e, transparent: true, opacity: 0.78 })
      );
      bodyAnchor.add(beamLine);
      earthSubsolarBeam = beamLine;

      // 默认在全景视角隐藏，聚焦地球或拉近地球时自动平滑显现
      overlay.visible = false;
      ecRing.visible = false;
      beacon.visible = false;
      beamLine.visible = false;
    }

    function formatLatDegMin(deg) {
      var abs = Math.abs(deg);
      var d = Math.floor(abs);
      var m = Math.round((abs - d) * 60);
      if (m === 60) {
        d += 1;
        m = 0;
      }
      var hemi = deg > 0.05 ? "北纬 " : deg < -0.05 ? "南纬 " : "赤道 ";
      return hemi + d + "°" + (m < 10 ? "0" : "") + m + "′";
    }

    /* ---------------- 构建深空背景、小行星带与天体对象池 ---------------- */
    var skyGroup = createDeepSpaceSky();
    var asteroidBeltMesh = createAsteroidBelt();

    var labelsLayer = document.getElementById("labels-layer");
    var clickableMeshes = [];
    var registry = {};
    var moonOrbitLines = [];
    var earthCloudMesh = null;
    var sunSprites = [];

    function createLabelElement(item, isMoon) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "body-label" + (isMoon ? " body-label--moon" : "");
      btn.setAttribute("data-body-id", item.id);
      btn.innerHTML =
        '<span class="body-label-dot" style="background:' +
        item.color +
        '"></span><span>' +
        item.name +
        "</span>";
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        focusOnBody(item.id);
      });
      btn.addEventListener("mouseenter", function () {
        state.hoveredId = item.id;
      });
      btn.addEventListener("mouseleave", function () {
        if (state.hoveredId === item.id) state.hoveredId = null;
      });
      labelsLayer.appendChild(btn);
      return btn;
    }

    var cometObj = createHalleyComet();

    var initialAngles = {
      mercury: 0.4,
      venus: 2.1,
      earth: 3.7,
      mars: 5.2,
      jupiter: 1.05,
      saturn: 2.75,
      uranus: 4.45,
      neptune: 5.85
    };

    var atmosphereConfigs = {
      earth: { color: "#5cc8ff", intensity: 0.95, power: 2.8, scale: 1.07 },
      venus: { color: "#ffd280", intensity: 0.72, power: 3.0, scale: 1.06 },
      mars: { color: "#ff8c66", intensity: 0.42, power: 3.2, scale: 1.055 },
      jupiter: { color: "#f0c896", intensity: 0.34, power: 3.4, scale: 1.04 },
      saturn: { color: "#f4dca0", intensity: 0.32, power: 3.4, scale: 1.04 },
      uranus: { color: "#8eeef7", intensity: 0.56, power: 2.9, scale: 1.055 },
      neptune: { color: "#5c92ff", intensity: 0.65, power: 2.8, scale: 1.055 }
    };

    // 1. 构建太阳与八大行星
    DATA.bodies.forEach(function (body) {
      var segW = body.id === "earth" ? 96 : 72;
      var segH = body.id === "earth" ? 64 : 48;
      var geo = new THREE.SphereGeometry(body.scene.radius, segW, segH);
      var mat;

      if (body.id === "sun") {
        mat = createSunShaderMaterial();
      } else {
        var maps = generatePlanetMaps(body);
        var stdOpts = {
          map: maps.map,
          roughness: body.id === "earth" ? 0.92 : body.id === "jupiter" || body.id === "saturn" ? 0.78 : 0.84,
          metalness: body.id === "earth" ? 0.08 : 0.04
        };
        if (maps.bumpMap) {
          stdOpts.bumpMap = maps.bumpMap;
          stdOpts.bumpScale =
            body.id === "mars"
              ? 0.058
              : body.id === "earth"
                ? 0.054
                : body.id === "mercury"
                  ? 0.048
                  : body.id === "jupiter" || body.id === "saturn" || body.id === "venus"
                    ? 0.016
                    : 0.04;
        }
        if (maps.roughnessMap) {
          stdOpts.roughnessMap = maps.roughnessMap;
        }
        mat = new THREE.MeshStandardMaterial(stdOpts);
      }

      var mesh = new THREE.Mesh(geo, mat);
      mesh.userData.bodyId = body.id;

      var bodyAnchor = new THREE.Group();
      var tiltRad = THREE.MathUtils.degToRad(body.scene.tiltDeg || 0);

      if (body.id === "earth") {
        // 地球采用独立地轴倾角容器（23°26′），初相位朝向东亚/中国/台湾岛向阳面
        var earthTiltGroup = new THREE.Group();
        earthTiltGroup.rotation.z = THREE.MathUtils.degToRad(23.433);
        mesh.rotation.y = 2.62;
        earthTiltGroup.add(mesh);
        bodyAnchor.add(earthTiltGroup);
        earthTiltGroupRef = earthTiltGroup;

        // 地球夜半球城市灯光层（与地表同步自转）
        if (maps && maps.nightMap) {
          earthNightMesh = createEarthNightLightsMesh(body.scene.radius, maps.nightMap);
          earthNightMesh.rotation.y = mesh.rotation.y;
          earthTiltGroup.add(earthNightMesh);
        }

        // 地球轻盈独立旋转云层球体（保留清晰海陆与岛屿轮廓）
        var cloudGeo = new THREE.SphereGeometry(body.scene.radius * 1.02, 84, 56);
        var cloudMat = new THREE.MeshStandardMaterial({
          map: createEarthCloudTexture(),
          transparent: true,
          opacity: 0.52,
          roughness: 0.95,
          depthWrite: false
        });
        earthCloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
        earthTiltGroup.add(earthCloudMesh);

        // 地轴、南北极、赤道、回归线、黄道面与实时太阳直射点 3D 教具层
        buildEarthGeoOverlay(bodyAnchor, earthTiltGroup, body.scene.radius);
      } else {
        mesh.rotation.z = tiltRad;
        bodyAnchor.add(mesh);
      }

      // 扩大透明点击热区
      if (body.scene.radius < 1.8) {
        var hitGeo = new THREE.SphereGeometry(Math.max(body.scene.radius * 1.9, 1.8), 16, 12);
        var hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        var hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.userData.bodyId = body.id;
        bodyAnchor.add(hitMesh);
        clickableMeshes.push(hitMesh);
      }
      clickableMeshes.push(mesh);

      // 太阳双层暖橙呼吸辉光
      if (body.id === "sun") {
        var innerGlowTex = createGlowSpriteTexture(
          "rgba(255, 232, 168, 0.94)",
          "rgba(255, 157, 59, 0.56)"
        );
        var innerSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: innerGlowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
          })
        );
        innerSprite.scale.set(22, 22, 1);
        bodyAnchor.add(innerSprite);
        sunSprites.push({ sprite: innerSprite, base: 22.5, amp: 0.9, speed: 1.4 });

        var outerGlowTex = createGlowSpriteTexture(
          "rgba(255, 157, 59, 0.52)",
          "rgba(255, 94, 26, 0.30)"
        );
        var outerSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: outerGlowTex,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false
          })
        );
        outerSprite.scale.set(37, 37, 1);
        bodyAnchor.add(outerSprite);
        sunSprites.push({ sprite: outerSprite, base: 37.5, amp: 1.8, speed: 0.9 });
      }

      // 向阳面菲涅尔大气散射壳
      if (atmosphereConfigs[body.id]) {
        var ac = atmosphereConfigs[body.id];
        bodyAnchor.add(createAtmosphereMesh(body.scene.radius * ac.scale, ac.color, ac.intensity, ac.power));
      }

      // 土星超精细光环（含实时行星本影着色器）
      if (body.hasRing) {
        bodyAnchor.add(createSaturnRingMesh(body.scene.radius, tiltRad));
      }

      // 天王星纤细竖向淡环
      if (body.id === "uranus") {
        var uRingGeo = new THREE.RingGeometry(body.scene.radius * 1.42, body.scene.radius * 1.72, 64);
        var uRingMat = new THREE.MeshBasicMaterial({
          color: 0x9ce7f5,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.22,
          depthWrite: false
        });
        var uRing = new THREE.Mesh(uRingGeo, uRingMat);
        uRing.rotation.y = Math.PI / 2;
        bodyAnchor.add(uRing);
      }

      scene.add(bodyAnchor);

      var trailLine = null;
      if (body.scene.orbitRadius > 0) {
        var oLine = createOrbitLine(body.scene.orbitRadius, 0.18, orbitLinesGroup);
        planetOrbitMats[body.id] = oLine.material;
        trailLine = createPlanetTrail(body.scene.orbitRadius, body.color);
        planetTrails.push(trailLine);
      }

      var ang = initialAngles[body.id] || 0;
      if (body.scene.orbitRadius > 0) {
        bodyAnchor.position.set(
          Math.cos(ang) * body.scene.orbitRadius,
          0,
          Math.sin(ang) * body.scene.orbitRadius
        );
        if (trailLine) trailLine.rotation.y = -ang;
      }

      registry[body.id] = {
        data: body,
        type: "body",
        anchor: bodyAnchor,
        mesh: mesh,
        trail: trailLine,
        labelEl: createLabelElement(body, false),
        angle: ang,
        orbitRadius: body.scene.orbitRadius,
        orbitSpeed: body.scene.orbitSpeed,
        rotationSpeed: body.scene.rotationSpeed,
        radius: body.scene.radius,
        parentId: null
      };
    });

    // 2. 构建 12 颗真实命名卫星
    DATA.moons.forEach(function (moon) {
      var parentEntry = registry[moon.parentId];
      if (!parentEntry) return;

      var maps = generatePlanetMaps(moon);
      var geo = new THREE.SphereGeometry(moon.scene.radius, 40, 28);
      var matOpts = {
        map: maps.map,
        roughness: 0.88,
        metalness: 0.04
      };
      if (maps.bumpMap) {
        matOpts.bumpMap = maps.bumpMap;
        matOpts.bumpScale = 0.03;
      }
      var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(matOpts));
      mesh.userData.bodyId = moon.id;

      var moonAnchor = new THREE.Group();
      moonAnchor.add(mesh);

      // 土卫六浓密橙金大气散射光晕
      if (moon.id === "titan") {
        moonAnchor.add(createAtmosphereMesh(moon.scene.radius * 1.12, "#f5be66", 0.72, 2.5));
      }

      var hitGeo = new THREE.SphereGeometry(Math.max(moon.scene.radius * 2.6, 0.65), 12, 10);
      var hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      var hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.bodyId = moon.id;
      moonAnchor.add(hitMesh);

      clickableMeshes.push(mesh, hitMesh);

      var mLine = createOrbitLine(moon.scene.orbitRadius, 0.14, parentEntry.anchor);
      moonOrbitLines.push(mLine);

      var ang = moon.scene.phase || 0;
      moonAnchor.position.set(
        Math.cos(ang) * moon.scene.orbitRadius,
        0,
        Math.sin(ang) * moon.scene.orbitRadius
      );
      parentEntry.anchor.add(moonAnchor);

      registry[moon.id] = {
        data: moon,
        type: "moon",
        anchor: moonAnchor,
        mesh: mesh,
        labelEl: createLabelElement(moon, true),
        angle: ang,
        orbitRadius: moon.scene.orbitRadius,
        orbitSpeed: moon.scene.orbitSpeed,
        rotationSpeed: 0.015,
        radius: moon.scene.radius,
        parentId: moon.parentId
      };
    });

    /* ---------------- 全局状态机与丝滑阻尼运镜变量 ---------------- */
    var state = {
      isPaused: false,
      targetSpeed: 1.0,
      currentSpeed: 1.0,
      lastNonZeroSpeed: 1.0,
      showGuides: true,
      selectedId: null,
      hoveredId: null,
      followMode: false,
      autoCruise: false,
      panelOpen: false
    };

    var camAnim = {
      active: true, // 开场 1.5s 航拍推进
      startTime: performance.now(),
      duration: 1550,
      fromPos: INTRO_CAM_POS.clone(),
      fromTarget: DEFAULT_TARGET.clone(),
      toPos: DEFAULT_CAM_POS.clone(),
      toTarget: DEFAULT_TARGET.clone(),
      trackId: null,
      offsetDir: new THREE.Vector3(),
      viewDistance: 12,
      arcLift: 0
    };

    var currentFrameOffsetX = 0;
    var prevTrackedWorldPos = new THREE.Vector3();
    var hasPrevTracked = false;
    var tempWorldPos = new THREE.Vector3();
    var saturnWorldPos = new THREE.Vector3();

    // 用户一旦主动拖拽或缩放，立刻交还控制权，不与鼠标对抗
    controls.addEventListener("start", function () {
      camAnim.active = false;
    });

    /* ---------------- DOM 引用与星际原声引擎绑定 ---------------- */
    var btnPlayPause = document.getElementById("btn-play-pause");
    var iconPlayPause = document.getElementById("icon-play-pause");
    var labelPlayPause = document.getElementById("label-play-pause");
    var btnResetView = document.getElementById("btn-reset-view");
    var btnToggleGuides = document.getElementById("btn-toggle-guides");
    var btnFollowMode = document.getElementById("btn-follow-mode");
    var labelFollowMode = document.getElementById("label-follow-mode");
    var speedSlider = document.getElementById("speed-slider");
    var speedReadout = document.getElementById("speed-readout");
    var toastEl = document.getElementById("home-toast");

    var panelEl = document.getElementById("body-info-panel");
    var btnClosePanel = document.getElementById("btn-close-panel");
    var panelNameZh = document.getElementById("panel-name-zh");
    var panelNameEn = document.getElementById("panel-name-en");
    var panelBadge = document.getElementById("panel-badge");
    var panelCanvas = document.getElementById("panel-sphere-canvas");
    var panelStatsGrid = document.getElementById("panel-stats-grid");
    var panelSummary = document.getElementById("panel-summary");
    var panelRelatedBlock = document.getElementById("panel-related-block");
    var panelRelatedTitle = document.getElementById("panel-related-title");
    var panelChips = document.getElementById("panel-chips");
    var panelDetailLink = document.getElementById("panel-detail-link");

    var bgmEngine = createSpaceMusicEngine();
    var btnBgm = document.getElementById("btn-bgm-toggle");
    var labelBgm = document.getElementById("bgm-toggle-label");

    var toastTimer = null;
    function showToast(text) {
      if (!toastEl) return;
      toastEl.textContent = text;
      toastEl.classList.add("is-visible");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove("is-visible");
      }, 2100);
    }

    function toggleBgm() {
      var playing = bgmEngine.toggle();
      if (btnBgm) {
        btnBgm.classList.toggle("is-playing", playing);
        btnBgm.setAttribute("aria-pressed", playing ? "true" : "false");
      }
      if (labelBgm) {
        labelBgm.textContent = playing ? "星际原声：开" : "星际原声：关";
      }
      showToast(playing ? "♫ 已开启《星际迷航》风格交响主题原声" : "已关闭星际主题原声");
    }

    if (btnBgm) {
      btnBgm.addEventListener("click", toggleBgm);
    }

    global.addEventListener("beforeunload", function () {
      bgmEngine.stop();
    });

    /* ---------------- 折叠式天体快选菜单（支持键盘 0–8） ---------------- */
    var quickJumpWrap = document.getElementById("quick-jump-wrap");
    var btnQuickJump = document.getElementById("btn-quick-jump");
    var quickPlanetsEl = document.getElementById("quick-jump-planets");
    var quickMoonsEl = document.getElementById("quick-jump-moons");

    function initQuickJumpMenu() {
      if (!quickPlanetsEl || !quickMoonsEl) return;

      quickPlanetsEl.innerHTML = DATA.bodies
        .map(function (b, idx) {
          return (
            '<button type="button" class="quick-jump-item" data-jump-id="' + b.id + '">' +
            '  <span class="quick-jump-dot" style="background:' + b.color + '"></span>' +
            "  <span>" + b.name + "</span>" +
            '  <span class="quick-jump-key">' + idx + "</span>" +
            "</button>"
          );
        })
        .join("");

      var featuredExtraIds = ["halley", "moon", "europa", "titan", "enceladus"];
      quickMoonsEl.innerHTML = featuredExtraIds
        .map(function (eid) {
          var item = DATA.getAnyById(eid);
          if (!item) return "";
          var keyHint = eid === "halley" ? '<span class="quick-jump-key">9</span>' : "";
          return (
            '<button type="button" class="quick-jump-item" data-jump-id="' + item.id + '">' +
            '  <span class="quick-jump-dot" style="background:' + item.color + '"></span>' +
            "  <span>" + item.name + "</span>" +
            keyHint +
            "</button>"
          );
        })
        .join("");

      function handleJumpClick(e) {
        var btn = e.target.closest("button[data-jump-id]");
        if (!btn) return;
        focusOnBody(btn.getAttribute("data-jump-id"));
        if (quickJumpWrap) quickJumpWrap.classList.remove("is-open");
        if (btnQuickJump) btnQuickJump.setAttribute("aria-expanded", "false");
      }

      quickPlanetsEl.addEventListener("click", handleJumpClick);
      quickMoonsEl.addEventListener("click", handleJumpClick);

      if (btnQuickJump && quickJumpWrap) {
        btnQuickJump.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = quickJumpWrap.classList.toggle("is-open");
          btnQuickJump.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.addEventListener("click", function (e) {
          if (quickJumpWrap.classList.contains("is-open") && !quickJumpWrap.contains(e.target)) {
            quickJumpWrap.classList.remove("is-open");
            btnQuickJump.setAttribute("aria-expanded", "false");
          }
        });
      }
    }
    initQuickJumpMenu();

    /* ---------------- 控制条 UI 同步 ---------------- */
    function syncControlUI() {
      if (state.isPaused) {
        btnPlayPause.classList.add("is-active");
        iconPlayPause.textContent = "▶";
        labelPlayPause.textContent = "继续";
        btnPlayPause.title = "继续模拟（Space）";
        speedReadout.textContent = "已暂停";
        speedReadout.classList.add("is-paused");
      } else {
        btnPlayPause.classList.remove("is-active");
        iconPlayPause.textContent = "⏸";
        labelPlayPause.textContent = "暂停";
        btnPlayPause.title = "暂停模拟（Space）";
        speedReadout.textContent = state.targetSpeed.toFixed(1) + "×";
        speedReadout.classList.remove("is-paused");
      }

      if (speedSlider) {
        var maxSpd = parseFloat(speedSlider.max) || 10;
        var pct = state.isPaused ? 0 : Math.max(0, Math.min(100, (state.targetSpeed / maxSpd) * 100));
        speedSlider.style.setProperty("--speed-pct", pct.toFixed(1) + "%");
      }

      btnToggleGuides.classList.toggle("is-active", state.showGuides);
      orbitLinesGroup.visible = state.showGuides;
      if (cometObj && cometObj.orbitLine) cometObj.orbitLine.visible = state.showGuides;
      for (var i = 0; i < moonOrbitLines.length; i++) {
        moonOrbitLines[i].visible = state.showGuides;
      }
      labelsLayer.classList.toggle("is-hidden", !state.showGuides);

      if (state.selectedId) {
        if (state.followMode) {
          btnFollowMode.classList.add("is-active");
          labelFollowMode.textContent = "聚焦跟随";
        } else {
          btnFollowMode.classList.remove("is-active");
          labelFollowMode.textContent = "自由观察";
        }
        controls.autoRotate = false;
      } else {
        btnFollowMode.classList.toggle("is-active", state.autoCruise);
        labelFollowMode.textContent = state.autoCruise ? "巡航中" : "自由巡航";
        controls.autoRotate = state.autoCruise;
      }

      // 同步快选菜单激活项
      document.querySelectorAll(".quick-jump-item[data-jump-id]").forEach(function (el) {
        el.classList.toggle("is-active", el.getAttribute("data-jump-id") === state.selectedId);
      });
    }

    function togglePause() {
      if (state.isPaused) {
        state.isPaused = false;
        if (state.targetSpeed <= 0) {
          state.targetSpeed = state.lastNonZeroSpeed > 0 ? state.lastNonZeroSpeed : 1.0;
          speedSlider.value = String(state.targetSpeed);
        }
      } else {
        state.isPaused = true;
      }
      syncControlUI();
    }

    /* ---------------- 渲染左右分栏天体信息面板 ---------------- */
    var activePanelItem = null;
    var panelPreviewPhase = 0;

    function openInfoPanel(entry) {
      var item = entry.data;
      activePanelItem = item;
      state.panelOpen = true;

      panelNameZh.textContent = item.name;
      panelNameEn.textContent = item.en;

      if (entry.type === "body" || entry.type === "comet") {
        panelBadge.textContent = item.categoryLabel;
        panelBadge.className = "badge " + (item.badgeClass || "");
      } else {
        panelBadge.textContent = item.parentName + "卫星";
        panelBadge.className = "badge " + (item.habitable ? "badge--habitable" : "badge--moon");
      }

      if (UI && UI.drawPlanetSphere) {
        UI.drawPlanetSphere(panelCanvas, item, panelPreviewPhase);
      }

      var stats =
        entry.type === "comet"
          ? [
              ["彗核尺寸", item.diameterText],
              ["轨道范围", item.distanceText],
              ["回归周期", item.orbitalPeriodText],
              ["轨道特性", item.inclinationText],
              ["上次 / 下次", item.lastReturn + " / " + item.nextReturn],
              ["温度区间", item.tempText]
            ]
          : entry.type === "body"
          ? [
              ["平均直径", item.diameterText],
              ["天体质量", item.massText],
              ["距日距离", item.distanceText],
              ["公转周期", item.orbitalPeriodText],
              ["自转周期", item.rotationText],
              ["平均温度", item.tempText]
            ]
          : [
              ["平均直径", item.diameterText],
              ["所属母星", item.parentName],
              ["轨道半径", item.orbitKm],
              ["公转周期", item.orbitalPeriodText],
              ["表面温度", item.tempText],
              ["核心特征", item.feature]
            ];

      panelStatsGrid.innerHTML = stats
        .map(function (pair) {
          return (
            '<div class="info-stat-cell">' +
            '<span class="info-stat-label">' + pair[0] + "</span>" +
            '<span class="info-stat-value">' + pair[1] + "</span>" +
            "</div>"
          );
        })
        .join("");

      panelSummary.textContent = item.summary;
      if (item.id === "earth") {
        panelDetailLink.href = "pages/detail/terrestrial.html?body=earth#earth-geography";
        panelDetailLink.textContent = "地球地理专题 →";
      } else if (item.id === "halley") {
        panelDetailLink.href = item.detailPath;
        panelDetailLink.textContent = "查看哈雷彗星档案 →";
      } else {
        panelDetailLink.href = item.detailPath;
        panelDetailLink.textContent = "查看深度档案 →";
      }

      panelChips.innerHTML = "";
      if (entry.type === "body") {
        var moons = DATA.getMoonsByParent(item.id);
        if (item.id === "earth") {
          panelRelatedBlock.style.display = "flex";
          panelRelatedTitle.textContent = "地球天文地理实时状态（地轴 23°26′ · 黄道面已标示）";
          var liveSpan = document.createElement("span");
          liveSpan.id = "panel-earth-subsolar";
          liveSpan.className = "info-chip";
          liveSpan.style.cursor = "default";
          liveSpan.textContent = "当前太阳直射点：" + formatLatDegMin(liveSubsolarLatDeg);
          panelChips.appendChild(liveSpan);
          moons.forEach(function (m) {
            var chip = document.createElement("button");
            chip.type = "button";
            chip.className = "info-chip";
            chip.textContent = "聚焦卫星：" + m.name + " · " + m.en;
            chip.addEventListener("click", function () {
              focusOnBody(m.id);
            });
            panelChips.appendChild(chip);
          });
        } else if (moons.length > 0) {
          panelRelatedBlock.style.display = "flex";
          panelRelatedTitle.textContent = "主要卫星快捷聚焦（" + moons.length + " 颗）";
          moons.forEach(function (m) {
            var chip = document.createElement("button");
            chip.type = "button";
            chip.className = "info-chip";
            chip.textContent = m.name + " · " + m.en;
            chip.addEventListener("click", function () {
              focusOnBody(m.id);
            });
            panelChips.appendChild(chip);
          });
        } else {
          panelRelatedBlock.style.display = "none";
        }
      } else if (entry.type === "comet") {
        panelRelatedBlock.style.display = "flex";
        panelRelatedTitle.textContent = "彗星轨道速览";
        var cChip = document.createElement("button");
        cChip.type = "button";
        cChip.className = "info-chip";
        cChip.textContent = "飞往太阳观察近日点升华";
        cChip.addEventListener("click", function () {
          focusOnBody("sun");
        });
        panelChips.appendChild(cChip);
      } else {
        panelRelatedBlock.style.display = "flex";
        panelRelatedTitle.textContent = "返回所属母星";
        var parentBody = DATA.getBodyById(item.parentId);
        if (parentBody) {
          var pChip = document.createElement("button");
          pChip.type = "button";
          pChip.className = "info-chip";
          pChip.textContent = "返回 " + parentBody.name + "（" + parentBody.en + "）";
          pChip.addEventListener("click", function () {
            focusOnBody(parentBody.id);
          });
          panelChips.appendChild(pChip);
        }
      }

      panelEl.classList.add("is-open");
      panelEl.setAttribute("aria-hidden", "false");
    }

    function closeInfoPanel() {
      state.panelOpen = false;
      activePanelItem = null;
      panelEl.classList.remove("is-open");
      panelEl.setAttribute("aria-hidden", "true");
    }

    /* ---------------- 弧线聚焦天体 & 复位全局视角 ---------------- */
    function updateSelectedLabelHighlight() {
      Object.keys(registry).forEach(function (id) {
        registry[id].labelEl.classList.toggle("is-selected", id === state.selectedId);
      });
    }

    function focusOnBody(id) {
      var entry = registry[id];
      if (!entry) return;

      state.selectedId = id;
      state.followMode = true;
      state.autoCruise = false;
      updateSelectedLabelHighlight();
      openInfoPanel(entry);
      syncControlUI();

      entry.anchor.getWorldPosition(tempWorldPos);
      var viewDist =
        id === "sun"
          ? 26
          : id === "halley"
          ? 7.8
          : entry.data.hasRing
          ? entry.radius * 6.0
          : entry.type === "moon"
          ? Math.max(entry.radius * 10.5, 3.6)
          : Math.max(entry.radius * 5.0, 6.4);

      var dir = camera.position.clone().sub(tempWorldPos);
      if (dir.lengthSq() < 0.01) dir.set(0.6, 0.45, 0.85);
      dir.y = Math.max(dir.y, dir.length() * 0.28);
      dir.normalize();

      var travelDist = camera.position.distanceTo(tempWorldPos);
      camAnim.active = true;
      camAnim.startTime = performance.now();
      camAnim.duration = 920;
      camAnim.fromPos.copy(camera.position);
      camAnim.fromTarget.copy(controls.target);
      camAnim.trackId = id;
      camAnim.offsetDir.copy(dir);
      camAnim.viewDistance = viewDist;
      // 跨星域远距离飞行时平滑弧线抬升，避免直线穿模经过太阳
      camAnim.arcLift = Math.min(20, travelDist * 0.14);

      prevTrackedWorldPos.copy(tempWorldPos);
      hasPrevTracked = true;
    }

    function resetGlobalView(silent) {
      state.selectedId = null;
      state.followMode = false;
      hasPrevTracked = false;
      updateSelectedLabelHighlight();
      closeInfoPanel();
      syncControlUI();

      camAnim.active = true;
      camAnim.startTime = performance.now();
      camAnim.duration = 820;
      camAnim.fromPos.copy(camera.position);
      camAnim.fromTarget.copy(controls.target);
      camAnim.toPos.copy(DEFAULT_CAM_POS);
      camAnim.toTarget.copy(DEFAULT_TARGET);
      camAnim.trackId = null;
      camAnim.arcLift = 8;

      if (!silent) {
        btnResetView.classList.remove("is-ripple");
        void btnResetView.offsetWidth;
        btnResetView.classList.add("is-ripple");
        showToast("已复位全局视角");
      }
    }

    /* ---------------- 射线点击拾取 & 悬停轨道高亮 ---------------- */
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var downX = 0;
    var downY = 0;

    renderer.domElement.addEventListener("pointerdown", function (e) {
      downX = e.clientX;
      downY = e.clientY;
    });

    renderer.domElement.addEventListener("pointerup", function (e) {
      var dx = e.clientX - downX;
      var dy = e.clientY - downY;
      if (dx * dx + dy * dy > 36) return;

      var rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        var bodyId = hits[0].object.userData.bodyId;
        if (bodyId) focusOnBody(bodyId);
      }
    });

    renderer.domElement.addEventListener("pointermove", function (e) {
      var rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        state.hoveredId = hits[0].object.userData.bodyId || null;
        renderer.domElement.style.cursor = "pointer";
      } else {
        state.hoveredId = null;
        renderer.domElement.style.cursor = "grab";
      }
    });

    /* ---------------- 控制条与快捷键事件绑定 ---------------- */
    btnPlayPause.addEventListener("click", togglePause);
    btnResetView.addEventListener("click", function () {
      resetGlobalView(false);
    });
    btnToggleGuides.addEventListener("click", function () {
      state.showGuides = !state.showGuides;
      syncControlUI();
      showToast(state.showGuides ? "已显示轨道线与名称标签" : "已隐藏轨道与标签（纯净视角）");
    });

    btnFollowMode.addEventListener("click", function () {
      if (state.selectedId) {
        state.followMode = !state.followMode;
        if (state.followMode) {
          var ent = registry[state.selectedId];
          if (ent) {
            ent.anchor.getWorldPosition(prevTrackedWorldPos);
            hasPrevTracked = true;
          }
          showToast("已开启天体聚焦跟随");
        } else {
          showToast("已解除锁定，可自由拖拽观察");
        }
      } else {
        state.autoCruise = !state.autoCruise;
        showToast(state.autoCruise ? "已开启自由环绕巡航演示" : "已停止自动环绕巡航");
      }
      syncControlUI();
    });

    btnClosePanel.addEventListener("click", function () {
      closeInfoPanel();
      state.selectedId = null;
      state.followMode = false;
      hasPrevTracked = false;
      updateSelectedLabelHighlight();
      syncControlUI();
    });

    speedSlider.addEventListener("input", function () {
      var val = parseFloat(speedSlider.value);
      state.targetSpeed = val;
      if (val <= 0) {
        state.isPaused = true;
      } else {
        state.lastNonZeroSpeed = val;
        state.isPaused = false;
      }
      syncControlUI();
    });

    var numKeyIds = ["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "halley"];
    global.addEventListener("keydown", function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePause();
      } else if (e.code === "Escape") {
        e.preventDefault();
        resetGlobalView(false);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleBgm();
      } else if (e.key >= "0" && e.key <= "9") {
        var idx = parseInt(e.key, 10);
        if (numKeyIds[idx]) focusOnBody(numKeyIds[idx]);
      }
    });

    global.addEventListener("resize", function () {
      camera.aspect = global.innerWidth / global.innerHeight;
      if (Math.abs(currentFrameOffsetX) > 0.25) {
        camera.setViewOffset(
          global.innerWidth,
          global.innerHeight,
          currentFrameOffsetX,
          0,
          global.innerWidth,
          global.innerHeight
        );
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      renderer.setSize(global.innerWidth, global.innerHeight);
    });

    /* ---------------- 3D 标签投影更新 ---------------- */
    var projVec = new THREE.Vector3();
    function updateLabels() {
      if (!state.showGuides) return;
      var w = global.innerWidth;
      var h = global.innerHeight;

      Object.keys(registry).forEach(function (id) {
        var entry = registry[id];
        var el = entry.labelEl;
        entry.anchor.getWorldPosition(projVec);

        if (entry.type === "moon") {
          var distToCam = camera.position.distanceTo(projVec);
          var isFocusedMoon = state.selectedId === id || state.selectedId === entry.parentId;
          if (!isFocusedMoon && distToCam > 42) {
            el.style.display = "none";
            return;
          }
        }

        projVec.y += entry.radius + (entry.type === "moon" ? 0.35 : 0.72);
        projVec.project(camera);

        if (projVec.z > 1 || projVec.z < -1) {
          el.style.display = "none";
          return;
        }

        var x = (projVec.x * 0.5 + 0.5) * w;
        var y = (-projVec.y * 0.5 + 0.5) * h;

        if (x < -40 || x > w + 40 || y < 50 || y > h - 60) {
          el.style.display = "none";
          return;
        }

        el.style.display = "inline-flex";
        el.style.left = x.toFixed(1) + "px";
        el.style.top = y.toFixed(1) + "px";
      });
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    /* ---------------- 主渲染循环 ---------------- */
    var lastTime = performance.now();
    var lastMiniDraw = 0;
    var baseOrbitColor = new THREE.Color(0x8cb9ff);
    var activeOrbitColor = new THREE.Color(0x5cc8ff);

    syncControlUI();

    function animate(now) {
      global.requestAnimationFrame(animate);
      var dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      var elapsedSec = now * 0.001;

      // 1. 太阳沸腾等离子体、双层日冕呼吸、星辰微弱闪烁
      sunUniforms.uTime.value = elapsedSec;
      for (var si = 0; si < sunSprites.length; si++) {
        var sp = sunSprites[si];
        var sc = sp.base + Math.sin(elapsedSec * sp.speed + si * 1.5) * sp.amp;
        sp.sprite.scale.set(sc, sc, 1);
      }
      if (starMaterials.length >= 2) {
        starMaterials[1].mat.opacity = starMaterials[1].baseOpacity - 0.1 + Math.sin(elapsedSec * 1.6) * 0.1;
      }

      // 2. 时间流速惯性阻尼插值（按 Space / 拖滑块丝滑加减速）
      var desiredSpeed = state.isPaused ? 0 : state.targetSpeed;
      state.currentSpeed += (desiredSpeed - state.currentSpeed) * Math.min(1, dt * 7.5);
      if (Math.abs(state.currentSpeed - desiredSpeed) < 0.002) {
        state.currentSpeed = desiredSpeed;
      }

      // 3. 更新天体公转、自转、地球独立云层、小行星带与周期彗星
      if (state.currentSpeed > 0.0005) {
        var step = dt * state.currentSpeed;

        Object.keys(registry).forEach(function (id) {
          var entry = registry[id];
          entry.mesh.rotation.y += entry.rotationSpeed * state.currentSpeed * (dt * 60);

          if (entry.orbitRadius > 0) {
            entry.angle += entry.orbitSpeed * step * 0.24;
            entry.anchor.position.set(
              Math.cos(entry.angle) * entry.orbitRadius,
              0,
              Math.sin(entry.angle) * entry.orbitRadius
            );
            if (entry.trail) {
              entry.trail.rotation.y = -entry.angle;
            }
          }
        });

        if (earthCloudMesh) {
          earthCloudMesh.rotation.y += 0.027 * state.currentSpeed * (dt * 60);
        }
        if (earthNightMesh && registry.earth) {
          earthNightMesh.rotation.y = registry.earth.mesh.rotation.y;
        }
        if (asteroidBeltMesh) {
          asteroidBeltMesh.rotation.y += 0.032 * step;
        }
        skyGroup.rotation.y += 0.0018 * step;
        cometObj.update(step);
      } else {
        // 暂停时依旧更新彗星尾方向同步
        cometObj.update(0);
      }

      // 地球专属 3D 地理叠加层与实时太阳直射点更新（聚焦地球或相机靠近时显现）
      if (registry.earth && earthGeoOverlay && earthEclipticRing && earthSubsolarBeacon && earthSubsolarBeam) {
        registry.earth.anchor.getWorldPosition(earthWorldPosTmp);
        var distEarthCam = camera.position.distanceTo(earthWorldPosTmp);
        var showEarthGeo = state.showGuides && (state.selectedId === "earth" || distEarthCam < 16);
        earthGeoOverlay.visible = showEarthGeo;
        earthEclipticRing.visible = showEarthGeo;
        earthSubsolarBeacon.visible = showEarthGeo;
        earthSubsolarBeam.visible = showEarthGeo;

        // 计算太阳直射点世界方向及实时太阳赤纬（北纬/南纬）
        earthSunDirTmp.copy(earthWorldPosTmp).negate().normalize();
        if (earthTiltGroupRef) {
          earthNorthPoleWorld.set(0, 1, 0).applyQuaternion(earthTiltGroupRef.quaternion).normalize();
          var sinLat = clamp01((earthSunDirTmp.dot(earthNorthPoleWorld) + 1) * 0.5) * 2 - 1;
          liveSubsolarLatDeg = THREE.MathUtils.radToDeg(Math.asin(Math.max(-1, Math.min(1, sinLat))));
        }

        var er = registry.earth.radius;
        earthSubsolarBeacon.position.copy(earthSunDirTmp).multiplyScalar(er * 1.055);
        var bPosAttr = earthSubsolarBeam.geometry.attributes.position;
        bPosAttr.setXYZ(0, earthSunDirTmp.x * er * 1.06, earthSunDirTmp.y * er * 1.06, earthSunDirTmp.z * er * 1.06);
        bPosAttr.setXYZ(1, earthSunDirTmp.x * er * 2.55, earthSunDirTmp.y * er * 2.55, earthSunDirTmp.z * er * 2.55);
        bPosAttr.needsUpdate = true;

        var liveSubsolarEl = document.getElementById("panel-earth-subsolar");
        if (liveSubsolarEl) {
          liveSubsolarEl.textContent = "当前太阳直射点：" + formatLatDegMin(liveSubsolarLatDeg);
        }
      }

      // 同步土星世界坐标给土星环本影着色器
      if (saturnRingUniforms && registry.saturn) {
        registry.saturn.anchor.getWorldPosition(saturnWorldPos);
        saturnRingUniforms.uPlanetPos.value.copy(saturnWorldPos);
      }

      // 4. 悬停 / 选中行星轨道线平滑高亮
      Object.keys(planetOrbitMats).forEach(function (pid) {
        var mat = planetOrbitMats[pid];
        var isFocus =
          state.selectedId === pid ||
          state.hoveredId === pid ||
          (state.selectedId && registry[state.selectedId] && registry[state.selectedId].parentId === pid);
        var targetOp = isFocus ? 0.68 : 0.18;
        mat.opacity += (targetOp - mat.opacity) * Math.min(1, dt * 9);
        mat.color.lerp(isFocus ? activeOrbitColor : baseOrbitColor, Math.min(1, dt * 9));
      });

      // 5. 右侧信息面板避让黄金构图偏移（按面板真实宽度精确居中到左侧空域，杜绝遮挡土星环）
      var panelWidth = panelEl ? panelEl.offsetWidth || 560 : 560;
      var targetOffsetX =
        state.panelOpen && global.innerWidth > 900 ? Math.min((panelWidth + 32) * 0.5, global.innerWidth * 0.29) : 0;
      if (Math.abs(targetOffsetX - currentFrameOffsetX) > 0.2) {
        currentFrameOffsetX += (targetOffsetX - currentFrameOffsetX) * Math.min(1, dt * 6.5);
        if (Math.abs(currentFrameOffsetX) > 0.25) {
          camera.setViewOffset(
            global.innerWidth,
            global.innerHeight,
            currentFrameOffsetX,
            0,
            global.innerWidth,
            global.innerHeight
          );
        } else {
          currentFrameOffsetX = 0;
          camera.clearViewOffset();
        }
      }

      // 6. 相机平滑弧线飞行或聚焦同步跟随
      if (camAnim.active) {
        var progress = Math.min((now - camAnim.startTime) / camAnim.duration, 1);
        var eased = easeOutCubic(progress);

        if (camAnim.trackId && registry[camAnim.trackId]) {
          registry[camAnim.trackId].anchor.getWorldPosition(tempWorldPos);
          camAnim.toTarget.copy(tempWorldPos);
          camAnim.toPos.copy(tempWorldPos).addScaledVector(camAnim.offsetDir, camAnim.viewDistance);
          prevTrackedWorldPos.copy(tempWorldPos);
          hasPrevTracked = true;
        }

        camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, eased);
        camera.position.y += Math.sin(progress * Math.PI) * camAnim.arcLift;
        controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, eased);

        if (progress >= 1) camAnim.active = false;
      } else if (state.selectedId && state.followMode && registry[state.selectedId]) {
        registry[state.selectedId].anchor.getWorldPosition(tempWorldPos);
        if (hasPrevTracked) {
          var deltaX = tempWorldPos.x - prevTrackedWorldPos.x;
          var deltaY = tempWorldPos.y - prevTrackedWorldPos.y;
          var deltaZ = tempWorldPos.z - prevTrackedWorldPos.z;
          camera.position.x += deltaX;
          camera.position.y += deltaY;
          camera.position.z += deltaZ;
          controls.target.x += deltaX;
          controls.target.y += deltaY;
          controls.target.z += deltaZ;
        }
        prevTrackedWorldPos.copy(tempWorldPos);
        hasPrevTracked = true;
      }

      // 7. 信息面板微缩球体柔和自转动画（30fps 轻量刷新）
      if (state.panelOpen && activePanelItem && UI && UI.drawPlanetSphere && now - lastMiniDraw > 34) {
        lastMiniDraw = now;
        panelPreviewPhase += 0.032;
        UI.drawPlanetSphere(panelCanvas, activePanelItem, panelPreviewPhase);
      }

      controls.update();
      updateLabels();
      renderer.render(scene, camera);
    }

    global.requestAnimationFrame(animate);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSolarSystem);
  } else {
    initSolarSystem();
  }
})(window);
