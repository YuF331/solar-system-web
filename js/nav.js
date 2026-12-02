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

  function renderHeader(rootPrefix, activeNav, showScaleBadge) {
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
      '  <nav class="site-nav" aria-label="全站主导航">' + navHtml + "</nav>" +
      '  <div class="header-right">' + rightHtml + "</div>" +
      "</div>";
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
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // 柔和暗面阴影（太阳除外）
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
      shade.addColorStop(1, "rgba(2,5,14,0.68)");
      ctx.fillStyle = shade;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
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

    ctx.lineWidth = r * 0.24;
    ctx.strokeStyle = "rgba(235, 212, 162, 0.72)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.54, start, end);
    ctx.stroke();

    ctx.lineWidth = r * 0.12;
    ctx.strokeStyle = "rgba(205, 182, 138, 0.55)";
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.92, start, end);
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

    renderHeader(rootPrefix, activeNav, showScaleBadge);
    renderBreadcrumb(rootPrefix, crumbsAttr);
    renderFooter(rootPrefix);
  }

  global.SOLAR_UI = {
    getRootPrefix: getRootPrefix,
    drawPlanetSphere: drawPlanetSphere
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommonUI);
  } else {
    initCommonUI();
  }
})(window);
