/* ==========================================================================
   《深空漫游：3D 太阳系交互探索站》 - 公共导航、面包屑与页脚渲染 (js/nav.js)
   完全基于相对路径计算，兼容 file:// 协议双击本地直接运行
   ========================================================================== */

(function (global) {
  "use strict";

  /**
   * 依据页面深度计算回到根目录的相对前缀：
   * depth=0 (index.html)          -> ""
   * depth=1 (pages/*.html)        -> "../"
   * depth=2 (pages/detail/*.html) -> "../../"
   */
  function getRootPrefix(depth) {
    if (depth === 1) return "../";
    if (depth === 2) return "../../";
    return "";
  }

  function renderHeader(rootPrefix, activeNav, showScaleBadge, txMeta) {
    var host = document.getElementById("site-header");
    if (!host) return;

    var disclaimer =
      (global.SOLAR_DATA && global.SOLAR_DATA.disclaimer) ||
      "为保证交互可视性，3D 场景采用非等比例视觉压缩模型。";

    var navItems = [
      { key: "home", label: "3D 主页", href: rootPrefix + "index.html" },
      { key: "planets", label: "行星总览", href: rootPrefix + "pages/planets.html" },
      { key: "moons", label: "卫星图鉴", href: rootPrefix + "pages/moons.html" },
      { key: "lab", label: "天文实验室", href: rootPrefix + "pages/lab.html" }
    ];

    var navHtml = navItems
      .map(function (item) {
        var cls = "site-nav-link" + (item.key === activeNav ? " is-active" : "");
        return '<a class="' + cls + '" href="' + item.href + '">' + item.label + "</a>";
      })
      .join("");

    var rightHtml = "";
    if (showScaleBadge) {
      rightHtml =
        '<button id="btn-bgm-toggle" class="bgm-toggle-btn" type="button" aria-pressed="false" title="开启或关闭《星际迷航》风格交响主题配乐（快捷键 M）">' +
        '  <span class="bgm-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '  <span id="bgm-toggle-label">星际原声：关</span>' +
        "</button>" +
        '<div class="scale-badge-wrap" tabindex="0">' +
        '  <span class="scale-badge"><span class="scale-badge-dot"></span>视觉压缩模型</span>' +
        '  <div class="scale-popover" role="tooltip">' +
        "    <strong>非等比例视觉说明</strong>" +
        "    <p>" + disclaimer + "</p>" +
        '    <a class="scale-popover-link" href="' +
        rootPrefix +
        'pages/detail/scale-lab.html">前往真实尺度与换算实验室 →</a>' +
        "  </div>" +
        "</div>";
    }

    host.className = "site-header";
    host.innerHTML =
      '<div class="site-header-inner">' +
      '  <a class="site-brand" href="' + rootPrefix + 'index.html">' +
      '    <span class="brand-mark" aria-hidden="true"></span>' +
      '    <span class="brand-title">' +
      "      <strong>深空漫游</strong>" +
      "      <small>SOLAR SYSTEM 3D</small>" +
      "    </span>" +
      "  </a>" +
      '  <nav class="site-nav" aria-label="全站主导航">' +
      '    <span class="nav-glider" aria-hidden="true"></span>' +
      navHtml +
      "  </nav>" +
      '  <div class="header-right">' + rightHtml + "</div>" +
      "</div>";

    initNavGlider(host.querySelector(".site-nav"), txMeta);
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function readTransitionMeta() {
    try {
      var raw = global.sessionStorage && global.sessionStorage.getItem("solar_nav_tx");
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts || Date.now() - parsed.ts > 3000) {
        global.sessionStorage.removeItem("solar_nav_tx");
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function consumeTransitionMeta() {
    var meta = readTransitionMeta();
    try {
      if (global.sessionStorage) global.sessionStorage.removeItem("solar_nav_tx");
    } catch (e) {}
    return meta;
  }

  function initNavGlider(navEl, txMeta) {
    if (!navEl) return;
    var glider = navEl.querySelector(".nav-glider");
    var links = navEl.querySelectorAll(".site-nav-link");
    var activeLink = navEl.querySelector(".site-nav-link.is-active") || links[0];
    if (!glider || !activeLink) return;

    navEl.classList.add("has-glider");

    function placeOnRect(x, w, instant) {
      if (w <= 0) return;
      if (instant) {
        glider.style.transition = "none";
      }
      glider.style.width = w + "px";
      glider.style.transform = "translateX(" + x + "px)";
      glider.classList.add("is-ready");
      if (instant) {
        void glider.offsetWidth;
        glider.style.transition = "";
      }
    }

    function placeOn(target, instant) {
      if (!target) return;
      placeOnRect(target.offsetLeft, target.offsetWidth, instant);
    }

    requestAnimationFrame(function () {
      var fromPrev =
        txMeta &&
        typeof txMeta.gliderX === "number" &&
        typeof txMeta.gliderW === "number" &&
        !prefersReducedMotion() &&
        Math.abs(txMeta.gliderX - activeLink.offsetLeft) > 2;

      if (fromPrev) {
        // 跨页无缝衔接：先定位于上一页激活标签，下一帧平滑滑翔至当前页标签
        placeOnRect(txMeta.gliderX, txMeta.gliderW, true);
        requestAnimationFrame(function () {
          placeOn(activeLink, false);
        });
      } else {
        placeOn(activeLink, true);
      }
    });

    links.forEach(function (link) {
      link.addEventListener("mouseenter", function () {
        placeOn(link, false);
      });
      link.addEventListener("focus", function () {
        placeOn(link, false);
      });
    });

    navEl.addEventListener("mouseleave", function () {
      placeOn(activeLink, false);
    });
    navEl.addEventListener("focusout", function (e) {
      if (!navEl.contains(e.relatedTarget)) {
        placeOn(activeLink, false);
      }
    });

    global.addEventListener("resize", function () {
      placeOn(activeLink, true);
    });
  }

  /* ========================================================================
     跨页深空跃迁动效系统（兼容 file:// 与 https:// · 方向感知 + 航迹激光条）
     ======================================================================== */
  var ROUTE_META = {
    "index.html": { label: "3D 太阳系实时模拟", depth: 0, navIdx: 0 },
    "planets.html": { label: "恒星与八大行星总览", depth: 1, navIdx: 1 },
    "moons.html": { label: "12 颗卫星与哈雷彗星", depth: 1, navIdx: 2 },
    "lab.html": { label: "天文尺度与科普实验室", depth: 1, navIdx: 3 },
    "sun.html": { label: "太阳物理结构档案", depth: 2, navIdx: 1 },
    "terrestrial.html": { label: "类地行星与地球地理专题", depth: 2, navIdx: 1 },
    "giants.html": { label: "巨行星与土星环专题", depth: 2, navIdx: 1 },
    "featured-moons.html": { label: "明星卫星深度档案", depth: 2, navIdx: 2 },
    "scale-lab.html": { label: "真实尺度与体重换算实验", depth: 2, navIdx: 3 }
  };

  var NAV_KEY_ORDER = { home: 0, planets: 1, moons: 2, lab: 3 };

  function initPageTransitions(txMeta) {
    var body = document.body;
    if (!body) return;

    // 注入顶部航迹激光条与深空跃迁幕帘
    var routeBar = document.createElement("div");
    routeBar.id = "space-route-bar";
    routeBar.className = "space-route-bar";
    routeBar.setAttribute("aria-hidden", "true");
    body.appendChild(routeBar);

    var veil = document.createElement("div");
    veil.id = "space-warp-veil";
    veil.className = "space-warp-veil";
    veil.setAttribute("aria-hidden", "true");
    veil.innerHTML =
      '<div class="warp-beams">' +
      '  <span class="warp-beam"></span><span class="warp-beam"></span>' +
      '  <span class="warp-beam"></span><span class="warp-beam"></span>' +
      '  <span class="warp-beam"></span><span class="warp-beam"></span>' +
      "</div>" +
      '<div class="warp-hud-pill">' +
      '  <span class="warp-hud-dot"></span>' +
      '  <span id="warp-hud-text" class="warp-hud-text">跃迁中…</span>' +
      "</div>";
    body.appendChild(veil);

    var hudTextEl = veil.querySelector("#warp-hud-text");
    var isNavigating = false;

    // 1. 抵达入场动效（根据上一页写入的方向执行向前推近 / 向后回退 / 横向滑移）
    if (txMeta && !prefersReducedMotion()) {
      var enterCls = "page-enter-" + (txMeta.dir || "forward");
      body.classList.add(enterCls);
      routeBar.classList.add("is-active");
      routeBar.style.setProperty("--route-progress", "0.72");

      requestAnimationFrame(function () {
        routeBar.style.setProperty("--route-progress", "1");
      });

      setTimeout(function () {
        body.classList.remove(enterCls);
        routeBar.classList.remove("is-active");
        routeBar.style.setProperty("--route-progress", "0");
      }, 480);
    }

    // 2. 拦截同站 .html 跳转，播放 230ms 深空跃迁离场并写入方向与滑块状态
    document.addEventListener("click", function (e) {
      if (isNavigating || e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!link) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;

      var rawHref = link.getAttribute("href");
      if (!rawHref || rawHref.charAt(0) === "#" || rawHref.indexOf("javascript:") === 0) return;
      if (/^https?:\/\//i.test(rawHref) || /^mailto:/i.test(rawHref)) return;
      if (rawHref.indexOf(".html") === -1) return;

      // 提取目标文件名判断空间方向
      var cleanPath = rawHref.split("#")[0].split("?")[0];
      var fileName = cleanPath.substring(cleanPath.lastIndexOf("/") + 1);
      var currentFile = (global.location.pathname || "").split("/").pop() || "index.html";
      if (fileName === currentFile && rawHref.indexOf("#") !== -1 && rawHref.indexOf("?") === -1) {
        return; // 同页锚点平滑滚动交给原生处理
      }

      e.preventDefault();
      isNavigating = true;

      var curDepth = parseInt(body.getAttribute("data-depth") || "0", 10);
      var curNav = NAV_KEY_ORDER[body.getAttribute("data-nav") || "home"];
      if (typeof curNav !== "number") curNav = 0;

      var targetInfo = ROUTE_META[fileName] || { label: "深空档案", depth: curDepth, navIdx: curNav };
      var dir = "forward";
      if (targetInfo.depth > curDepth) {
        dir = "forward";
      } else if (targetInfo.depth < curDepth) {
        dir = "back";
      } else if (targetInfo.navIdx > curNav) {
        dir = "left";
      } else if (targetInfo.navIdx < curNav) {
        dir = "right";
      }

      // 记录当前顶部滑块位置以便跨页无缝续接
      var activeLink = document.querySelector(".site-nav .site-nav-link.is-active");
      var txPayload = {
        dir: dir,
        ts: Date.now(),
        gliderX: activeLink ? activeLink.offsetLeft : null,
        gliderW: activeLink ? activeLink.offsetWidth : null
      };
      try {
        if (global.sessionStorage) {
          global.sessionStorage.setItem("solar_nav_tx", JSON.stringify(txPayload));
        }
      } catch (err) {}

      if (prefersReducedMotion()) {
        body.style.opacity = "0.75";
        setTimeout(function () {
          global.location.href = link.href;
        }, 70);
        return;
      }

      body.setAttribute("data-tx-dir", dir);
      body.classList.add("page-leaving");
      if (hudTextEl) {
        hudTextEl.textContent = "跃迁至 · " + targetInfo.label;
      }
      routeBar.classList.remove("is-reading");
      routeBar.classList.add("is-active");
      routeBar.style.setProperty("--route-progress", "0.18");
      veil.classList.add("is-entering");

      requestAnimationFrame(function () {
        routeBar.style.setProperty("--route-progress", "0.78");
      });

      setTimeout(function () {
        global.location.href = link.href;
      }, 230);
    });

    // 3. 浏览器后退/前进（bfcache）恢复保护，确保幕帘永不滞留
    global.addEventListener("pageshow", function () {
      isNavigating = false;
      body.classList.remove("page-leaving");
      body.style.opacity = "";
      veil.classList.remove("is-entering");
      routeBar.classList.remove("is-active");
      routeBar.style.setProperty("--route-progress", "0");
    });
  }

  /* ========================================================================
     Aceternity ShootingStars：子页深空流星雨轻氛围画布（标签隐藏时自动休眠）
     ======================================================================== */
  function initShootingStars() {
    if (!document.body || !document.body.classList.contains("subpage-body")) return;
    if (prefersReducedMotion()) return;

    var canvas = document.createElement("canvas");
    canvas.className = "shooting-stars-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var w = 0;
    var h = 0;
    function resize() {
      var dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      w = global.innerWidth;
      h = global.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener("resize", resize);

    var stars = [];
    var nextSpawn = performance.now() + 900;

    function spawnMeteor(now) {
      var warm = Math.random() > 0.72;
      var angle = (22 + Math.random() * 18) * (Math.PI / 180);
      var speed = 540 + Math.random() * 340;
      stars.push({
        x: Math.random() * w * 0.85,
        y: Math.random() * h * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 90 + Math.random() * 95,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.48,
        rgb: warm ? "255, 206, 132" : "116, 214, 255"
      });
      nextSpawn = now + 2400 + Math.random() * 2400;
    }

    var lastTime = performance.now();
    function frame(now) {
      if (document.hidden) {
        lastTime = now;
        requestAnimationFrame(frame);
        return;
      }
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, w, h);

      if (now >= nextSpawn && stars.length < 2) {
        spawnMeteor(now);
      }

      for (var i = stars.length - 1; i >= 0; i--) {
        var s = stars[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          stars.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        var prog = s.life / s.maxLife;
        var alpha = prog < 0.2 ? prog / 0.2 : 1 - (prog - 0.2) / 0.8;
        var norm = Math.hypot(s.vx, s.vy) || 1;
        var tx = s.x - (s.vx / norm) * s.len;
        var ty = s.y - (s.vy / norm) * s.len;

        var grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
        grad.addColorStop(0, "rgba(255, 255, 255, " + (alpha * 0.88).toFixed(3) + ")");
        grad.addColorStop(0.28, "rgba(" + s.rgb + ", " + (alpha * 0.56).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(" + s.rgb + ", 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.45;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, " + (alpha * 0.85).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ========================================================================
     Aceternity TracingBeam：子页垂直滚动光束轨 + 顶部阅读进度联动
     ======================================================================== */
  function initTracingBeam() {
    if (!document.body || !document.body.classList.contains("subpage-body")) return;

    var rail = document.createElement("div");
    rail.id = "tracing-beam-rail";
    rail.className = "tracing-beam-rail";
    rail.setAttribute("aria-hidden", "true");
    rail.innerHTML =
      '<div class="tracing-beam-fill"></div>' +
      '<div class="tracing-beam-dot"></div>';
    document.body.appendChild(rail);

    var routeBar = document.getElementById("space-route-bar");
    var rafPending = false;

    function updateProgress() {
      rafPending = false;
      var scrollMax = document.documentElement.scrollHeight - global.innerHeight;
      var pct = scrollMax > 40 ? Math.max(0, Math.min(1, global.scrollY / scrollMax)) : 0;
      rail.style.setProperty("--beam-progress", pct.toFixed(4));
      rail.style.opacity = scrollMax > 120 ? "1" : "0";

      if (routeBar && !routeBar.classList.contains("is-active")) {
        if (pct > 0.01) {
          routeBar.classList.add("is-reading");
          routeBar.style.setProperty("--route-progress", pct.toFixed(4));
        } else {
          routeBar.classList.remove("is-reading");
          routeBar.style.setProperty("--route-progress", "0");
        }
      }
    }

    function onScroll() {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateProgress);
      }
    }

    global.addEventListener("scroll", onScroll, { passive: true });
    global.addEventListener("resize", onScroll);
    setTimeout(updateProgress, 520);
  }

  /* ========================================================================
     React Bits ClickSpark：星光微火花点击反馈（闲置时 0% CPU 休眠）
     ======================================================================== */
  function initClickSpark() {
    if (prefersReducedMotion()) return;

    var canvas = document.createElement("canvas");
    canvas.className = "click-spark-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var cw = 0;
    var ch = 0;
    function resize() {
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      cw = global.innerWidth;
      ch = global.innerHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener("resize", resize);

    var bursts = [];
    var rafId = null;

    function renderSparks(now) {
      ctx.clearRect(0, 0, cw, ch);
      var alive = false;

      for (var i = bursts.length - 1; i >= 0; i--) {
        var b = bursts[i];
        var t = (now - b.t0) / b.dur;
        if (t >= 1) {
          bursts.splice(i, 1);
          continue;
        }
        alive = true;
        var eased = 1 - Math.pow(1 - t, 3);
        var dist = eased * b.radius;
        var len = b.lineLen * (1 - eased);
        var alpha = (1 - t) * 0.85;

        ctx.strokeStyle = "rgba(" + b.rgb + ", " + alpha.toFixed(3) + ")";
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";

        for (var k = 0; k < b.count; k++) {
          var ang = b.rot + (k / b.count) * Math.PI * 2;
          var x1 = b.x + Math.cos(ang) * dist;
          var y1 = b.y + Math.sin(ang) * dist;
          var x2 = b.x + Math.cos(ang) * (dist + len);
          var y2 = b.y + Math.sin(ang) * (dist + len);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      if (alive) {
        rafId = requestAnimationFrame(renderSparks);
      } else {
        rafId = null;
      }
    }

    document.addEventListener("click", function (e) {
      if (e.clientX === 0 && e.clientY === 0) return; // 键盘触发点击跳过
      var hit = e.target && e.target.closest
        ? e.target.closest("a, button, .pill-btn, .ctrl-btn, .body-card, .portal-card, .svg-clickable")
        : null;
      if (!hit) return;

      var isWarm = hit.classList.contains("badge--star") || hit.classList.contains("portal-card--warm");
      bursts.push({
        x: e.clientX,
        y: e.clientY,
        t0: performance.now(),
        dur: 340,
        radius: 22,
        lineLen: 9,
        count: 8,
        rot: Math.random() * 0.6,
        rgb: isWarm ? "255, 200, 114" : "116, 214, 255"
      });
      if (!rafId) {
        rafId = requestAnimationFrame(renderSparks);
      }
    });
  }

  /* ========================================================================
     React Bits DecryptedText：子页顶部天文遥测代号轻解码动效
     ======================================================================== */
  function initDecryptedKickers() {
    if (prefersReducedMotion()) return;
    var kicker = document.querySelector(".page-hero .page-kicker");
    if (!kicker) return;

    var finalText = kicker.textContent || "";
    if (!finalText || finalText.length < 4) return;
    var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·";
    var start = performance.now();
    var duration = 360;

    function tick(now) {
      var progress = Math.min(1, (now - start) / duration);
      var revealed = Math.floor(progress * finalText.length);
      var out = "";
      for (var i = 0; i < finalText.length; i++) {
        var ch = finalText.charAt(i);
        if (i < revealed || ch === " " || ch === "·" || ch === "&") {
          out += ch;
        } else {
          out += glyphs.charAt((i * 7 + Math.floor(now / 36)) % glyphs.length);
        }
      }
      kicker.textContent = out;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        kicker.textContent = finalText;
      }
    }
    requestAnimationFrame(tick);
  }

  /* 全局轻量鼠标星光聚光追踪（React Bits Spotlight + MagicBento 边框追光） */
  function initSpotlightSurfaces() {
    if (prefersReducedMotion()) return;
    var selector = ".spotlight-surface, .body-card, .portal-card, .textbook-card, .detail-readout";
    document.addEventListener(
      "pointermove",
      function (e) {
        if (e.pointerType === "touch") return;
        var card = e.target && e.target.closest ? e.target.closest(selector) : null;
        if (!card) return;
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - rect.left).toFixed(1) + "px");
        card.style.setProperty("--my", (e.clientY - rect.top).toFixed(1) + "px");
      },
      { passive: true }
    );
  }

  /* 通用天文遥测数字平滑滚动器（React Bits CountUp 风格，指数缓出 + 尊重减弱动效） */
  function animateNumber(el, targetVal, opts) {
    if (!el || typeof targetVal !== "number" || !isFinite(targetVal)) return;
    opts = opts || {};
    var decimals = typeof opts.decimals === "number" ? opts.decimals : 1;
    var prefix = opts.prefix || "";
    var suffix = opts.suffix || "";
    var duration = opts.duration || 420;
    var formatFn = opts.format;

    function renderVal(v) {
      el.textContent = formatFn ? formatFn(v) : prefix + v.toFixed(decimals) + suffix;
    }

    var reduce =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !global.requestAnimationFrame) {
      el._countVal = targetVal;
      renderVal(targetVal);
      return;
    }

    if (el._countRaf) {
      cancelAnimationFrame(el._countRaf);
    }
    var startVal = typeof el._countVal === "number" ? el._countVal : targetVal * 0.72;
    if (Math.abs(targetVal - startVal) < 0.0001) {
      el._countVal = targetVal;
      renderVal(targetVal);
      return;
    }

    var startTime = performance.now();
    function tick(now) {
      var t = Math.min(1, (now - startTime) / duration);
      var eased = 1 - Math.pow(1 - t, 3.2);
      var cur = startVal + (targetVal - startVal) * eased;
      el._countVal = cur;
      renderVal(cur);
      if (t < 1) {
        el._countRaf = requestAnimationFrame(tick);
      } else {
        el._countVal = targetVal;
        renderVal(targetVal);
        el._countRaf = null;
      }
    }
    el._countRaf = requestAnimationFrame(tick);
  }

  function renderBreadcrumb(rootPrefix, crumbsAttr) {
    var host = document.getElementById("site-breadcrumb");
    if (!host || !crumbsAttr) return;

    // 格式：标签|相对根路径;标签|相对根路径;当前页标签
    var parts = crumbsAttr.split(";");
    var htmlParts = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i].trim();
      if (!seg) continue;
      var pair = seg.split("|");
      var label = pair[0].trim();
      var relPath = pair[1] ? pair[1].trim() : "";

      if (i > 0) {
        htmlParts.push('<span class="breadcrumb-sep" aria-hidden="true">/</span>');
      }
      if (relPath && i < parts.length - 1) {
        htmlParts.push('<a href="' + rootPrefix + relPath + '">' + label + "</a>");
      } else {
        htmlParts.push('<span class="breadcrumb-current">' + label + "</span>");
      }
    }

    host.className = "breadcrumb";
    host.setAttribute("aria-label", "面包屑导航");
    host.innerHTML = htmlParts.join("");
  }

  function renderFooter(rootPrefix) {
    var host = document.getElementById("site-footer");
    if (!host) return;

    var footerText =
      (global.SOLAR_DATA && global.SOLAR_DATA.footerText) ||
      "天体基础物理数据参考 NASA Planetary Fact Sheet 公开资料整理；星球程序化贴图与页面矢量插画均由本项目原创代码（HTML5 Canvas / 内联 SVG）生成，仅用于教学展示。";

    host.className = "site-footer";
    host.innerHTML =
      '<div class="site-footer-inner">' +
      '  <p class="footer-attribution">' + footerText + "</p>" +
      '  <div class="footer-links">' +
      '    <a href="' + rootPrefix + 'index.html">3D 模拟器</a>' +
      '    <a href="' + rootPrefix + 'pages/planets.html">行星总览</a>' +
      '    <a href="' + rootPrefix + 'pages/moons.html">卫星图鉴</a>' +
      '    <a href="' + rootPrefix + 'pages/detail/scale-lab.html">尺度实验室</a>' +
      "  </div>" +
      "</div>";
  }

  /**
   * 通用天体微缩球体 Canvas 绘制器（供主页信息面板与各子页卡片复用，零外链图片）
   * 可选参数 phase 用于主页信息面板的轻量微自转与高光呼吸效果
   */
  function drawPlanetSphere(canvas, item, phase) {
    if (!canvas || !item) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var p = typeof phase === "number" ? phase : 0;
    var drift = Math.sin(p) * 0.14;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var cssW = canvas.clientWidth || canvas.width || 110;
    var cssH = canvas.clientHeight || canvas.height || 110;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    var cx = cssW / 2;
    var cy = cssH / 2;

    // 哈雷彗星专属微缩预览（明亮彗发 + 蓝白双彗尾）
    if (item.id === "halley") {
      var tailGlow = ctx.createLinearGradient(cx - cssW * 0.22, cy - cssH * 0.14, cx + cssW * 0.44, cy + cssH * 0.3);
      tailGlow.addColorStop(0, "rgba(123, 227, 255, 0.85)");
      tailGlow.addColorStop(0.55, "rgba(92, 200, 255, 0.28)");
      tailGlow.addColorStop(1, "rgba(92, 200, 255, 0)");
      ctx.fillStyle = tailGlow;
      ctx.beginPath();
      ctx.moveTo(cx - cssW * 0.16, cy - cssH * 0.12);
      ctx.lineTo(cx + cssW * 0.45, cy + cssH * 0.14);
      ctx.lineTo(cx + cssW * 0.36, cy + cssH * 0.36);
      ctx.closePath();
      ctx.fill();

      var dustGlow = ctx.createLinearGradient(cx - cssW * 0.18, cy - cssH * 0.1, cx + cssW * 0.36, cy + cssH * 0.38);
      dustGlow.addColorStop(0, "rgba(255, 236, 198, 0.55)");
      dustGlow.addColorStop(1, "rgba(255, 236, 198, 0)");
      ctx.fillStyle = dustGlow;
      ctx.beginPath();
      ctx.moveTo(cx - cssW * 0.15, cy - cssH * 0.1);
      ctx.lineTo(cx + cssW * 0.34, cy + cssH * 0.34);
      ctx.lineTo(cx + cssW * 0.18, cy + cssH * 0.44);
      ctx.closePath();
      ctx.fill();

      var hx = cx - cssW * 0.18;
      var hy = cy - cssH * 0.14;
      var comaR = cssW * (0.2 + Math.sin(p * 2.4) * 0.015);
      var coma = ctx.createRadialGradient(hx, hy, 2, hx, hy, comaR);
      coma.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      coma.addColorStop(0.35, "rgba(155, 236, 255, 0.72)");
      coma.addColorStop(1, "rgba(92, 200, 255, 0)");
      ctx.fillStyle = coma;
      ctx.beginPath();
      ctx.arc(hx, hy, comaR, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    var hasRing = !!item.hasRing;
    var r = hasRing ? Math.min(cssW, cssH) * 0.28 : Math.min(cssW, cssH) * 0.36;
    var pal = item.palette || ["#b5d2ff", "#5c90d6", "#2b4d82", "#142647"];

    // 背景辉光（太阳支持呼吸脉动）
    var pulse = item.id === "sun" ? 1 + Math.sin(p * 2.2) * 0.06 : 1;
    var glowR = (item.id === "sun" ? r * 1.65 : r * 1.45) * pulse;
    var glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, glowR);
    if (item.id === "sun") {
      glow.addColorStop(0, "rgba(255, 185, 80, 0.78)");
      glow.addColorStop(0.55, "rgba(255, 94, 26, 0.38)");
      glow.addColorStop(1, "rgba(255, 94, 26, 0)");
    } else {
      glow.addColorStop(0, "rgba(92, 200, 255, 0.22)");
      glow.addColorStop(1, "rgba(92, 200, 255, 0)");
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // 土星后半环
    if (hasRing) {
      drawSaturnRingArc(ctx, cx, cy, r, true);
    }

    // 主球体渐变
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    var grad = ctx.createRadialGradient(
      cx - r * (0.34 - drift * 0.18),
      cy - r * 0.34,
      r * 0.1,
      cx,
      cy,
      r * 1.15
    );
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.42, pal[1]);
    grad.addColorStop(0.78, pal[2]);
    grad.addColorStop(1, pal[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // 特征条纹 / 斑块（随 phase 柔和横移营造自转感）
    var xShift = ((p * 0.22) % 1) * r * 1.4 - r * 0.7;
    if (p === 0) xShift = 0;

    if (item.id === "jupiter" || item.id === "saturn" || item.id === "neptune" || item.id === "uranus") {
      var bandCount = item.id === "jupiter" ? 7 : 5;
      for (var b = 0; b < bandCount; b++) {
        var y = cy - r + ((b + 0.5) * (r * 2)) / bandCount;
        ctx.fillStyle =
          b % 2 === 0 ? "rgba(255, 245, 226, 0.18)" : "rgba(40, 22, 14, 0.18)";
        ctx.fillRect(cx - r, y - r * 0.08, r * 2, r * 0.14);
      }
      if (item.id === "jupiter") {
        ctx.fillStyle = "rgba(196, 78, 44, 0.76)";
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.2 + xShift * 0.5, cy + r * 0.22, r * 0.22, r * 0.12, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (item.id === "earth") {
      ctx.fillStyle = "rgba(54, 162, 102, 0.68)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.22 + xShift * 0.45, cy - r * 0.12, r * 0.35, r * 0.22, 0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + r * 0.26 + xShift * 0.45, cy + r * 0.16, r * 0.26, r * 0.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(240, 248, 255, 0.38)";
      ctx.beginPath();
      ctx.ellipse(cx + xShift * 0.65, cy - r * 0.42, r * 0.48, r * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.id === "mars") {
      ctx.fillStyle = "rgba(240, 246, 255, 0.75)";
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.86, r * 0.36, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.id === "iapetus") {
      ctx.fillStyle = "rgba(24, 20, 18, 0.75)";
      ctx.fillRect(cx - r, cy - r, r, r * 2);
    } else if (item.id !== "sun") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.beginPath();
      ctx.arc(cx - r * 0.24 + xShift * 0.35, cy + r * 0.15, r * 0.16, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.28 + xShift * 0.35, cy - r * 0.22, r * 0.11, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.05 + xShift * 0.35, cy + r * 0.38, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    // 柔和暗面阴影与大气微边缘高光（太阳除外）
    if (item.id !== "sun") {
      var shade = ctx.createRadialGradient(
        cx - r * 0.38,
        cy - r * 0.32,
        r * 0.2,
        cx + r * 0.18,
        cy + r * 0.18,
        r * 1.15
      );
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(0.68, "rgba(2,5,14,0.18)");
      shade.addColorStop(1, "rgba(2,5,14,0.72)");
      ctx.fillStyle = shade;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // 向阳侧大气菲涅尔微亮边
      var rimColor =
        item.id === "earth"
          ? "rgba(110, 210, 255, 0.55)"
          : item.id === "venus" || item.id === "titan"
            ? "rgba(255, 222, 148, 0.45)"
            : item.id === "mars"
              ? "rgba(255, 162, 118, 0.38)"
              : item.id === "neptune" || item.id === "uranus"
                ? "rgba(128, 226, 255, 0.48)"
                : "rgba(235, 244, 255, 0.28)";
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = Math.max(1.2, r * 0.048);
      ctx.beginPath();
      ctx.arc(cx, cy, r - ctx.lineWidth * 0.45, Math.PI * 0.92, Math.PI * 1.68);
      ctx.stroke();
    }

    ctx.restore();

    // 土星前半环
    if (hasRing) {
      drawSaturnRingArc(ctx, cx, cy, r, false);
    }
  }

  function drawSaturnRingArc(ctx, cx, cy, r, isBack) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.34);
    ctx.scale(1, 0.34);

    var start = isBack ? Math.PI : 0;
    var end = isBack ? Math.PI * 2 : Math.PI;

    // B 环（致密亮环）
    ctx.lineWidth = r * 0.25;
    ctx.strokeStyle = "rgba(242, 222, 176, 0.78)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.5, start, end);
    ctx.stroke();

    // 卡西尼环缝暗隙
    ctx.lineWidth = r * 0.06;
    ctx.strokeStyle = "rgba(8, 12, 24, 0.72)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.72, start, end);
    ctx.stroke();

    // A 环（外层冰环）
    ctx.lineWidth = r * 0.14;
    ctx.strokeStyle = "rgba(216, 196, 156, 0.58)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, start, end);
    ctx.stroke();

    ctx.restore();
  }

  function initCommonUI() {
    var body = document.body;
    if (!body) return;

    var depth = parseInt(body.getAttribute("data-depth") || "0", 10);
    var activeNav = body.getAttribute("data-nav") || "home";
    var showScaleBadge = body.getAttribute("data-scale-badge") === "true";
    var crumbsAttr = body.getAttribute("data-breadcrumb") || "";
    var rootPrefix = getRootPrefix(depth);
    var txMeta = consumeTransitionMeta();

    renderHeader(rootPrefix, activeNav, showScaleBadge, txMeta);
    renderBreadcrumb(rootPrefix, crumbsAttr);
    renderFooter(rootPrefix);
    initPageTransitions(txMeta);
    initSpotlightSurfaces();
    initShootingStars();
    initTracingBeam();
    initClickSpark();
    initDecryptedKickers();
  }

  global.SOLAR_UI = {
    getRootPrefix: getRootPrefix,
    drawPlanetSphere: drawPlanetSphere,
    animateNumber: animateNumber
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommonUI);
  } else {
    initCommonUI();
  }
})(window);
