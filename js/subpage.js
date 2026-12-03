/* ==========================================================================
   《深空漫游：3D 太阳系交互探索站》 - 二/三级页面轻量交互逻辑 (js/subpage.js)
   覆盖全部 8 个子页：筛选、排序、比例切换、分层剖面、双星对比、土星环、宜居筛选、换算器
   ========================================================================== */

(function (global) {
  "use strict";

  var DATA = global.SOLAR_DATA;
  var UI = global.SOLAR_UI;

  function getQueryParam(key) {
    try {
      var params = new URLSearchParams(global.location.search);
      return params.get(key) || "";
    } catch (e) {
      return "";
    }
  }

  function renderAllCanvases(container) {
    if (!UI || !UI.drawPlanetSphere) return;
    var canvases = (container || document).querySelectorAll("canvas[data-sphere-id]");
    for (var i = 0; i < canvases.length; i++) {
      var c = canvases[i];
      var id = c.getAttribute("data-sphere-id");
      var item = DATA.getAnyById(id);
      if (item) UI.drawPlanetSphere(c, item);
    }
  }

  /* ========================================================================
     二级页 1：planets.html（分类筛选 + 距日/直径排序）
     ======================================================================== */
  function initPlanetsPage() {
    var grid = document.getElementById("planets-grid");
    var filterGroup = document.getElementById("planet-filters");
    var sortGroup = document.getElementById("planet-sorts");
    var countEl = document.getElementById("planets-count");
    if (!grid) return;

    var state = { filter: "all", sort: "distance" };
    var rootPrefix = UI.getRootPrefix(1);

    function render() {
      var list = DATA.bodies.filter(function (b) {
        return state.filter === "all" || b.category === state.filter;
      });

      list.sort(function (a, b) {
        if (state.sort === "diameter") {
          return b.diameterKm - a.diameterKm;
        }
        return a.distanceAU - b.distanceAU;
      });

      if (countEl) {
        countEl.textContent = "共展示 " + list.length + " 颗天体";
      }

      grid.classList.toggle("cards-grid--two", list.length === 2);

      grid.innerHTML = list
        .map(function (b) {
          // 太阳作为系统中心与 99.86% 质量主宰，采用全景横幅主卡（构成 1 + 4 + 4 太阳系架构网格）
          if (b.id === "sun") {
            return (
              '<article class="body-card body-card--hero-sun beam-border glass-panel">' +
              '  <div class="hero-sun-main">' +
              '    <canvas class="card-sphere card-sphere--lg" width="96" height="96" data-sphere-id="' + b.id + '"></canvas>' +
              '    <div class="hero-sun-copy">' +
              '      <div class="card-title-row">' +
              '        <h2 class="card-title">' + b.name + " · 太阳系绝对引力核心</h2>" +
              '        <span class="badge ' + b.badgeClass + '">' + b.categoryLabel + "</span>" +
              "      </div>" +
              '      <span class="card-en">' + b.en + " · 占据全太阳系 99.86% 总质量</span>" +
              '      <p class="card-desc" style="margin-top:6px;">' + b.summary + "</p>" +
              "    </div>" +
              "  </div>" +
              '  <div class="hero-sun-metrics">' +
              '    <div class="card-specs card-specs--4col tabular">' +
              '      <div class="spec-box"><span class="spec-label">平均直径</span><span class="spec-val">' + b.diameterText + "</span></div>" +
              '      <div class="spec-box"><span class="spec-label">恒星质量</span><span class="spec-val">' + b.massText + "</span></div>" +
              '      <div class="spec-box"><span class="spec-label">银心公转</span><span class="spec-val">' + b.orbitalPeriodText + "</span></div>" +
              '      <div class="spec-box"><span class="spec-label">光球温度</span><span class="spec-val">' + b.tempText + "</span></div>" +
              "    </div>" +
              '    <div class="card-footer">' +
              '      <span class="spec-label">点击进入太阳五层可交互剖面与热核聚变物理档案</span>' +
              '      <a class="btn-primary" href="' + rootPrefix + b.detailPath + '">探索太阳五层剖面 →</a>' +
              "    </div>" +
              "  </div>" +
              "</article>"
            );
          }

          return (
            '<article class="body-card glass-panel">' +
            '  <div class="card-top">' +
            '    <canvas class="card-sphere" width="72" height="72" data-sphere-id="' + b.id + '"></canvas>' +
            '    <div class="card-meta">' +
            '      <div class="card-title-row">' +
            '        <h2 class="card-title">' + b.name + "</h2>" +
            '        <span class="badge ' + b.badgeClass + '">' + b.categoryLabel + "</span>" +
            "      </div>" +
            '      <span class="card-en">' + b.en + "</span>" +
            "    </div>" +
            "  </div>" +
            '  <p class="card-desc">' + b.summary + "</p>" +
            '  <div class="card-specs tabular">' +
            '    <div class="spec-box"><span class="spec-label">平均直径</span><span class="spec-val">' + b.diameterText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">距日距离</span><span class="spec-val">' + b.distanceText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">公转周期</span><span class="spec-val">' + b.orbitalPeriodText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">平均温度</span><span class="spec-val">' + b.tempText + "</span></div>" +
            "  </div>" +
            '  <div class="card-footer">' +
            '    <span class="spec-label tabular">质量：' + b.massText + "</span>" +
            '    <a class="card-link" href="' + rootPrefix + b.detailPath + '">深度档案 →</a>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");

      renderAllCanvases(grid);
    }

    if (filterGroup) {
      filterGroup.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-filter]");
        if (!btn) return;
        state.filter = btn.getAttribute("data-filter");
        filterGroup.querySelectorAll(".pill-btn").forEach(function (el) {
          el.classList.toggle("is-active", el === btn);
        });
        render();
      });
    }

    if (sortGroup) {
      sortGroup.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-sort]");
        if (!btn) return;
        state.sort = btn.getAttribute("data-sort");
        sortGroup.querySelectorAll(".pill-btn").forEach(function (el) {
          el.classList.toggle("is-active", el === btn);
        });
        render();
      });
    }

    render();
  }

  /* ========================================================================
     二级页 2：moons.html（按母星筛选 12 颗卫星 + 小行星带 SVG 点击高亮）
     ======================================================================== */
  function initMoonsPage() {
    var grid = document.getElementById("moons-grid");
    var filterGroup = document.getElementById("moon-parent-filters");
    var countEl = document.getElementById("moons-count");
    if (!grid) return;

    var currentParent = "all";
    var rootPrefix = UI.getRootPrefix(1);

    function render() {
      var list = DATA.moons.filter(function (m) {
        return currentParent === "all" || m.parentId === currentParent;
      });

      if (countEl) {
        countEl.textContent = "共展示 " + list.length + " 颗主要卫星";
      }

      grid.innerHTML = list
        .map(function (m) {
          var habBadge = m.habitable
            ? '<span class="badge badge--habitable">宜居潜力</span>'
            : '<span class="badge badge--moon">' + m.parentName + "卫星</span>";
          return (
            '<article class="body-card glass-panel">' +
            '  <div class="card-top">' +
            '    <canvas class="card-sphere" width="72" height="72" data-sphere-id="' + m.id + '"></canvas>' +
            '    <div class="card-meta">' +
            '      <div class="card-title-row">' +
            '        <h2 class="card-title">' + m.name + "</h2>" +
            habBadge +
            "      </div>" +
            '      <span class="card-en">' + m.en + " · 绕行" + m.parentName + "</span>" +
            "    </div>" +
            "  </div>" +
            '  <p class="card-desc">' + m.summary + "</p>" +
            '  <div class="card-specs tabular">' +
            '    <div class="spec-box"><span class="spec-label">平均直径</span><span class="spec-val">' + m.diameterText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">轨道周期</span><span class="spec-val">' + m.orbitalPeriodText + "</span></div>" +
            "  </div>" +
            '  <div class="card-footer">' +
            '    <span class="spec-label">' + m.feature + "</span>" +
            '    <a class="card-link" href="' + rootPrefix + m.detailPath + '">查看档案 →</a>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");

      renderAllCanvases(grid);
    }

    if (filterGroup) {
      filterGroup.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-parent]");
        if (!btn) return;
        currentParent = btn.getAttribute("data-parent");
        filterGroup.querySelectorAll(".pill-btn").forEach(function (el) {
          el.classList.toggle("is-active", el === btn);
        });
        render();
      });
    }

    // 主小行星带 SVG 点击交互
    var beltZone = document.getElementById("svg-asteroid-belt-zone");
    var beltPanel = document.getElementById("asteroid-belt-readout");
    var beltStatus = document.getElementById("belt-status-badge");
    var beltActivated = false;

    function selectBelt(highlight) {
      beltActivated = highlight;
      if (beltZone) {
        beltZone.setAttribute("stroke", highlight ? "#5cc8ff" : "rgba(182, 174, 160, 0.52)");
        beltZone.setAttribute("stroke-width", highlight ? "28" : "24");
      }
      if (beltStatus) {
        beltStatus.textContent = highlight ? "已选中高亮：2.2 – 3.2 AU 主小行星带" : "点击火星外侧环带查看详情";
      }
      if (beltPanel) {
        var ab = DATA.asteroidBelt;
        beltPanel.innerHTML =
          "<h3>" + ab.name + "</h3>" +
          "<p>" + ab.origin + "</p>" +
          '<div class="card-specs tabular">' +
          '  <div class="spec-box"><span class="spec-label">空间分布</span><span class="spec-val">' + ab.location + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">估计总量</span><span class="spec-val">' + ab.totalMass + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">天体规模</span><span class="spec-val">' + ab.countText + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">最大成员</span><span class="spec-val">' + ab.largestBody + "</span></div>" +
          "</div>";
      }
    }

    if (beltZone) {
      beltZone.addEventListener("click", function () {
        selectBelt(!beltActivated);
      });
      // 默认展示信息，点击可高亮切换
      selectBelt(true);
    }

    // 哈雷彗星（1P/Halley）轨道节点交互与 ?body=halley 自动定位
    var halleySection = document.getElementById("halley-section");
    var halleyReadout = document.getElementById("halley-readout");
    var halleyBtns = document.getElementById("halley-phase-buttons");
    var halleyData = DATA.getCometById ? DATA.getCometById("halley") : null;

    var HALLEY_PHASES = {
      perihelion: {
        title: "近日点过境（0.59 AU · 位于金星与水星轨道间）",
        speed: "约 54.6 km/s（极高速掠日）",
        activity: "强烈太阳辐射加热彗核，冰物质剧烈升华，形成长达数千万公里的蓝色离子尾与明亮尘埃尾。",
        timeNote: "上次近日点：1986 年 2 月 9 日；下次近日点：2061 年 7 月 28 日。"
      },
      current: {
        title: "2026 年现状：已调头踏上回归内太阳系之旅",
        speed: "约 1.1 km/s（正在太阳引力作用下缓慢加速）",
        activity: "目前位于海王星轨道外侧约 34.5 AU 的深冷空间，冰质彗核处于休眠态，预计 2061 年夏季再度点亮地球夜空。",
        timeNote: "距 2061 年回归还有约 35 年，许多现代观测者一生将有机会两次见证其光芒。"
      },
      aphelion: {
        title: "远日点折返（35.1 AU · 越过海王星轨道）",
        speed: "约 0.91 km/s（轨道运行最慢处）",
        activity: "2023 年 12 月刚抵达本次周期的远日点，表面温度跌至约 -203 °C，彗发与彗尾完全消散，化作漆黑冰岩碎块。",
        timeNote: "轨道偏心率高达 0.967，且倾角 162.3° 呈逆行公转。"
      }
    };

    function selectHalleyPhase(phaseKey) {
      var info = HALLEY_PHASES[phaseKey] || HALLEY_PHASES.perihelion;
      if (halleyBtns) {
        halleyBtns.querySelectorAll("button[data-phase]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-phase") === phaseKey);
        });
      }
      document.querySelectorAll("[data-halley-node]").forEach(function (node) {
        var active = node.getAttribute("data-halley-node") === phaseKey;
        var ring = node.querySelector("circle");
        if (ring) {
          ring.setAttribute("stroke", active ? "#ffffff" : "#7be3ff");
          ring.setAttribute("stroke-width", active ? "2.8" : "1.5");
        }
      });
      if (halleyReadout && halleyData) {
        halleyReadout.innerHTML =
          '<div class="card-title-row">' +
          "  <h3>" + info.title + "</h3>" +
          '  <span class="badge badge--ice">1P/Halley</span>' +
          "</div>" +
          "<p>" + info.activity + "</p>" +
          '<div class="card-specs tabular">' +
          '  <div class="spec-box"><span class="spec-label">彗核尺寸</span><span class="spec-val">' + halleyData.diameterText + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">当前节点速度</span><span class="spec-val">' + info.speed + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">回归周期</span><span class="spec-val">' + halleyData.orbitalPeriodText + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">轨道特征</span><span class="spec-val">' + halleyData.inclinationText + "</span></div>" +
          "</div>" +
          '<p class="section-sub" style="margin-top:4px;">' + info.timeNote + "</p>";
      }
    }

    if (halleyBtns) {
      halleyBtns.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-phase]");
        if (btn) selectHalleyPhase(btn.getAttribute("data-phase"));
      });
    }
    document.querySelectorAll("[data-halley-node]").forEach(function (node) {
      node.addEventListener("click", function () {
        selectHalleyPhase(node.getAttribute("data-halley-node"));
      });
    });
    if (halleyReadout) selectHalleyPhase("perihelion");

    if (getQueryParam("body") === "halley" && halleySection) {
      halleySection.classList.add("section-highlight-glow");
      setTimeout(function () {
        halleySection.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 160);
    }

    render();
  }

  /* ========================================================================
     二级页 3：lab.html（视觉压缩 vs 真实比例对比条）
     ======================================================================== */
  function initLabPage() {
    var container = document.getElementById("scale-compare-stage");
    var modeBtns = document.getElementById("scale-mode-toggle");
    var modeNote = document.getElementById("scale-mode-note");
    if (!container) return;

    var mode = "compressed"; // compressed | real

    function render() {
      var sunDiam = DATA.getBodyById("sun").diameterKm;
      if (modeNote) {
        modeNote.textContent =
          mode === "real"
            ? "真实直径比例：以太阳直径（1,392,700 km）为 100%，地球仅占 0.91%，水星仅占 0.35%。"
            : "视觉压缩模型：为了在 3D 场景与科普视图中同时辨认九大天体，对小行星直径进行了对数级放大。";
      }

      container.innerHTML = DATA.bodies
        .map(function (b) {
          var pct;
          var extraText;
          if (mode === "real") {
            pct = (b.diameterKm / sunDiam) * 100;
            extraText = b.id === "sun" ? "100% 基准" : pct.toFixed(2) + "% 太阳直径";
          } else {
            // 视觉压缩比例（与 3D 场景 scene.radius 保持一致）
            pct = (b.scene.radius / 6.2) * 100;
            extraText = b.diameterText;
          }

          return (
            '<div class="scale-track-row">' +
            '  <div class="scale-body-name">' +
            '    <span class="scale-dot" style="background:' + b.color + '"></span>' +
            "    <span>" + b.name + "</span>" +
            "  </div>" +
            '  <div class="scale-bar-wrap">' +
            '    <div class="scale-bar-fill" style="width:' + Math.max(pct, 0.5).toFixed(2) + "%;background:linear-gradient(90deg," + b.color + "," + b.accentColor + ')"></div>' +
            "  </div>" +
            '  <div class="scale-bar-metric tabular">' + extraText + "</div>" +
            "</div>"
          );
        })
        .join("");
    }

    if (modeBtns) {
      modeBtns.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-mode]");
        if (!btn) return;
        mode = btn.getAttribute("data-mode");
        modeBtns.querySelectorAll(".pill-btn").forEach(function (el) {
          el.classList.toggle("is-active", el === btn);
        });
        render();
      });
    }

    render();
  }

  /* ========================================================================
     三级页 1：detail/sun.html（可点击 SVG 太阳分层剖面图）
     ======================================================================== */
  function initSunPage() {
    var readout = document.getElementById("sun-layer-readout");
    var btnsWrap = document.getElementById("sun-layer-buttons");
    var statsWrap = document.getElementById("sun-core-stats");
    if (!readout) return;

    var sun = DATA.getBodyById("sun");
    if (statsWrap && sun) {
      var specs = [
        ["平均直径", sun.diameterText],
        ["恒星质量", sun.massText],
        ["距日位置", sun.distanceText],
        ["银心公转", sun.orbitalPeriodText],
        ["赤道自转", sun.rotationText],
        ["光球温度", sun.tempText]
      ];
      statsWrap.innerHTML = specs
        .map(function (s) {
          return (
            '<div class="spec-box"><span class="spec-label">' +
            s[0] +
            '</span><span class="spec-val tabular">' +
            s[1] +
            "</span></div>"
          );
        })
        .join("");
    }

    function selectLayer(layerId) {
      var found = null;
      for (var i = 0; i < DATA.sunLayers.length; i++) {
        if (DATA.sunLayers[i].id === layerId) {
          found = DATA.sunLayers[i];
          break;
        }
      }
      if (!found) found = DATA.sunLayers[0];

      // 同步 SVG 圈层高亮与右侧引线标注框高亮
      document.querySelectorAll("[data-sun-layer]").forEach(function (el) {
        var active = el.getAttribute("data-sun-layer") === found.id;
        el.setAttribute("stroke", active ? "#5cc8ff" : "rgba(255, 224, 168, 0.3)");
        el.setAttribute("stroke-width", active ? "3.5" : "1.2");
        el.style.opacity = active ? "1" : "0.78";
      });

      document.querySelectorAll("[data-sun-callout]").forEach(function (grp) {
        var active = grp.getAttribute("data-sun-callout") === found.id;
        var rect = grp.querySelector("rect");
        var line = grp.querySelector("polyline");
        var dot = grp.querySelector("circle");
        var title = grp.querySelector("text");
        if (rect) {
          rect.setAttribute("stroke", active ? "rgba(92, 200, 255, 0.78)" : "rgba(140, 185, 255, 0.22)");
          rect.setAttribute("stroke-width", active ? "1.4" : "1");
          rect.setAttribute("fill", active ? "rgba(10, 24, 48, 0.96)" : "rgba(7, 12, 24, 0.88)");
        }
        if (line) {
          line.setAttribute("stroke", active ? "rgba(92, 200, 255, 0.88)" : "rgba(255, 210, 148, 0.44)");
          line.setAttribute("stroke-width", active ? "1.5" : "1.05");
        }
        if (dot) {
          dot.setAttribute("fill", active ? "#5cc8ff" : "#ffb86c");
        }
        if (title) {
          title.setAttribute("fill", active ? "#94e4ff" : "#eef4ff");
        }
      });

      // 同步按钮高亮
      if (btnsWrap) {
        btnsWrap.querySelectorAll("button[data-layer]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-layer") === found.id);
        });
      }

      readout.innerHTML =
        '<div class="card-title-row">' +
        "  <h3>" + found.name + "（" + found.en + "）</h3>" +
        '  <span class="badge badge--star">当前选中圈层</span>' +
        "</div>" +
        "<p>" + found.desc + "</p>" +
        '<div class="card-specs tabular">' +
        '  <div class="spec-box"><span class="spec-label">典型温度</span><span class="spec-val">' + found.temp + "</span></div>" +
        '  <div class="spec-box"><span class="spec-label">空间厚度</span><span class="spec-val">' + found.thickness + "</span></div>" +
        '  <div class="spec-box"><span class="spec-label">物质密度</span><span class="spec-val">' + found.density + "</span></div>" +
        '  <div class="spec-box"><span class="spec-label">圈层色调</span><span class="spec-val"><span class="scale-dot" style="display:inline-block;vertical-align:middle;margin-right:6px;background:' + found.color + '"></span>热辐射光谱</span></div>' +
        "</div>";
    }

    document.querySelectorAll("[data-sun-layer]").forEach(function (el) {
      el.addEventListener("click", function () {
        selectLayer(el.getAttribute("data-sun-layer"));
      });
    });

    if (btnsWrap) {
      btnsWrap.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-layer]");
        if (!btn) return;
        selectLayer(btn.getAttribute("data-layer"));
      });
    }

    selectLayer("core");
  }

  /* ========================================================================
     三级页 2：detail/terrestrial.html（类地行星双星参数对比器）
     ======================================================================== */
  function initTerrestrialPage() {
    var selA = document.getElementById("select-planet-a");
    var selB = document.getElementById("select-planet-b");
    var profilesWrap = document.getElementById("versus-profiles");
    var sizeStage = document.getElementById("versus-size-stage");
    var rowsWrap = document.getElementById("compare-rows");
    var presetsWrap = document.getElementById("versus-presets");
    if (!selA || !selB || !rowsWrap) return;

    var terrestrials = DATA.bodies.filter(function (b) {
      return b.category === "terrestrial";
    });
    var ids = terrestrials.map(function (b) {
      return b.id;
    });

    var optionsHtml = terrestrials
      .map(function (b) {
        return '<option value="' + b.id + '">' + b.name + "（" + b.en + "）</option>";
      })
      .join("");
    selA.innerHTML = optionsHtml;
    selB.innerHTML = optionsHtml;

    // 根据 URL 参数 ?body= 自动设定对比项 A
    var queryBody = getQueryParam("body");
    if (ids.indexOf(queryBody) !== -1) {
      selA.value = queryBody;
      selB.value = queryBody === "earth" ? "mars" : "earth";
    } else {
      selA.value = "earth";
      selB.value = "mars";
    }

    function render() {
      var a = DATA.getBodyById(selA.value) || terrestrials[2];
      var b = DATA.getBodyById(selB.value) || terrestrials[3];

      if (profilesWrap) {
        profilesWrap.innerHTML = [
          { item: a, tag: "对比项 A", accent: "badge--terrestrial" },
          { item: b, tag: "对比项 B", accent: "badge--star" }
        ]
          .map(function (pair) {
            return (
              '<article class="body-card glass-panel">' +
              '  <div class="card-top">' +
              '    <canvas class="card-sphere" width="72" height="72" data-sphere-id="' + pair.item.id + '"></canvas>' +
              '    <div class="card-meta">' +
              '      <div class="card-title-row">' +
              '        <h2 class="card-title">' + pair.item.name + "</h2>" +
              '        <span class="badge ' + pair.accent + '">' + pair.tag + "</span>" +
              "      </div>" +
              '      <span class="card-en">' + pair.item.en + " · " + pair.item.distanceText + "</span>" +
              "    </div>" +
              "  </div>" +
              '  <p class="card-desc">' + pair.item.summary + "</p>" +
              "</article>"
            );
          })
          .join("");
        renderAllCanvases(profilesWrap);
      }

      // 真实直径比例并排可视化对照
      if (sizeStage) {
        var maxD = Math.max(a.diameterKm, b.diameterKm);
        var pxA = Math.max(44, Math.round((a.diameterKm / maxD) * 124));
        var pxB = Math.max(44, Math.round((b.diameterKm / maxD) * 124));
        var ratioText =
          a.diameterKm >= b.diameterKm
            ? a.name + "直径约为" + b.name + "的 " + (a.diameterKm / b.diameterKm).toFixed(2) + " 倍"
            : b.name + "直径约为" + a.name + "的 " + (b.diameterKm / a.diameterKm).toFixed(2) + " 倍";

        sizeStage.innerHTML =
          '<div class="versus-size-header">' +
          '  <span class="compare-row-title">真实物理直径等比视觉对照</span>' +
          '  <span class="badge badge--terrestrial tabular">' + ratioText + "</span>" +
          "</div>" +
          '<div class="versus-size-orbs">' +
          '  <div class="versus-orb-item">' +
          '    <div class="versus-orb-wrap"><canvas style="width:' + pxA + "px;height:" + pxA + 'px;" width="' + pxA + '" height="' + pxA + '" data-sphere-id="' + a.id + '"></canvas></div>' +
          '    <span class="versus-orb-caption tabular">' + a.name + " · " + a.diameterText + "</span>" +
          "  </div>" +
          '  <div class="versus-orb-item">' +
          '    <div class="versus-orb-wrap"><canvas style="width:' + pxB + "px;height:" + pxB + 'px;" width="' + pxB + '" height="' + pxB + '" data-sphere-id="' + b.id + '"></canvas></div>' +
          '    <span class="versus-orb-caption tabular">' + b.name + " · " + b.diameterText + "</span>" +
          "  </div>" +
          "</div>";
        renderAllCanvases(sizeStage);
      }

      // 六项核心指标动态水平柱状图
      var metrics = [
        {
          label: "平均直径",
          valA: a.diameterKm,
          valB: b.diameterKm,
          textA: a.diameterText,
          textB: b.diameterText,
          max: Math.max(a.diameterKm, b.diameterKm, 12742)
        },
        {
          label: "天体质量",
          valA: a.massKg,
          valB: b.massKg,
          textA: a.massText,
          textB: b.massText,
          max: Math.max(a.massKg, b.massKg, 5.97e24)
        },
        {
          label: "距日平均距离",
          valA: a.distanceAU,
          valB: b.distanceAU,
          textA: a.distanceText,
          textB: b.distanceText,
          max: Math.max(a.distanceAU, b.distanceAU, 1.52)
        },
        {
          label: "公转周期",
          valA: a.orbitalPeriodDays,
          valB: b.orbitalPeriodDays,
          textA: a.orbitalPeriodText,
          textB: b.orbitalPeriodText,
          max: Math.max(a.orbitalPeriodDays, b.orbitalPeriodDays, 687)
        },
        {
          label: "自转周期时长（绝对值）",
          valA: Math.abs(a.rotationHours),
          valB: Math.abs(b.rotationHours),
          textA: a.rotationText,
          textB: b.rotationText,
          max: Math.max(Math.abs(a.rotationHours), Math.abs(b.rotationHours), 25)
        },
        {
          label: "表面平均温度（-100°C 至 500°C 标尺）",
          valA: a.tempC + 100,
          valB: b.tempC + 100,
          textA: a.tempText,
          textB: b.tempText,
          max: 600
        }
      ];

      rowsWrap.innerHTML = metrics
        .map(function (m) {
          var pctA = Math.max(3, Math.min(100, (m.valA / m.max) * 100));
          var pctB = Math.max(3, Math.min(100, (m.valB / m.max) * 100));
          return (
            '<div class="compare-row">' +
            '  <div class="compare-row-head">' +
            '    <span class="compare-row-title">' + m.label + "</span>" +
            "  </div>" +
            '  <div class="compare-bars tabular">' +
            '    <div class="compare-bar-line">' +
            "      <span>" + a.name + "</span>" +
            '      <div class="compare-bar-track"><div class="compare-bar-inner compare-bar-inner--a" style="width:' + pctA.toFixed(1) + '%"></div></div>' +
            '      <span class="compare-bar-val">' + m.textA + "</span>" +
            "    </div>" +
            '    <div class="compare-bar-line">' +
            "      <span>" + b.name + "</span>" +
            '      <div class="compare-bar-track"><div class="compare-bar-inner compare-bar-inner--b" style="width:' + pctB.toFixed(1) + '%"></div></div>' +
            '      <span class="compare-bar-val">' + m.textB + "</span>" +
            "    </div>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("");
    }

    selA.addEventListener("change", render);
    selB.addEventListener("change", render);

    if (presetsWrap) {
      presetsWrap.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-pair]");
        if (!btn) return;
        var pair = btn.getAttribute("data-pair").split(",");
        if (pair.length === 2) {
          selA.value = pair[0];
          selB.value = pair[1];
          render();
        }
      });
    }

    render();
    initEarthGeographyModule();
  }

  /* ========================================================================
     地球深度地理与人教版太阳高度角交互模块（挂载于 terrestrial.html）
     ======================================================================== */
  function initEarthGeographyModule() {
    var worldSvg = document.getElementById("earth-world-map");
    var geoReadout = document.getElementById("earth-geo-readout");
    var geoQuickPills = document.getElementById("geo-quick-pills");
    var trajSvg = document.getElementById("subsolar-trajectory-svg");
    var daySlider = document.getElementById("day-of-year-slider");
    var termPills = document.getElementById("solar-term-pills");
    var dateReadout = document.getElementById("current-date-readout");
    var subsolarBar = document.getElementById("subsolar-status-bar");
    var btnPlayYear = document.getElementById("btn-play-year");
    var cityPills = document.getElementById("city-lat-pills");
    var latSlider = document.getElementById("observer-lat-slider");
    var latReadout = document.getElementById("observer-lat-readout");
    var altBox = document.getElementById("altitude-result-box");
    var elevSvg = document.getElementById("solar-elevation-svg");

    if (!worldSvg || !DATA.earthGeo) return;
    var GEO = DATA.earthGeo;

    function fmtDegMin(val) {
      var abs = Math.abs(val);
      var d = Math.floor(abs);
      var m = Math.round((abs - d) * 60);
      if (m === 60) {
        d += 1;
        m = 0;
      }
      return d + "°" + (m < 10 ? "0" : "") + m + "′";
    }

    function fmtLatLabel(lat) {
      if (Math.abs(lat) < 0.05) return "赤道 0°00′";
      return (lat > 0 ? "北纬 " : "南纬 ") + fmtDegMin(lat);
    }

    function dayToMonthDay(day) {
      var mdays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      var rem = Math.max(1, Math.min(365, Math.round(day)));
      for (var m = 0; m < 12; m++) {
        if (rem <= mdays[m]) return (m + 1) + " 月 " + rem + " 日";
        rem -= mdays[m];
      }
      return "12 月 31 日";
    }

    /* ---------------- 1. 交互式 1:50m 高精世界七大洲 / 四大洋 / 重点岛屿 / 重要纬线地图 ---------------- */
    function lonX(lon) {
      return ((lon + 180) / 360) * 720;
    }
    function latY(lat) {
      return ((90 - lat) / 180) * 360;
    }

    function flatPtsToSvgPath(pts) {
      var segs = [];
      for (var i = 0; i < pts.length; i += 2) {
        segs.push((i === 0 ? "M" : "L") + lonX(pts[i]).toFixed(1) + " " + latY(pts[i + 1]).toFixed(1));
      }
      segs.push("Z");
      return segs.join(" ");
    }

    var mapParts = [];
    // 经纬网暗线
    for (var glon = -150; glon <= 150; glon += 30) {
      mapParts.push('<line x1="' + lonX(glon).toFixed(1) + '" y1="0" x2="' + lonX(glon).toFixed(1) + '" y2="360" stroke="rgba(140,185,255,0.08)" stroke-width="0.8"/>');
    }

    // 绘制 117 处 1:50m 真实陆地与重点岛屿（包含中国台湾岛、海南岛、日本、英国、马达加斯加等）
    var land50m = DATA.earthLand50m || { polygons: [], holes: [] };
    (land50m.polygons || []).forEach(function (poly) {
      var dStr = flatPtsToSvgPath(poly.pts);
      // 亚欧非大陆附带里海内陆水域抠洞
      if (poly.c === "afro-eurasia" && land50m.holes && land50m.holes.length) {
        land50m.holes.forEach(function (hl) {
          dStr += " " + flatPtsToSvgPath(hl.pts);
        });
      }
      var isIce = poly.c === "antarctica" || poly.id === "greenland";
      var isKeyIsland = !!poly.id;
      var gType = isKeyIsland ? "island" : "continent";
      var gId = isKeyIsland ? poly.id : poly.c;
      var cls = "map-continent" + (isIce ? " map-continent--ice" : "");

      mapParts.push(
        '<path class="' +
          cls +
          '" fill-rule="evenodd" data-geo-type="' +
          gType +
          '" data-geo-id="' +
          gId +
          '" data-continent="' +
          poly.c +
          '" d="' +
          dStr +
          '"><title>' +
          poly.n +
          "</title></path>"
      );
    });

    // 五条重要纬线（北极圈、北回归线、赤道、南回归线、南极圈）
    var latDrawList = [
      { id: "arctic-circle", lat: 66.567, label: "北极圈 66°34′N", color: "#8fc4ff", dash: "4 4" },
      { id: "tropic-cancer", lat: 23.433, label: "北回归线 23°26′N", color: "#ffc766", dash: "5 4" },
      { id: "equator", lat: 0, label: "赤道 0°", color: "#5cc8ff", dash: "" },
      { id: "tropic-capricorn", lat: -23.433, label: "南回归线 23°26′S", color: "#ffc766", dash: "5 4" },
      { id: "antarctic-circle", lat: -66.567, label: "南极圈 66°34′S", color: "#8fc4ff", dash: "4 4" }
    ];
    latDrawList.forEach(function (item) {
      var y = latY(item.lat).toFixed(1);
      mapParts.push(
        '<g class="map-lat-line" data-geo-type="lat" data-geo-id="' + item.id + '">' +
        '  <line x1="0" y1="' + y + '" x2="720" y2="' + y + '" stroke="transparent" stroke-width="10"/>' +
        '  <line x1="0" y1="' + y + '" x2="720" y2="' + y + '" stroke="' + item.color + '" stroke-width="' + (item.lat === 0 ? "1.6" : "1.1") + '" ' + (item.dash ? 'stroke-dasharray="' + item.dash + '"' : "") + ' stroke-opacity="0.82"/>' +
        '  <text x="10" y="' + (parseFloat(y) - 4).toFixed(1) + '" fill="' + item.color + '" font-size="10.5" font-weight="600">' + item.label + "</text>" +
        "</g>"
      );
    });

    // 南北极点点击标记
    mapParts.push(
      '<g class="map-ocean-tag" data-geo-type="lat" data-geo-id="north-pole">' +
      '  <circle cx="360" cy="8" r="5" fill="#5cc8ff" stroke="#ffffff" stroke-width="1.2"/>' +
      '  <text x="372" y="12" fill="#cfeaff" font-size="10.5" font-weight="600">北极点 90°N</text>' +
      "</g>"
    );
    mapParts.push(
      '<g class="map-ocean-tag" data-geo-type="lat" data-geo-id="south-pole">' +
      '  <circle cx="360" cy="352" r="5" fill="#9eb8ff" stroke="#ffffff" stroke-width="1.2"/>' +
      '  <text x="372" y="355" fill="#cfeaff" font-size="10.5" font-weight="600">南极点 90°S</text>' +
      "</g>"
    );

    // 中国台湾岛与海南岛高亮注记（可直接点击）
    mapParts.push(
      '<g class="map-ocean-tag" data-geo-type="island" data-geo-id="taiwan">' +
      '  <circle cx="' + lonX(121.0).toFixed(1) + '" cy="' + latY(23.6).toFixed(1) + '" r="3.4" fill="#ffcf6e" stroke="#ffffff" stroke-width="1"/>' +
      '  <text x="' + (lonX(121.0) + 7).toFixed(1) + '" y="' + (latY(23.6) + 3).toFixed(1) + '" fill="#ffe29c" font-size="9.5" font-weight="700">台湾岛</text>' +
      "</g>"
    );
    mapParts.push(
      '<g class="map-ocean-tag" data-geo-type="island" data-geo-id="hainan">' +
      '  <circle cx="' + lonX(109.8).toFixed(1) + '" cy="' + latY(19.2).toFixed(1) + '" r="2.8" fill="#8be8ff" stroke="#ffffff" stroke-width="0.9"/>' +
      "</g>"
    );

    // 四大洋点击标签
    var oceanLabels = [
      { id: "pacific", name: "太平洋", x: 102, y: 196 },
      { id: "pacific", name: "太平洋", x: 642, y: 170 },
      { id: "atlantic", name: "大西洋", x: 294, y: 156 },
      { id: "indian", name: "印度洋", x: 510, y: 222 },
      { id: "arctic", name: "北冰洋", x: 256, y: 24 }
    ];
    oceanLabels.forEach(function (oc) {
      mapParts.push(
        '<g class="map-ocean-tag" data-geo-type="ocean" data-geo-id="' + oc.id + '">' +
        '  <rect x="' + (oc.x - 28) + '" y="' + (oc.y - 12) + '" width="56" height="18" rx="9" fill="rgba(8,18,40,0.68)" stroke="rgba(92,200,255,0.34)" stroke-width="0.9"/>' +
        '  <text x="' + oc.x + '" y="' + (oc.y + 1) + '" text-anchor="middle" fill="#8fd8ff" font-size="10.5">' + oc.name + "</text>" +
        "</g>"
      );
    });

    worldSvg.innerHTML = mapParts.join("");

    // 根据地图点击坐标精确划分连通的亚欧非大陆与美洲大陆
    function resolveMergedContinent(rawId, clientX, clientY) {
      var rect = worldSvg.getBoundingClientRect();
      var lon = ((clientX - rect.left) / rect.width) * 360 - 180;
      var lat = 90 - ((clientY - rect.top) / rect.height) * 180;
      if (rawId === "afro-eurasia") {
        if (lon < 52 && lat < 35 && !(lon > 34 && lat > 12)) return "africa";
        if (lon < 60 && lat >= 35) return "europe";
        return "asia";
      }
      if (rawId === "americas") {
        return lat >= 9 ? "north-america" : "south-america";
      }
      return rawId;
    }

    function selectGeoItem(type, id) {
      var found = null;
      var badge = "";
      var specsHtml = "";

      if (type === "continent") {
        GEO.continents.forEach(function (c) {
          if (c.id === id) found = c;
        });
        if (found) {
          badge = '<span class="badge badge--terrestrial">七大洲</span>';
          specsHtml =
            '<div class="spec-box"><span class="spec-label">陆地面积</span><span class="spec-val">' + found.area + "</span></div>" +
            '<div class="spec-box"><span class="spec-label">典型气候特征</span><span class="spec-val">' + found.climate + "</span></div>";
        }
      } else if (type === "island") {
        (GEO.islands || []).forEach(function (isl) {
          if (isl.id === id) found = isl;
        });
        if (found) {
          badge = '<span class="badge badge--habitable">重点岛屿</span>';
          specsHtml =
            '<div class="spec-box"><span class="spec-label">岛屿面积</span><span class="spec-val">' + found.area + "</span></div>" +
            '<div class="spec-box"><span class="spec-label">地理位置</span><span class="spec-val">' + found.location + "</span></div>";
        }
      } else if (type === "ocean") {
        GEO.oceans.forEach(function (o) {
          if (o.id === id) found = o;
        });
        if (found) {
          badge = '<span class="badge badge--ice">四大洋</span>';
          specsHtml =
            '<div class="spec-box"><span class="spec-label">水域面积</span><span class="spec-val">' + found.area + "</span></div>" +
            '<div class="spec-box"><span class="spec-label">水深特征</span><span class="spec-val">' + found.depth + "</span></div>";
        }
      } else if (type === "lat") {
        GEO.keyLatitudes.forEach(function (l) {
          if (l.id === id) found = l;
        });
        if (found) {
          badge = '<span class="badge badge--star">重要纬线 / 极点</span>';
          specsHtml =
            '<div class="spec-box"><span class="spec-label">地理纬度</span><span class="spec-val">' + fmtLatLabel(found.lat) + "</span></div>" +
            '<div class="spec-box"><span class="spec-label">天文意义</span><span class="spec-val">地球五带与光照分界基准</span></div>';
        }
      }

      if (!found || !geoReadout) return;

      worldSvg.querySelectorAll(".map-continent").forEach(function (el) {
        var elType = el.getAttribute("data-geo-type");
        var elId = el.getAttribute("data-geo-id");
        var elCont = el.getAttribute("data-continent");
        var active =
          (type === "island" && elType === "island" && elId === id) ||
          (type === "continent" && (elCont === id || (elCont === "afro-eurasia" && (id === "asia" || id === "europe" || id === "africa")) || (elCont === "americas" && (id === "north-america" || id === "south-america"))));
        el.classList.toggle("is-active", active);
      });
      worldSvg.querySelectorAll(".map-ocean-tag").forEach(function (el) {
        el.classList.toggle("is-active", el.getAttribute("data-geo-type") === type && el.getAttribute("data-geo-id") === id);
      });
      if (geoQuickPills) {
        geoQuickPills.querySelectorAll("button[data-geo-id]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-geo-type") === type && b.getAttribute("data-geo-id") === id);
        });
      }

      geoReadout.innerHTML =
        '<div class="card-title-row">' +
        "  <h3>" + found.name + (found.en ? "（" + found.en + "）" : "") + "</h3>" +
        badge +
        "</div>" +
        "<p>" + found.desc + "</p>" +
        '<div class="card-specs tabular">' + specsHtml + "</div>";
    }

    if (geoQuickPills) {
      var quickItems = [
        { type: "continent", id: "asia", label: "亚洲" },
        { type: "continent", id: "europe", label: "欧洲" },
        { type: "continent", id: "africa", label: "非洲" },
        { type: "continent", id: "north-america", label: "北美洲" },
        { type: "continent", id: "south-america", label: "南美洲" },
        { type: "continent", id: "oceania", label: "大洋洲" },
        { type: "continent", id: "antarctica", label: "南极洲" },
        { type: "island", id: "taiwan", label: "中国台湾岛" },
        { type: "island", id: "hainan", label: "中国海南岛" },
        { type: "island", id: "greenland", label: "格陵兰岛" },
        { type: "island", id: "madagascar", label: "马达加斯加" },
        { type: "ocean", id: "pacific", label: "太平洋" },
        { type: "ocean", id: "atlantic", label: "大西洋" },
        { type: "ocean", id: "indian", label: "印度洋" },
        { type: "ocean", id: "arctic", label: "北冰洋" },
        { type: "lat", id: "equator", label: "赤道 0°" },
        { type: "lat", id: "tropic-cancer", label: "北回归线" },
        { type: "lat", id: "north-pole", label: "南北两极" }
      ];
      geoQuickPills.innerHTML = quickItems
        .map(function (it) {
          return '<button type="button" class="pill-btn" data-geo-type="' + it.type + '" data-geo-id="' + it.id + '">' + it.label + "</button>";
        })
        .join("");

      geoQuickPills.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-geo-id]");
        if (!btn) return;
        selectGeoItem(btn.getAttribute("data-geo-type"), btn.getAttribute("data-geo-id"));
      });
    }

    worldSvg.addEventListener("click", function (e) {
      var target = e.target.closest("[data-geo-id]");
      if (!target) return;
      var gType = target.getAttribute("data-geo-type");
      var gId = target.getAttribute("data-geo-id");
      if (gType === "continent" && (gId === "afro-eurasia" || gId === "americas")) {
        gId = resolveMergedContinent(gId, e.clientX, e.clientY);
      }
      selectGeoItem(gType, gId);
    });
    selectGeoItem("continent", "asia");

    /* ---------------- 2. 太阳直射点回归轨迹 + 正午太阳高度角联动引擎 ---------------- */
    var currentDay = 172; // 默认夏至日
    var currentLat = 39.9; // 默认北京 39°54′N
    var yearAnimId = null;

    function getDeclination(day) {
      return 23.433 * Math.sin(((2 * Math.PI) / 365) * (day - 80));
    }

    function renderSubsolarAndAltitude() {
      var decl = getDeclination(currentDay);
      var declNext = getDeclination((currentDay % 365) + 1);
      var movingNorth = declNext >= decl;

      if (dateReadout) dateReadout.textContent = dayToMonthDay(currentDay);
      if (latReadout) latReadout.textContent = fmtLatLabel(currentLat);

      // 同步节气高亮按钮
      if (termPills) {
        termPills.querySelectorAll("button[data-day]").forEach(function (b) {
          var d = parseInt(b.getAttribute("data-day"), 10);
          b.classList.toggle("is-active", Math.abs(d - currentDay) <= 2);
        });
      }

      // 渲染太阳直射点正弦轨迹 SVG（横轴从春分 day 80 开始至次年春分）
      if (trajSvg) {
        var xL = 78;
        var xR = 720;
        var yTop = 44;  // 23°26′N
        var yMid = 110; // 0° 赤道
        var yBot = 176; // 23°26′S
        var spanX = xR - xL;

        function dayToTrajX(day) {
          var offset = (day - 80 + 365) % 365;
          return xL + (offset / 365) * spanX;
        }
        function declToY(d) {
          return yMid - (d / 23.433) * (yMid - yTop);
        }

        var pathD = "";
        for (var i = 0; i <= 120; i++) {
          var dStep = (80 + (i / 120) * 365) % 365;
          var px = xL + (i / 120) * spanX;
          var py = declToY(getDeclination(dStep));
          pathD += (i === 0 ? "M " : " L ") + px.toFixed(1) + " " + py.toFixed(1);
        }

        var curX = dayToTrajX(currentDay);
        var curY = declToY(decl);

        var markers = [
          { label: "春分 3/21", x: xL, y: yMid },
          { label: "夏至 6/22", x: xL + spanX * 0.25, y: yTop },
          { label: "秋分 9/23", x: xL + spanX * 0.5, y: yMid },
          { label: "冬至 12/22", x: xL + spanX * 0.75, y: yBot },
          { label: "次年春分", x: xR, y: yMid }
        ];

        var mSvg = markers
          .map(function (mk) {
            return (
              '<line x1="' + mk.x.toFixed(1) + '" y1="26" x2="' + mk.x.toFixed(1) + '" y2="192" stroke="rgba(140,185,255,0.14)" stroke-dasharray="3 4"/>' +
              '<circle cx="' + mk.x.toFixed(1) + '" cy="' + mk.y.toFixed(1) + '" r="3.5" fill="#8fd8ff"/>' +
              '<text x="' + mk.x.toFixed(1) + '" y="208" text-anchor="middle" fill="#9fb5d6" font-size="11">' + mk.label + "</text>"
            );
          })
          .join("");

        var badgeX = Math.max(xL + 56, Math.min(xR - 56, curX));
        var badgeY = curY > yMid ? curY - 28 : curY + 18;
        trajSvg.innerHTML =
          '<title>太阳直射点一年在南北回归线间的正弦回归轨迹</title>' +
          // 南北半球微淡分区底带
          '<rect x="' + xL + '" y="' + yTop + '" width="' + spanX + '" height="' + (yMid - yTop) + '" fill="rgba(255,176,84,0.045)"/>' +
          '<rect x="' + xL + '" y="' + yMid + '" width="' + spanX + '" height="' + (yBot - yMid) + '" fill="rgba(92,200,255,0.045)"/>' +
          '<line x1="' + xL + '" y1="' + yTop + '" x2="' + xR + '" y2="' + yTop + '" stroke="rgba(255,198,109,0.46)" stroke-dasharray="5 4"/>' +
          '<line x1="' + xL + '" y1="' + yMid + '" x2="' + xR + '" y2="' + yMid + '" stroke="rgba(92,200,255,0.56)" stroke-width="1.4"/>' +
          '<line x1="' + xL + '" y1="' + yBot + '" x2="' + xR + '" y2="' + yBot + '" stroke="rgba(255,198,109,0.46)" stroke-dasharray="5 4"/>' +
          '<text x="10" y="' + (yTop + 4) + '" fill="#ffd085" font-size="11" font-weight="600">23°26′N</text>' +
          '<text x="10" y="' + (yMid + 4) + '" fill="#7fd8ff" font-size="11" font-weight="600">0° 赤道</text>' +
          '<text x="10" y="' + (yBot + 4) + '" fill="#ffd085" font-size="11" font-weight="600">23°26′S</text>' +
          mSvg +
          '<path d="' + pathD + '" fill="none" stroke="rgba(255,168,72,0.9)" stroke-width="2.6" stroke-linecap="round"/>' +
          '<line x1="' + xL + '" y1="' + curY.toFixed(1) + '" x2="' + curX.toFixed(1) + '" y2="' + curY.toFixed(1) + '" stroke="rgba(255,212,110,0.48)" stroke-dasharray="3 3"/>' +
          '<circle cx="' + curX.toFixed(1) + '" cy="' + curY.toFixed(1) + '" r="11" fill="rgba(255,157,59,0.3)"/>' +
          '<circle cx="' + curX.toFixed(1) + '" cy="' + curY.toFixed(1) + '" r="5.5" fill="#ffe68c" stroke="#ff7a22" stroke-width="1.8"/>' +
          '<rect x="' + (badgeX - 52).toFixed(1) + '" y="' + (badgeY - 12).toFixed(1) + '" width="104" height="20" rx="5" fill="rgba(7,14,30,0.92)" stroke="rgba(255,190,92,0.52)" stroke-width="1"/>' +
          '<text x="' + badgeX.toFixed(1) + '" y="' + (badgeY + 1.5).toFixed(1) + '" text-anchor="middle" fill="#ffe3a8" font-size="10" font-weight="600">δ = ' + fmtLatLabel(decl) + "</text>";
      }

      if (subsolarBar) {
        var polarNote =
          Math.abs(decl) < 0.4
            ? "全球昼夜平分，无极昼极夜"
            : decl > 0
            ? "北纬 " + fmtDegMin(90 - decl) + " 以北极昼"
            : "南纬 " + fmtDegMin(90 + decl) + " 以南极昼";
        subsolarBar.innerHTML =
          '<div class="spec-box"><span class="spec-label">当前太阳直射点纬度 δ</span><span class="spec-val">' + fmtLatLabel(decl) + "</span></div>" +
          '<div class="spec-box"><span class="spec-label">回归移动趋势</span><span class="spec-val">' + (movingNorth ? "向北移动（北半球昼渐长）" : "向南移动（南半球昼渐长）") + "</span></div>" +
          '<div class="spec-box"><span class="spec-label">极昼极夜边界</span><span class="spec-val">' + polarNote + "</span></div>";
      }

      // 计算正午太阳高度角 H = 90° - |φ - δ|（人教版“同减异加”）
      var sameHemi = (currentLat >= 0 && decl >= 0) || (currentLat <= 0 && decl <= 0);
      var latDiff = Math.abs(currentLat - decl);
      var rawH = 90 - latDiff;
      var clampedH = Math.max(0, rawH);

      var ruleText =
        Math.abs(decl) < 0.05 || Math.abs(currentLat) < 0.05
          ? "赤道基准直接取纬度差"
          : sameHemi
          ? "同半球相减（同减）"
          : "异半球相加（异加）";

      var stepExpr =
        "H = 90° − " +
        (sameHemi
          ? "|" + fmtDegMin(currentLat) + " − " + fmtDegMin(decl) + "|"
          : "(" + fmtDegMin(currentLat) + " + " + fmtDegMin(decl) + ")") +
        " = 90° − " +
        fmtDegMin(latDiff) +
        " = " +
        (rawH <= 0 ? "0°00′（极夜）" : fmtDegMin(clampedH));

      var shadowDir =
        rawH <= 0
          ? "极夜无正午太阳光照"
          : Math.abs(currentLat - decl) < 0.15
          ? "太阳垂直直射头顶，立竿无影"
          : currentLat > decl
          ? "太阳位于正南天空，日影朝向正北"
          : "太阳位于正北天空，日影朝向正南";

      var shadowLenText =
        rawH <= 0
          ? "—"
          : clampedH >= 89.8
          ? "0.00 m（垂直直射）"
          : (1 / Math.tan(clampedH * (Math.PI / 180))).toFixed(2) + " m（1 米标杆）";

      if (altBox) {
        altBox.innerHTML =
          '<div class="card-title-row">' +
          '  <span class="spec-label">实时正午太阳高度角 H</span>' +
          '  <span class="badge badge--terrestrial">' + ruleText + "</span>" +
          "</div>" +
          '<div class="altitude-angle-big">' + (rawH <= 0 ? "0°00′（极夜）" : fmtDegMin(clampedH)) + "</div>" +
          '<div class="altitude-step-formula">' + stepExpr + "</div>" +
          '<div class="card-specs">' +
          '  <div class="spec-box"><span class="spec-label">1 米垂直标杆正午影长</span><span class="spec-val">' + shadowLenText + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">正午日影朝向</span><span class="spec-val">' + shadowDir + "</span></div>" +
          "</div>";
      }

      // 动态渲染正午太阳入射角与地面日影 SVG 示意图
      if (elevSvg) {
        var groundY = 196;
        var poleX = 210;
        var poleH = 66;
        var poleTopY = groundY - poleH;
        var hRad = clampedH * (Math.PI / 180);
        var skyR = 148;

        if (rawH <= 0) {
          elevSvg.innerHTML =
            '<line x1="24" y1="' + groundY + '" x2="396" y2="' + groundY + '" stroke="rgba(140,185,255,0.45)" stroke-width="2"/>' +
            '<line x1="' + poleX + '" y1="' + groundY + '" x2="' + poleX + '" y2="' + poleTopY + '" stroke="#eef4ff" stroke-width="3"/>' +
            '<text x="210" y="96" text-anchor="middle" fill="#8b9bb8" font-size="14">当前纬度处于极夜期</text>' +
            '<text x="210" y="120" text-anchor="middle" fill="#6d82a6" font-size="12">正午太阳位于地平线以下（H ≤ 0°）</text>';
        } else {
          // 太阳放在左侧天空弧上，照射标杆在右侧地面投下日影
          var sunX = poleX - Math.cos(hRad) * skyR;
          var sunY = groundY - Math.sin(hRad) * skyR;
          var shadowPx = clampedH >= 89.5 ? 0 : Math.min(165, poleH / Math.tan(hRad));
          var shadowEndX = poleX + shadowPx;

          // 角度弧线（标示地平线与入射光线夹角 H）
          var arcR = 46;
          var arcStartX = shadowEndX - arcR;
          var arcEndX = shadowEndX - Math.cos(hRad) * arcR;
          var arcEndY = groundY - Math.sin(hRad) * arcR;

          // 天顶量角刻度（30° / 60° / 90°）
          var ticksSvg = [30, 60, 90]
            .map(function (deg) {
              var tr = deg * (Math.PI / 180);
              var tx1 = poleX - Math.cos(tr) * (skyR - 5);
              var ty1 = groundY - Math.sin(tr) * (skyR - 5);
              var tx2 = poleX - Math.cos(tr) * (skyR + 3);
              var ty2 = groundY - Math.sin(tr) * (skyR + 3);
              var lx = poleX - Math.cos(tr) * (skyR + 15);
              var ly = groundY - Math.sin(tr) * (skyR + 15) + 3;
              return (
                '<line x1="' + tx1.toFixed(1) + '" y1="' + ty1.toFixed(1) + '" x2="' + tx2.toFixed(1) + '" y2="' + ty2.toFixed(1) + '" stroke="rgba(140,185,255,0.38)" stroke-width="1"/>' +
                '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" fill="#6f85aa" font-size="9">' + deg + "°</text>"
              );
            })
            .join("");

          elevSvg.innerHTML =
            '<title>正午太阳高度角与地面日影几何图</title>' +
            '<path d="M 62 ' + groundY + ' A 148 148 0 0 1 358 ' + groundY + '" fill="none" stroke="rgba(140,185,255,0.18)" stroke-dasharray="4 5"/>' +
            ticksSvg +
            '<line x1="24" y1="' + groundY + '" x2="396" y2="' + groundY + '" stroke="rgba(140,185,255,0.52)" stroke-width="1.8"/>' +
            // 太阳入射光线（穿过杆顶落到影端）
            '<line x1="' + sunX.toFixed(1) + '" y1="' + sunY.toFixed(1) + '" x2="' + shadowEndX.toFixed(1) + '" y2="' + groundY + '" stroke="#ffd26e" stroke-width="2" stroke-dasharray="6 4"/>' +
            // 地面日影高亮线段
            '<line x1="' + poleX + '" y1="' + groundY + '" x2="' + shadowEndX.toFixed(1) + '" y2="' + groundY + '" stroke="#5cc8ff" stroke-width="5" stroke-linecap="round"/>' +
            // 垂直标杆
            '<line x1="' + poleX + '" y1="' + groundY + '" x2="' + poleX + '" y2="' + poleTopY + '" stroke="#eef6ff" stroke-width="3.5" stroke-linecap="round"/>' +
            // 高度角弧线
            (shadowPx > 28
              ? '<path d="M ' + arcStartX.toFixed(1) + ' ' + groundY + ' A ' + arcR + ' ' + arcR + ' 0 0 1 ' + arcEndX.toFixed(1) + ' ' + arcEndY.toFixed(1) + '" fill="none" stroke="#ff9d3b" stroke-width="2.2"/>'
              : "") +
            // 太阳光球
            '<circle cx="' + sunX.toFixed(1) + '" cy="' + sunY.toFixed(1) + '" r="14" fill="rgba(255,157,59,0.28)"/>' +
            '<circle cx="' + sunX.toFixed(1) + '" cy="' + sunY.toFixed(1) + '" r="7" fill="#ffe68c" stroke="#ff7a22" stroke-width="1.6"/>' +
            '<rect x="' + (poleX - 28) + '" y="' + (poleTopY - 24) + '" width="56" height="17" rx="4" fill="rgba(6,11,24,0.88)" />' +
            '<text x="' + poleX + '" y="' + (poleTopY - 12) + '" text-anchor="middle" fill="#dceaff" font-size="10.5" font-weight="600">1m 标杆</text>' +
            '<text x="' + ((poleX + shadowEndX) / 2).toFixed(1) + '" y="' + (groundY + 21) + '" text-anchor="middle" fill="#7fd8ff" font-size="10.5" font-weight="600">正午日影 ' + shadowLenText.split("（")[0] + "</text>" +
            '<rect x="20" y="14" width="166" height="24" rx="5" fill="rgba(8,16,32,0.9)" stroke="rgba(255,190,92,0.45)" stroke-width="1"/>' +
            '<text x="103" y="30" text-anchor="middle" fill="#ffd88e" font-size="11.5" font-weight="700">正午高度角 H = ' + fmtDegMin(clampedH) + "</text>";
        }
      }
    }

    if (termPills) {
      termPills.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-day]");
        if (!btn) return;
        currentDay = parseInt(btn.getAttribute("data-day"), 10);
        if (daySlider) daySlider.value = String(currentDay);
        renderSubsolarAndAltitude();
      });
    }

    if (daySlider) {
      daySlider.addEventListener("input", function () {
        currentDay = parseInt(daySlider.value, 10);
        renderSubsolarAndAltitude();
      });
    }

    if (btnPlayYear) {
      btnPlayYear.addEventListener("click", function () {
        if (yearAnimId) {
          clearInterval(yearAnimId);
          yearAnimId = null;
          btnPlayYear.textContent = "▶ 自动演示全年轨迹";
        } else {
          btnPlayYear.textContent = "⏸ 暂停全年演示";
          yearAnimId = setInterval(function () {
            currentDay = (currentDay % 365) + 2;
            if (daySlider) daySlider.value = String(currentDay);
            renderSubsolarAndAltitude();
          }, 45);
        }
      });
    }

    if (cityPills) {
      cityPills.innerHTML = GEO.cities
        .map(function (c, idx) {
          return (
            '<button type="button" class="pill-btn' +
            (idx === 0 ? " is-active" : "") +
            '" data-city-lat="' +
            c.lat +
            '">' +
            c.name +
            " (" +
            c.label +
            ")</button>"
          );
        })
        .join("");

      cityPills.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-city-lat]");
        if (!btn) return;
        currentLat = parseFloat(btn.getAttribute("data-city-lat"));
        if (latSlider) latSlider.value = String(currentLat);
        cityPills.querySelectorAll(".pill-btn").forEach(function (el) {
          el.classList.toggle("is-active", el === btn);
        });
        renderSubsolarAndAltitude();
      });
    }

    if (latSlider) {
      latSlider.addEventListener("input", function () {
        currentLat = parseFloat(latSlider.value);
        if (cityPills) {
          cityPills.querySelectorAll(".pill-btn").forEach(function (el) {
            var clat = parseFloat(el.getAttribute("data-city-lat"));
            el.classList.toggle("is-active", Math.abs(clat - currentLat) < 0.25);
          });
        }
        renderSubsolarAndAltitude();
      });
    }

    renderSubsolarAndAltitude();

    // 若从 3D 地球深度链接跳转带 #earth-geography，高亮平滑滚动到位
    if (global.location.hash === "#earth-geography") {
      var geoSec = document.getElementById("earth-geography");
      if (geoSec) {
        geoSec.classList.add("section-highlight-glow");
        setTimeout(function () {
          geoSec.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 160);
      }
    }
  }

  /* ========================================================================
     三级页 3：detail/giants.html（四巨行星标签切换 + 土星环分层交互）
     ======================================================================== */
  function initGiantsPage() {
    var tabsWrap = document.getElementById("giant-tabs");
    var heroHost = document.getElementById("giant-hero-card");
    var ringReadout = document.getElementById("saturn-ring-readout");
    var ringBtns = document.getElementById("saturn-ring-buttons");
    if (!tabsWrap || !heroHost) return;

    var giantIds = ["jupiter", "saturn", "uranus", "neptune"];
    var rootPrefix = UI.getRootPrefix(2);
    var queryBody = getQueryParam("body");
    var activeGiant = giantIds.indexOf(queryBody) !== -1 ? queryBody : "jupiter";

    function renderGiant(id) {
      activeGiant = id;
      var g = DATA.getBodyById(id);
      if (!g) return;

      tabsWrap.querySelectorAll("button[data-giant]").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-giant") === id);
      });

      var moons = DATA.getMoonsByParent(id);
      var moonLinksHtml = moons
        .map(function (m) {
          return (
            '<a class="btn-ghost" href="' +
            rootPrefix +
            m.detailPath +
            '">' +
            m.name +
            " · " +
            m.en +
            " →</a>"
          );
        })
        .join("");

      heroHost.innerHTML =
        '<div class="giant-canvas-wrap">' +
        '  <canvas id="giant-sphere-canvas" width="170" height="170" data-sphere-id="' + g.id + '"></canvas>' +
        '  <span class="badge ' + g.badgeClass + '">' + g.categoryLabel + "</span>" +
        "</div>" +
        "<div>" +
        '  <div class="card-title-row">' +
        '    <h2 class="page-title" style="font-size:24px;">' + g.name + "（" + g.en + "）</h2>" +
        '    <span class="spec-label tabular">距日 ' + g.distanceText + "</span>" +
        "  </div>" +
        '  <p class="card-desc" style="margin-top:10px;">' + g.summary + "</p>" +
        '  <div class="giant-stats-grid tabular">' +
        '    <div class="spec-box"><span class="spec-label">平均直径</span><span class="spec-val">' + g.diameterText + "</span></div>" +
        '    <div class="spec-box"><span class="spec-label">天体质量</span><span class="spec-val">' + g.massText + "</span></div>" +
        '    <div class="spec-box"><span class="spec-label">公转周期</span><span class="spec-val">' + g.orbitalPeriodText + "</span></div>" +
        '    <div class="spec-box"><span class="spec-label">自转周期</span><span class="spec-val">' + g.rotationText + "</span></div>" +
        '    <div class="spec-box"><span class="spec-label">云顶均温</span><span class="spec-val">' + g.tempText + "</span></div>" +
        '    <div class="spec-box"><span class="spec-label">重力加速度</span><span class="spec-val">' + g.gravityMs2 + " m/s²</span></div>" +
        "  </div>" +
        (moons.length
          ? '<div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;"><span class="spec-label">代表卫星档案：</span>' +
            moonLinksHtml +
            "</div>"
          : "") +
        "</div>";

      renderAllCanvases(heroHost);
    }

    tabsWrap.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-giant]");
      if (!btn) return;
      renderGiant(btn.getAttribute("data-giant"));
    });

    // 土星环分层交互示意
    function selectRing(ringId) {
      var found = null;
      for (var i = 0; i < DATA.saturnRings.length; i++) {
        if (DATA.saturnRings[i].id === ringId) {
          found = DATA.saturnRings[i];
          break;
        }
      }
      if (!found) found = DATA.saturnRings[1]; // 默认 B 环

      document.querySelectorAll("[data-ring-id]").forEach(function (el) {
        var active = el.getAttribute("data-ring-id") === found.id;
        el.setAttribute("stroke", active ? "#5cc8ff" : "rgba(255, 232, 188, 0.25)");
        el.setAttribute("stroke-width", active ? "2.8" : "1");
        el.style.filter = active ? "drop-shadow(0 0 8px rgba(92,200,255,0.65))" : "none";
      });

      if (ringBtns) {
        ringBtns.querySelectorAll("button[data-ring]").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-ring") === found.id);
        });
      }

      if (ringReadout) {
        ringReadout.innerHTML =
          '<div class="card-title-row">' +
          "  <h3>" + found.name + "</h3>" +
          '  <span class="badge badge--gas">土星环分层</span>' +
          "</div>" +
          "<p>" + found.composition + "</p>" +
          '<div class="card-specs tabular">' +
          '  <div class="spec-box"><span class="spec-label">径向跨度</span><span class="spec-val">' + found.span + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">环带宽度</span><span class="spec-val">' + found.width + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">典型厚度</span><span class="spec-val">' + found.thickness + "</span></div>" +
          '  <div class="spec-box"><span class="spec-label">主要成分</span><span class="spec-val">水冰晶粒与微尘</span></div>' +
          "</div>";
      }
    }

    document.querySelectorAll("[data-ring-id]").forEach(function (el) {
      el.addEventListener("click", function () {
        selectRing(el.getAttribute("data-ring-id"));
      });
    });

    if (ringBtns) {
      ringBtns.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-ring]");
        if (!btn) return;
        selectRing(btn.getAttribute("data-ring"));
      });
    }

    renderGiant(activeGiant);
    selectRing("ring-b");
  }

  /* ========================================================================
     三级页 4：detail/featured-moons.html（?body= 定位展开 + 宜居潜力筛选开关）
     ======================================================================== */
  function initFeaturedMoonsPage() {
    var grid = document.getElementById("featured-moons-grid");
    var habToggle = document.getElementById("habitable-toggle");
    var statusText = document.getElementById("featured-moons-status");
    if (!grid) return;

    var queryBody = getQueryParam("body");
    var habitableOnly = false;
    var expandedIds = {};
    if (queryBody) expandedIds[queryBody] = true;

    function render() {
      var list = DATA.moons.filter(function (m) {
        return !habitableOnly || m.habitable;
      });

      if (statusText) {
        statusText.textContent = habitableOnly
          ? "已开启宜居潜力筛选：聚焦 3 颗拥有冰下海洋或浓密大气的重点探测目标（木卫二、土卫二、土卫六）"
          : "展示全部 12 颗主要卫星档案，点击任意卡片可展开详细观测笔记";
      }

      grid.innerHTML = list
        .map(function (m) {
          var isTarget = m.id === queryBody;
          var isExp = !!expandedIds[m.id];
          var cls = "body-card glass-panel";
          if (isTarget) cls += " is-highlighted";
          if (habitableOnly && m.habitable) cls += " is-habitable-focus";
          if (isExp) cls += " is-expanded";

          var habBadge = m.habitable
            ? '<span class="badge badge--habitable">★ ' + m.habitableTag + "</span>"
            : '<span class="badge badge--moon">' + m.parentName + "卫星</span>";

          return (
            '<article id="moon-card-' + m.id + '" class="' + cls + '" data-moon-card="' + m.id + '">' +
            '  <div class="card-top">' +
            '    <canvas class="card-sphere" width="72" height="72" data-sphere-id="' + m.id + '"></canvas>' +
            '    <div class="card-meta">' +
            '      <div class="card-title-row">' +
            '        <h2 class="card-title">' + m.name + "</h2>" +
            habBadge +
            "      </div>" +
            '      <span class="card-en">' + m.en + " · 所属母星：" + m.parentName + "</span>" +
            "    </div>" +
            "  </div>" +
            '  <p class="card-desc">' + m.summary + "</p>" +
            '  <div class="card-specs tabular">' +
            '    <div class="spec-box"><span class="spec-label">平均直径</span><span class="spec-val">' + m.diameterText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">轨道半径</span><span class="spec-val">' + m.orbitKm + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">公转周期</span><span class="spec-val">' + m.orbitalPeriodText + "</span></div>" +
            '    <div class="spec-box"><span class="spec-label">表面温度</span><span class="spec-val">' + m.tempText + "</span></div>" +
            "  </div>" +
            '  <div class="moon-archive-extra">' +
            "    <strong>深度探测亮点：</strong>" +
            (m.habitable
              ? "该卫星同时具备液态环境、化学能梯度与有机原料潜力，已被列为深空天体生物学优先探测目标。"
              : "核心观测特征为「" + m.feature + "」，是研究外太阳系潮汐演化与早期撞击历史的天然化石。") +
            "  </div>" +
            '  <div class="card-footer">' +
            '    <span class="spec-label">' + m.feature + "</span>" +
            '    <button type="button" class="card-link" data-toggle-expand="' + m.id + '">' +
            (isExp ? "收起详情 ▲" : "展开观测笔记 ▼") +
            "</button>" +
            "  </div>" +
            "</article>"
          );
        })
        .join("");

      renderAllCanvases(grid);
    }

    grid.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-toggle-expand]");
      if (!btn) return;
      var id = btn.getAttribute("data-toggle-expand");
      expandedIds[id] = !expandedIds[id];
      render();
    });

    if (habToggle) {
      habToggle.addEventListener("click", function () {
        habitableOnly = !habitableOnly;
        habToggle.classList.toggle("is-on", habitableOnly);
        habToggle.setAttribute("aria-pressed", habitableOnly ? "true" : "false");
        render();
      });
    }

    render();

    // 若携带 ?body= 参数，平滑滚动定位至目标卫星卡片
    if (queryBody) {
      var targetCard = document.getElementById("moon-card-" + queryBody);
      if (targetCard) {
        setTimeout(function () {
          targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 120);
      }
    }
  }

  /* ========================================================================
     三级页 5：detail/scale-lab.html（星球体重换算器 + AU 光速耗时测算）
     ======================================================================== */
  function initScaleLabPage() {
    var weightInput = document.getElementById("earth-weight-input");
    var weightSlider = document.getElementById("earth-weight-slider");
    var weightGrid = document.getElementById("weight-results-grid");

    var auSlider = document.getElementById("au-slider");
    var auPills = document.getElementById("au-planet-pills");
    var lightAuVal = document.getElementById("light-au-val");
    var lightKmVal = document.getElementById("light-km-val");
    var lightTimeVal = document.getElementById("light-time-val");
    var lightBeamBar = document.getElementById("light-beam-bar");
    var lightTargetNote = document.getElementById("light-target-note");
    var btnLaunchPhoton = document.getElementById("btn-launch-photon");
    var photonElapsedEl = document.getElementById("photon-elapsed");
    var photonDistEl = document.getElementById("photon-distance");
    var photonProgEl = document.getElementById("photon-progress");
    var currentTargetAu = 1.0;

    // 工具 ①：各星球体重换算器（就地更新数值 + 遥测数字平滑滚动）
    var weightValueEls = null;
    function renderWeights(earthKg, animate) {
      if (!weightGrid) return;
      var kg = Math.max(1, Math.min(500, isNaN(earthKg) ? 60 : earthKg));
      if (!weightValueEls) {
        weightGrid.innerHTML = DATA.bodies
          .map(function (b) {
            var eq = kg * b.gravityRatio;
            var formatted = eq >= 100 ? eq.toFixed(1) : eq.toFixed(2);
            return (
              '<div class="weight-card">' +
              '  <div class="weight-card-head">' +
              '    <span><span class="scale-dot" style="display:inline-block;margin-right:7px;background:' + b.color + '"></span>' + b.name + "</span>" +
              '    <span class="spec-label tabular">' + b.gravityRatio.toFixed(2) + " g</span>" +
              "  </div>" +
              '  <div class="weight-value tabular" data-weight-body="' + b.id + '">' + formatted + " kg</div>" +
              '  <div class="weight-meta tabular">表面重力：' + b.gravityMs2.toFixed(2) + " m/s²</div>" +
              "</div>"
            );
          })
          .join("");
        weightValueEls = {};
        DATA.bodies.forEach(function (b) {
          var el = weightGrid.querySelector('[data-weight-body="' + b.id + '"]');
          if (el) {
            el._countVal = kg * b.gravityRatio;
            weightValueEls[b.id] = el;
          }
        });
        return;
      }

      DATA.bodies.forEach(function (b) {
        var el = weightValueEls[b.id];
        if (!el) return;
        var eq = kg * b.gravityRatio;
        var dec = eq >= 100 ? 1 : 2;
        if (animate && UI && UI.animateNumber) {
          UI.animateNumber(el, eq, { decimals: dec, suffix: " kg", duration: 280 });
        } else {
          el._countVal = eq;
          el.textContent = eq.toFixed(dec) + " kg";
        }
      });
    }

    if (weightInput && weightSlider) {
      weightInput.addEventListener("input", function () {
        var v = parseFloat(weightInput.value);
        if (!isNaN(v)) {
          weightSlider.value = String(Math.max(1, Math.min(500, v)));
          renderWeights(v, true);
        }
      });
      weightSlider.addEventListener("input", function () {
        var v = parseFloat(weightSlider.value);
        weightInput.value = String(v);
        renderWeights(v, false);
      });
      renderWeights(parseFloat(weightInput.value) || 60, false);
    }

    // 工具 ②：天文单位（AU）光速耗时测算
    var planetsOnly = DATA.bodies.filter(function (b) {
      return b.distanceAU > 0;
    });

    function formatLightTime(seconds) {
      if (seconds < 60) {
        return seconds.toFixed(1) + " 秒";
      }
      var mins = seconds / 60;
      if (mins < 60) {
        var m = Math.floor(mins);
        var s = Math.round(seconds - m * 60);
        return m + " 分 " + s + " 秒";
      }
      var hrs = Math.floor(mins / 60);
      var remMins = Math.round(mins - hrs * 60);
      return hrs + " 小时 " + remMins + " 分（" + mins.toFixed(1) + " 分）";
    }

    function renderLightTravel(au, labelName) {
      currentTargetAu = au;
      var km = au * DATA.auInKm;
      var seconds = km / DATA.lightSpeedKmS;

      if (lightAuVal) {
        if (UI && UI.animateNumber) {
          UI.animateNumber(lightAuVal, au, { decimals: 2, suffix: " AU", duration: 320 });
        } else {
          lightAuVal.textContent = au.toFixed(2) + " AU";
        }
      }
      if (lightKmVal) {
        if (UI && UI.animateNumber) {
          UI.animateNumber(lightKmVal, km / 1e8, { decimals: 2, suffix: " 亿 km", duration: 320 });
        } else {
          lightKmVal.textContent = (km / 1e8).toFixed(2) + " 亿 km";
        }
      }
      if (lightTimeVal) lightTimeVal.textContent = formatLightTime(seconds);

      if (lightBeamBar) {
        var pct = Math.max(2, Math.min(100, (au / 30.05) * 100));
        lightBeamBar.style.width = pct.toFixed(1) + "%";
      }

      if (lightTargetNote) {
        lightTargetNote.textContent = labelName
          ? "当前测算目标：" + labelName + "（光速 c ≈ 299,792 km/s，1 AU ≈ 8 分 19 秒）"
          : "自定义深空距离测算（光速 c ≈ 299,792 km/s，1 AU ≈ 8 分 19 秒）";
      }

      if (auPills) {
        auPills.querySelectorAll("button[data-au]").forEach(function (b) {
          var bAu = parseFloat(b.getAttribute("data-au"));
          b.classList.toggle("is-active", Math.abs(bAu - au) < 0.02);
        });
      }
    }

    if (auPills) {
      auPills.innerHTML = planetsOnly
        .map(function (p) {
          return (
            '<button type="button" class="pill-btn' +
            (p.id === "earth" ? " is-active" : "") +
            '" data-au="' +
            p.distanceAU +
            '" data-name="' +
            p.name +
            '">' +
            p.name +
            " (" +
            p.distanceAU.toFixed(2) +
            " AU)</button>"
          );
        })
        .join("");

      auPills.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-au]");
        if (!btn) return;
        var au = parseFloat(btn.getAttribute("data-au"));
        var name = btn.getAttribute("data-name");
        if (auSlider) auSlider.value = String(au);
        renderLightTravel(au, name);
      });
    }

    if (auSlider) {
      auSlider.addEventListener("input", function () {
        var au = parseFloat(auSlider.value);
        // 匹配最接近的行星名称
        var nearest = null;
        for (var i = 0; i < planetsOnly.length; i++) {
          if (Math.abs(planetsOnly[i].distanceAU - au) < 0.08) {
            nearest = planetsOnly[i].name;
            break;
          }
        }
        renderLightTravel(au, nearest);
      });
      renderLightTravel(1.0, "地球");
    }

    // 实时光速秒表（每秒按 299,792.458 km/s 实时累计航程）
    if (btnLaunchPhoton && photonElapsedEl && photonDistEl && photonProgEl) {
      var photonRunning = false;
      var photonStartMs = 0;
      var photonRaf = null;

      function tickPhoton(now) {
        if (!photonRunning) return;
        var sec = (now - photonStartMs) / 1000;
        var distKm = sec * DATA.lightSpeedKmS;
        var targetKm = currentTargetAu * DATA.auInKm;
        var pct = Math.min(100, (distKm / targetKm) * 100);

        photonElapsedEl.textContent = sec.toFixed(1) + " 秒";
        photonDistEl.textContent = (distKm / 10000).toFixed(1) + " 万 km";
        photonProgEl.textContent = pct.toFixed(2) + "%";

        if (pct >= 100) {
          photonRunning = false;
          btnLaunchPhoton.textContent = "✦ 已抵达目标！重新发射";
          return;
        }
        photonRaf = global.requestAnimationFrame(tickPhoton);
      }

      btnLaunchPhoton.addEventListener("click", function () {
        if (photonRunning) {
          photonRunning = false;
          if (photonRaf) global.cancelAnimationFrame(photonRaf);
          btnLaunchPhoton.textContent = "✦ 此刻从太阳发射一束光";
        } else {
          photonRunning = true;
          photonStartMs = performance.now();
          btnLaunchPhoton.textContent = "⏹ 停止实时光束追踪";
          photonRaf = global.requestAnimationFrame(tickPhoton);
        }
      });
    }
  }

  /* ========================================================================
     统一页面初始化调度器
     ======================================================================== */
  function initSubpage() {
    if (!DATA || !document.body) return;
    var page = document.body.getAttribute("data-page");
    switch (page) {
      case "planets":
        initPlanetsPage();
        break;
      case "moons":
        initMoonsPage();
        break;
      case "lab":
        initLabPage();
        break;
      case "sun":
        initSunPage();
        break;
      case "terrestrial":
        initTerrestrialPage();
        break;
      case "giants":
        initGiantsPage();
        break;
      case "featured-moons":
        initFeaturedMoonsPage();
        break;
      case "scale-lab":
        initScaleLabPage();
        break;
      default:
        break;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSubpage);
  } else {
    initSubpage();
  }
})(window);
