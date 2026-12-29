/**
 * ScaleRulerWidget v1.0.0
 * Commercial Embeddable HTML5/JS Blueprint & Floorplan Scale Takeoff Widget.
 * 2-point scale calibration, linear/polyline/polygon area measurement,
 * instant mm/cm/m/in/ft conversion, CSV/JSON/PNG export. Zero dependencies.
 *
 * Copyright (c) 2026 ZeroCloud Tools
 * License: CodeCanyon Regular / Extended License
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ScaleRulerWidget = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var UNIT_FACTORS_TO_M = {
    mm: 0.001,
    cm: 0.01,
    m: 1.0,
    in: 0.0254,
    ft: 0.3048
  };

  function distancePx(p1, p2) {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }

  function polylineLengthPx(points) {
    if (!points || points.length < 2) return 0;
    var total = 0;
    for (var i = 1; i < points.length; i++) {
      total += distancePx(points[i - 1], points[i]);
    }
    return total;
  }

  function polygonPerimeterPx(points) {
    if (!points || points.length < 3) return 0;
    var total = polylineLengthPx(points);
    total += distancePx(points[points.length - 1], points[0]);
    return total;
  }

  function polygonAreaPx2(points) {
    if (!points || points.length < 3) return 0;
    var sum = 0;
    for (var i = 0; i < points.length; i++) {
      var a = points[i];
      var b = points[(i + 1) % points.length];
      sum += a.x * b.y - b.x * a.y;
    }
    return Math.abs(sum) / 2.0;
  }

  function calibrateScale(p1, p2, realLength, unit) {
    var px = distancePx(p1, p2);
    var len = Number(realLength);
    if (!(px > 0) || !(len > 0) || !UNIT_FACTORS_TO_M[unit]) {
      throw new Error("ScaleRulerWidget: invalid calibration inputs.");
    }
    var meters = len * UNIT_FACTORS_TO_M[unit];
    return {
      p1: { x: p1.x, y: p1.y },
      p2: { x: p2.x, y: p2.y },
      pxPerMeter: px / meters,
      refPx: px,
      realLength: len,
      unit: unit
    };
  }

  function pxToUnit(px, pxPerMeter, targetUnit) {
    if (!UNIT_FACTORS_TO_M[targetUnit] || !(pxPerMeter > 0)) {
      throw new Error("ScaleRulerWidget: invalid unit conversion.");
    }
    return (px / pxPerMeter) / UNIT_FACTORS_TO_M[targetUnit];
  }

  function px2ToUnit2(px2, pxPerMeter, targetUnit) {
    if (!UNIT_FACTORS_TO_M[targetUnit] || !(pxPerMeter > 0)) {
      throw new Error("ScaleRulerWidget: invalid area conversion.");
    }
    var m2 = px2 / (pxPerMeter * pxPerMeter);
    var f = UNIT_FACTORS_TO_M[targetUnit];
    return m2 / (f * f);
  }

  function buildTakeoffCsv(items, unit) {
    var header = ["ID", "Label", "Type", "Value", "Unit", "Perimeter", "Vertices"];
    var rows = [header.join(",")];
    (items || []).forEach(function (it, idx) {
      var safeLabel = '"' + String(it.label || "").replace(/"/g, '""') + '"';
      var u = it.type === "area" ? (unit + "^2") : unit;
      var perim = it.type === "area" && typeof it.perimeter === "number" ? it.perimeter.toFixed(3) : "";
      rows.push([
        idx + 1,
        safeLabel,
        it.type,
        Number(it.value || 0).toFixed(3),
        u,
        perim,
        it.points ? it.points.length : 0
      ].join(","));
    });
    return rows.join("\n");
  }

  var geometry = {
    UNIT_FACTORS_TO_M: UNIT_FACTORS_TO_M,
    distancePx: distancePx,
    polylineLengthPx: polylineLengthPx,
    polygonPerimeterPx: polygonPerimeterPx,
    polygonAreaPx2: polygonAreaPx2,
    calibrateScale: calibrateScale,
    pxToUnit: pxToUnit,
    px2ToUnit2: px2ToUnit2,
    buildTakeoffCsv: buildTakeoffCsv
  };

  var DEFAULT_OPTIONS = {
    theme: "dark",
    unit: "m",
    precision: 2,
    allowSample: true,
    showToolbar: true,
    showSidebar: true,
    autoLoadSample: false,
    onLoad: null,
    onCalibrate: null,
    onMeasure: null,
    onChange: null,
    onExport: null,
    onReset: null
  };

  function mergeOptions(base, custom) {
    var out = {};
    var k;
    for (k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    }
    if (custom && typeof custom === "object") {
      for (k in custom) {
        if (Object.prototype.hasOwnProperty.call(custom, k) && custom[k] !== undefined) {
          out[k] = custom[k];
        }
      }
    }
    return out;
  }

  function createSampleBlueprintDataUrl() {
    var c = document.createElement("canvas");
    c.width = 1200;
    c.height = 800;
    var g = c.getContext("2d");

    // Blueprint navy grid background
    g.fillStyle = "#0b1a2e";
    g.fillRect(0, 0, 1200, 800);

    g.strokeStyle = "rgba(56, 189, 248, 0.11)";
    g.lineWidth = 1;
    var x, y;
    for (x = 0; x <= 1200; x += 25) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 800); g.stroke();
    }
    for (y = 0; y <= 800; y += 25) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1200, y); g.stroke();
    }
    g.strokeStyle = "rgba(56, 189, 248, 0.22)";
    for (x = 0; x <= 1200; x += 100) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 800); g.stroke();
    }
    for (y = 0; y <= 800; y += 100) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1200, y); g.stroke();
    }

    // Outer drawing frame
    g.strokeStyle = "#93c5fd";
    g.lineWidth = 2.5;
    g.strokeRect(24, 24, 1152, 752);

    // Title block
    g.fillStyle = "rgba(15, 23, 42, 0.9)";
    g.fillRect(790, 668, 386, 108);
    g.strokeStyle = "#60a5fa";
    g.lineWidth = 2;
    g.strokeRect(790, 668, 386, 108);
    g.fillStyle = "#f8fafc";
    g.font = "bold 18px sans-serif";
    g.fillText("COMMERCIAL SUITE A-104 FLOORPLAN", 810, 700);
    g.fillStyle = "#93c5fd";
    g.font = "13px monospace";
    g.fillText("SCALE REF: 50 px = 1.00 m  |  10.00 m BAR BELOW", 810, 728);
    g.fillStyle = "#94a3b8";
    g.fillText("SYNTHETIC CAD DEMO  |  SHEET A-01", 810, 754);

    // Main outer structural walls (50 px = 1 meter -> 900x450 = 18m x 9m)
    var ox = 150, oy = 110, bw = 900, bh = 450;
    g.fillStyle = "rgba(30, 58, 138, 0.28)";
    g.fillRect(ox, oy, bw, bh);
    g.strokeStyle = "#f8fafc";
    g.lineWidth = 8;
    g.strokeRect(ox, oy, bw, bh);

    // Interior partition walls
    g.lineWidth = 5;
    g.beginPath();
    // Vertical wall dividing left studio (8m = 400px) & right wing (10m = 500px)
    g.moveTo(ox + 400, oy); g.lineTo(ox + 400, oy + bh);
    // Horizontal divider on right wing (top 5m = 250px, bottom 4m = 200px)
    g.moveTo(ox + 400, oy + 250); g.lineTo(ox + bw, oy + 250);
    // Divider inside bottom-right utility/bath (left 5m = 250px, right 5m = 250px)
    g.moveTo(ox + 650, oy + 250); g.lineTo(ox + 650, oy + bh);
    g.stroke();

    // Door openings (cyan arc hints)
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(ox + 400, oy + 170, 38, Math.PI * 0.5, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(ox + 560, oy + 250, 34, 0, Math.PI * 0.5);
    g.stroke();

    // HVAC / Conduit dashed routing line (great for polyline takeoff test!)
    g.save();
    g.strokeStyle = "#fb7185";
    g.lineWidth = 3;
    g.setLineDash([10, 7]);
    g.beginPath();
    g.moveTo(ox + 50, oy + 60);
    g.lineTo(ox + 350, oy + 60);
    g.lineTo(ox + 350, oy + 320);
    g.lineTo(ox + 850, oy + 320);
    g.stroke();
    g.restore();

    // Room Labels
    g.fillStyle = "#e0f2fe";
    g.font = "bold 20px sans-serif";
    g.fillText("OPEN WORKSPACE", ox + 100, oy + 210);
    g.fillStyle = "#93c5fd";
    g.font = "15px monospace";
    g.fillText("8.00 m x 9.00 m (72.0 m²)", ox + 96, oy + 238);

    g.fillStyle = "#e0f2fe";
    g.font = "bold 20px sans-serif";
    g.fillText("CONFERENCE ROOM", ox + 555, oy + 125);
    g.fillStyle = "#93c5fd";
    g.font = "15px monospace";
    g.fillText("10.00 m x 5.00 m (50.0 m²)", ox + 545, oy + 152);

    g.fillStyle = "#e0f2fe";
    g.font = "bold 18px sans-serif";
    g.fillText("MECH / SERVER", ox + 455, oy + 350);
    g.fillStyle = "#93c5fd";
    g.font = "14px monospace";
    g.fillText("5.0 m x 4.0 m", ox + 470, oy + 376);

    g.fillStyle = "#e0f2fe";
    g.font = "bold 18px sans-serif";
    g.fillText("LAB BAY", ox + 735, oy + 350);
    g.fillStyle = "#93c5fd";
    g.font = "14px monospace";
    g.fillText("5.0 m x 4.0 m", ox + 720, oy + 376);

    g.fillStyle = "#fda4af";
    g.font = "bold 14px monospace";
    g.fillText("--- CABLE TRAY RUN (TRACE WITH POLYLINE TOOL)", ox + 62, oy + 46);

    // Prominent 10.00 m calibration reference bar (500 px = 10.00 m)
    var rx1 = 150, rx2 = 650, ry = 630;
    g.strokeStyle = "#fbbf24";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(rx1, ry); g.lineTo(rx2, ry);
    g.moveTo(rx1, ry - 16); g.lineTo(rx1, ry + 16);
    g.moveTo(rx2, ry - 16); g.lineTo(rx2, ry + 16);
    g.stroke();

    g.fillStyle = "#fef3c7";
    g.font = "bold 20px monospace";
    g.fillText("REFERENCE DIMENSION: 10.00 m (Click left & right ticks to calibrate)", rx1 + 12, ry - 20);

    return {
      dataUrl: c.toDataURL("image/png"),
      suggestedCalibration: {
        p1: { x: rx1, y: ry },
        p2: { x: rx2, y: ry },
        realLength: 10.0,
        unit: "m"
      }
    };
  }

  function ScaleRulerWidget(container, options) {
    if (typeof container === "string") {
      container = document.querySelector(container);
    }
    if (!container || !container.appendChild) {
      throw new Error("ScaleRulerWidget: valid DOM container element or selector is required.");
    }

    this.container = container;
    this.options = mergeOptions(DEFAULT_OPTIONS, options);
    this.unit = UNIT_FACTORS_TO_M[this.options.unit] ? this.options.unit : "m";
    this.mode = "calibrate"; // calibrate | line | polyline | area
    this.img = null;
    this.scaleState = null;
    this.currentPts = [];
    this.hoverPt = null;
    this.items = []; // { id, label, type: "line"|"polyline"|"area", points, rawPx, rawPx2, rawPerimPx, value, perimeter }
    this._pendingCalPts = null;
    this._idSeq = 1;
    this._destroyed = false;
    this._bound = {};

    this._mount();
    this._bindEvents();
    this._renderAll();

    if (this.options.autoLoadSample) {
      this.loadSampleBlueprint(true);
    }
  }

  ScaleRulerWidget.version = "1.0.0";
  ScaleRulerWidget.geometry = geometry;

  ScaleRulerWidget.prototype._emit = function (cbName, payload) {
    var fn = this.options[cbName];
    if (typeof fn === "function") {
      fn.call(this, payload);
    }
  };

  ScaleRulerWidget.prototype._mount = function () {
    var opts = this.options;
    this.container.innerHTML = "";

    var root = document.createElement("div");
    root.className = "srw-root";
    root.setAttribute("data-theme", opts.theme === "light" ? "light" : "dark");

    var html = "";
    if (opts.showToolbar) {
      html +=
        '<div class="srw-toolbar">' +
          '<div class="srw-group">' +
            '<label class="srw-btn srw-btn-primary" title="Load PNG, JPG, or WebP blueprint">' +
              '<span>+ Load Blueprint</span>' +
              '<input type="file" class="srw-file-input" accept="image/*">' +
            '</label>' +
            (opts.allowSample
              ? '<button type="button" class="srw-btn srw-btn-sample">Load Sample Floorplan</button>'
              : '') +
          '</div>' +
          '<div class="srw-group srw-mode-group">' +
            '<button type="button" class="srw-btn srw-mode-btn is-active" data-mode="calibrate">1. Calibrate</button>' +
            '<button type="button" class="srw-btn srw-mode-btn" data-mode="line">2. Line</button>' +
            '<button type="button" class="srw-btn srw-mode-btn" data-mode="polyline">3. Polyline</button>' +
            '<button type="button" class="srw-btn srw-mode-btn" data-mode="area">4. Polygon Area</button>' +
            '<button type="button" class="srw-btn srw-btn-finish" title="Complete active polyline or polygon (Enter)">Finish Shape</button>' +
          '</div>' +
          '<div class="srw-group srw-group-right">' +
            '<select class="srw-select srw-unit-select" aria-label="Measurement unit">' +
              '<option value="m">Meters (m / m²)</option>' +
              '<option value="cm">Centimeters (cm / cm²)</option>' +
              '<option value="mm">Millimeters (mm / mm²)</option>' +
              '<option value="ft">Feet (ft / ft²)</option>' +
              '<option value="in">Inches (in / in²)</option>' +
            '</select>' +
            '<button type="button" class="srw-btn srw-btn-csv">CSV</button>' +
            '<button type="button" class="srw-btn srw-btn-json">JSON</button>' +
            '<button type="button" class="srw-btn srw-btn-png">PNG</button>' +
            '<button type="button" class="srw-btn srw-btn-reset">Reset</button>' +
          '</div>' +
        '</div>';
    }

    html +=
      '<div class="srw-cal-bar" style="display:none;">' +
        '<span class="srw-cal-prompt">Enter real-world length between the 2 calibration points:</span>' +
        '<input type="number" step="any" min="0.0001" value="10" class="srw-cal-input">' +
        '<span class="srw-cal-unit-label">m</span>' +
        '<button type="button" class="srw-btn srw-btn-finish srw-cal-apply">Apply Scale</button>' +
        '<button type="button" class="srw-btn srw-cal-cancel">Cancel</button>' +
      '</div>' +
      '<div class="srw-body">' +
        '<div class="srw-stage">' +
          '<div class="srw-empty">' +
            '<div class="srw-empty-icon">&#128208;</div>' +
            '<h3 class="srw-empty-title">Offline Blueprint &amp; Floorplan Scale Takeoff</h3>' +
            '<p class="srw-empty-desc">Drop any blueprint, floorplan, roof photo, or CAD screenshot here — or load the built-in sample floorplan. Calibrate 2 points once, then trace lines, polylines, and polygon areas.</p>' +
            (opts.allowSample
              ? '<button type="button" class="srw-btn srw-btn-primary srw-empty-sample">Try Interactive Sample Floorplan</button>'
              : '') +
          '</div>' +
          '<canvas class="srw-canvas"></canvas>' +
        '</div>' +
        (opts.showSidebar
          ? '<aside class="srw-sidebar">' +
              '<div class="srw-panel">' +
                '<div class="srw-panel-title">Scale Calibration</div>' +
                '<div class="srw-scale-info">Not calibrated. Click 2 points on a known reference dimension.</div>' +
              '</div>' +
              '<div class="srw-panel srw-totals-grid">' +
                '<div><div class="srw-kpi-label">Total Length</div><div class="srw-kpi-val srw-total-len">0.00 m</div></div>' +
                '<div><div class="srw-kpi-label">Total Area</div><div class="srw-kpi-val srw-total-area">0.00 m²</div></div>' +
              '</div>' +
              '<div class="srw-panel srw-panel-list">' +
                '<div class="srw-panel-title">Takeoff Items (<span class="srw-item-count">0</span>)</div>' +
                '<table class="srw-table">' +
                  '<thead><tr><th>Label</th><th>Type</th><th>Value</th><th></th></tr></thead>' +
                  '<tbody class="srw-tbody"></tbody>' +
                '</table>' +
              '</div>' +
            '</aside>'
          : '') +
      '</div>' +
      '<div class="srw-statusbar">' +
        '<span class="srw-status-text">Ready — hold Shift for horizontal/vertical snap, press Enter or double-click to finish multi-point shapes.</span>' +
        '<span class="srw-coord-text">X: — , Y: —</span>' +
      '</div>';

    root.innerHTML = html;
    this.container.appendChild(root);

    this.el = {
      root: root,
      fileInput: root.querySelector(".srw-file-input"),
      btnSample: root.querySelector(".srw-btn-sample"),
      emptySample: root.querySelector(".srw-empty-sample"),
      modeBtns: root.querySelectorAll(".srw-mode-btn"),
      btnFinish: root.querySelector(".srw-btn-finish"),
      unitSelect: root.querySelector(".srw-unit-select"),
      btnCsv: root.querySelector(".srw-btn-csv"),
      btnJson: root.querySelector(".srw-btn-json"),
      btnPng: root.querySelector(".srw-btn-png"),
      btnReset: root.querySelector(".srw-btn-reset"),
      calBar: root.querySelector(".srw-cal-bar"),
      calInput: root.querySelector(".srw-cal-input"),
      calUnitLabel: root.querySelector(".srw-cal-unit-label"),
      calApply: root.querySelector(".srw-cal-apply"),
      calCancel: root.querySelector(".srw-cal-cancel"),
      stage: root.querySelector(".srw-stage"),
      empty: root.querySelector(".srw-empty"),
      canvas: root.querySelector(".srw-canvas"),
      scaleInfo: root.querySelector(".srw-scale-info"),
      totalLen: root.querySelector(".srw-total-len"),
      totalArea: root.querySelector(".srw-total-area"),
      itemCount: root.querySelector(".srw-item-count"),
      tbody: root.querySelector(".srw-tbody"),
      statusText: root.querySelector(".srw-status-text"),
      coordText: root.querySelector(".srw-coord-text")
    };

    if (this.el.unitSelect) this.el.unitSelect.value = this.unit;
    if (this.el.calUnitLabel) this.el.calUnitLabel.textContent = this.unit;
    this.ctx = this.el.canvas.getContext("2d");
  };

  ScaleRulerWidget.prototype._setStatus = function (msg) {
    if (this.el && this.el.statusText) this.el.statusText.textContent = msg;
  };

  ScaleRulerWidget.prototype._bindEvents = function () {
    var self = this;

    if (this.el.fileInput) {
      this._bound.onFile = function (e) {
        var f = e.target.files && e.target.files[0];
        if (f) {
          self.loadImage(f);
          e.target.value = "";
        }
      };
      this.el.fileInput.addEventListener("change", this._bound.onFile);
    }

    if (this.el.btnSample) {
      this._bound.onSample = function () { self.loadSampleBlueprint(false); };
      this.el.btnSample.addEventListener("click", this._bound.onSample);
    }
    if (this.el.emptySample) {
      this._bound.onEmptySample = function () { self.loadSampleBlueprint(false); };
      this.el.emptySample.addEventListener("click", this._bound.onEmptySample);
    }

    this._bound.onModeClick = function (e) {
      var m = e.currentTarget.getAttribute("data-mode");
      if (m) self.setMode(m);
    };
    Array.prototype.forEach.call(this.el.modeBtns || [], function (btn) {
      btn.addEventListener("click", self._bound.onModeClick);
    });

    if (this.el.btnFinish) {
      this._bound.onFinish = function () { self.finishActiveShape(); };
      this.el.btnFinish.addEventListener("click", this._bound.onFinish);
    }
    if (this.el.unitSelect) {
      this._bound.onUnit = function (e) { self.setUnit(e.target.value); };
      this.el.unitSelect.addEventListener("change", this._bound.onUnit);
    }
    if (this.el.btnCsv) {
      this._bound.onCsv = function () { self.exportCsv(true); };
      this.el.btnCsv.addEventListener("click", this._bound.onCsv);
    }
    if (this.el.btnJson) {
      this._bound.onJson = function () { self.exportJson(true); };
      this.el.btnJson.addEventListener("click", this._bound.onJson);
    }
    if (this.el.btnPng) {
      this._bound.onPng = function () { self.exportPng(true); };
      this.el.btnPng.addEventListener("click", this._bound.onPng);
    }
    if (this.el.btnReset) {
      this._bound.onReset = function () { self.reset(); };
      this.el.btnReset.addEventListener("click", this._bound.onReset);
    }

    // Inline calibration bar events
    this._bound.onCalApply = function () {
      if (!self._pendingCalPts || self._pendingCalPts.length < 2) return;
      var val = parseFloat(self.el.calInput.value);
      if (!(val > 0)) {
        self._setStatus("Enter a positive real-world reference length.");
        return;
      }
      self.calibrate(self._pendingCalPts[0], self._pendingCalPts[1], val, self.unit);
      self._hideCalBar();
      self.setMode("line");
    };
    this._bound.onCalCancel = function () {
      self._hideCalBar();
      self.currentPts = [];
      self._redraw();
    };
    this._bound.onCalKey = function (e) {
      if (e.key === "Enter") { e.preventDefault(); self._bound.onCalApply(); }
      if (e.key === "Escape") { e.preventDefault(); self._bound.onCalCancel(); }
    };
    if (this.el.calApply) this.el.calApply.addEventListener("click", this._bound.onCalApply);
    if (this.el.calCancel) this.el.calCancel.addEventListener("click", this._bound.onCalCancel);
    if (this.el.calInput) this.el.calInput.addEventListener("keydown", this._bound.onCalKey);

    // Drag & drop image onto stage
    this._bound.onDragOver = function (e) {
      e.preventDefault();
      self.el.stage.classList.add("srw-dragover");
    };
    this._bound.onDragLeave = function () {
      self.el.stage.classList.remove("srw-dragover");
    };
    this._bound.onDrop = function (e) {
      e.preventDefault();
      self.el.stage.classList.remove("srw-dragover");
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && f.type.startsWith("image/")) self.loadImage(f);
    };
    this.el.stage.addEventListener("dragover", this._bound.onDragOver);
    this.el.stage.addEventListener("dragleave", this._bound.onDragLeave);
    this.el.stage.addEventListener("drop", this._bound.onDrop);

    // Canvas drawing events
    this._bound.onMouseMove = function (e) {
      if (!self.img) return;
      self.hoverPt = self._getCanvasPoint(e);
      if (self.el.coordText) {
        self.el.coordText.textContent = "X: " + Math.round(self.hoverPt.x) + " px , Y: " + Math.round(self.hoverPt.y) + " px";
      }
      self._redraw();
    };
    this._bound.onClick = function (e) {
      if (!self.img) return;
      var pt = self._getCanvasPoint(e);

      if (self.mode === "calibrate") {
        if (self.currentPts.length >= 2) self.currentPts = [];
        self.currentPts.push(pt);
        if (self.currentPts.length === 2) {
          self._pendingCalPts = self.currentPts.slice();
          self._showCalBar();
        }
        self._redraw();
        return;
      }

      if (!self.scaleState) {
        self._setStatus("Calibrate scale first: click 2 points on a known reference dimension.");
        self.setMode("calibrate");
        return;
      }

      self.currentPts.push(pt);
      if (self.mode === "line" && self.currentPts.length === 2) {
        self.finishActiveShape();
      } else {
        self._redraw();
      }
    };
    this._bound.onDblClick = function (e) {
      if (!self.img) return;
      e.preventDefault();
      if (self.mode === "polyline" || self.mode === "area") {
        // Remove duplicate click point added right before dblclick if tiny distance
        if (self.currentPts.length >= 2) {
          var a = self.currentPts[self.currentPts.length - 1];
          var b = self.currentPts[self.currentPts.length - 2];
          if (distancePx(a, b) < 4) self.currentPts.pop();
        }
        self.finishActiveShape();
      }
    };
    this.el.canvas.addEventListener("mousemove", this._bound.onMouseMove);
    this.el.canvas.addEventListener("click", this._bound.onClick);
    this.el.canvas.addEventListener("dblclick", this._bound.onDblClick);

    this._bound.onKeyDown = function (e) {
      if (self._destroyed) return;
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "Enter") {
        self.finishActiveShape();
      } else if (e.key === "Escape") {
        self.currentPts = [];
        self._hideCalBar();
        self._redraw();
      }
    };
    window.addEventListener("keydown", this._bound.onKeyDown);
  };

  ScaleRulerWidget.prototype._showCalBar = function () {
    if (!this.el.calBar) return;
    this.el.calUnitLabel.textContent = this.unit;
    this.el.calBar.style.display = "flex";
    this.el.calInput.focus();
    this.el.calInput.select();
    this._setStatus("Enter the real length between the 2 golden calibration ticks and click Apply Scale.");
  };

  ScaleRulerWidget.prototype._hideCalBar = function () {
    this._pendingCalPts = null;
    if (this.el && this.el.calBar) this.el.calBar.style.display = "none";
  };

  ScaleRulerWidget.prototype._getCanvasPoint = function (e) {
    var rect = this.el.canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (this.el.canvas.width / Math.max(1, rect.width));
    var y = (e.clientY - rect.top) * (this.el.canvas.height / Math.max(1, rect.height));
    if (e.shiftKey && this.currentPts.length > 0) {
      var prev = this.currentPts[this.currentPts.length - 1];
      if (Math.abs(x - prev.x) > Math.abs(y - prev.y)) y = prev.y;
      else x = prev.x;
    }
    return { x: x, y: y };
  };

  ScaleRulerWidget.prototype.loadImage = function (srcOrFile) {
    var self = this;
    if (typeof File !== "undefined" && srcOrFile instanceof File) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          self.loadImage(reader.result).then(resolve).catch(reject);
        };
        reader.onerror = reject;
        reader.readAsDataURL(srcOrFile);
      });
    }

    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () {
        self.img = im;
        self.el.canvas.width = im.naturalWidth;
        self.el.canvas.height = im.naturalHeight;
        self.el.canvas.style.display = "block";
        self.el.empty.style.display = "none";
        self.items = [];
        self.currentPts = [];
        self.scaleState = null;
        self._hideCalBar();
        self.setMode("calibrate");
        self._renderAll();
        self._setStatus("Blueprint loaded (" + im.naturalWidth + "x" + im.naturalHeight + " px). Click 2 points on a known dimension to calibrate.");
        var info = { width: im.naturalWidth, height: im.naturalHeight };
        self._emit("onLoad", info);
        resolve(info);
      };
      im.onerror = function () {
        reject(new Error("ScaleRulerWidget: failed to load blueprint image."));
      };
      im.src = srcOrFile;
    });
  };

  ScaleRulerWidget.prototype.loadSampleBlueprint = function (autoCalibrate) {
    var self = this;
    var sample = createSampleBlueprintDataUrl();
    return this.loadImage(sample.dataUrl).then(function (info) {
      if (autoCalibrate) {
        var sc = sample.suggestedCalibration;
        self.calibrate(sc.p1, sc.p2, sc.realLength, sc.unit);
        self.setMode("line");
        self._setStatus("Sample floorplan loaded & pre-calibrated (50 px = 1.00 m). Draw lines, polylines, or room areas!");
      } else {
        self._setStatus("Sample floorplan loaded. Click the left & right ticks of the golden 10.00 m bar to calibrate!");
      }
      return info;
    });
  };

  ScaleRulerWidget.prototype.setMode = function (mode) {
    if (mode !== "calibrate" && mode !== "line" && mode !== "polyline" && mode !== "area") return;
    this.mode = mode;
    this.currentPts = [];
    this._hideCalBar();
    Array.prototype.forEach.call(this.el.modeBtns || [], function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-mode") === mode);
    });
    this._redraw();
  };

  ScaleRulerWidget.prototype.setUnit = function (unit) {
    if (!UNIT_FACTORS_TO_M[unit]) return;
    this.unit = unit;
    if (this.el.unitSelect) this.el.unitSelect.value = unit;
    if (this.el.calUnitLabel) this.el.calUnitLabel.textContent = unit;
    this._recomputeItems();
    this._renderAll();
    this._emit("onChange", { unit: this.unit, items: this.getMeasurements() });
  };

  ScaleRulerWidget.prototype.calibrate = function (p1, p2, realLength, unit) {
    var u = unit || this.unit;
    this.scaleState = calibrateScale(p1, p2, realLength, u);
    this.currentPts = [];
    this._recomputeItems();
    this._renderAll();
    this._setStatus(
      "Calibrated: " + this.scaleState.refPx.toFixed(1) + " px = " +
      this.scaleState.realLength + " " + this.scaleState.unit +
      " (" + this.scaleState.pxPerMeter.toFixed(2) + " px/m)."
    );
    this._emit("onCalibrate", this.getScale());
    return this.getScale();
  };

  ScaleRulerWidget.prototype.getScale = function () {
    return this.scaleState ? mergeOptions({}, this.scaleState) : null;
  };

  ScaleRulerWidget.prototype.finishActiveShape = function () {
    if (!this.scaleState) return null;
    var item = null;

    if ((this.mode === "line" || this.mode === "polyline") && this.currentPts.length >= 2) {
      var px = polylineLengthPx(this.currentPts);
      var val = pxToUnit(px, this.scaleState.pxPerMeter, this.unit);
      var count = this.items.length + 1;
      item = {
        id: this._idSeq++,
        label: (this.mode === "line" ? "Line " : "Polyline ") + count,
        type: this.mode,
        points: this.currentPts.map(function (p) { return { x: p.x, y: p.y }; }),
        rawPx: px,
        value: val
      };
    } else if (this.mode === "area" && this.currentPts.length >= 3) {
      var px2 = polygonAreaPx2(this.currentPts);
      var perimPx = polygonPerimeterPx(this.currentPts);
      var areaVal = px2ToUnit2(px2, this.scaleState.pxPerMeter, this.unit);
      var perimVal = pxToUnit(perimPx, this.scaleState.pxPerMeter, this.unit);
      item = {
        id: this._idSeq++,
        label: "Area " + (this.items.length + 1),
        type: "area",
        points: this.currentPts.map(function (p) { return { x: p.x, y: p.y }; }),
        rawPx2: px2,
        rawPerimPx: perimPx,
        value: areaVal,
        perimeter: perimVal
      };
    }

    if (item) {
      this.items.push(item);
      this.currentPts = [];
      this._renderAll();
      this._emit("onMeasure", item);
      this._emit("onChange", { unit: this.unit, items: this.getMeasurements() });
    }
    return item;
  };

  ScaleRulerWidget.prototype._recomputeItems = function () {
    if (!this.scaleState) return;
    var self = this;
    this.items.forEach(function (it) {
      if (it.type === "area") {
        it.value = px2ToUnit2(it.rawPx2, self.scaleState.pxPerMeter, self.unit);
        it.perimeter = pxToUnit(it.rawPerimPx, self.scaleState.pxPerMeter, self.unit);
      } else {
        it.value = pxToUnit(it.rawPx, self.scaleState.pxPerMeter, self.unit);
      }
    });
  };

  ScaleRulerWidget.prototype.getMeasurements = function () {
    var u = this.unit;
    return this.items.map(function (it) {
      return {
        id: it.id,
        label: it.label,
        type: it.type,
        value: it.value,
        perimeter: it.perimeter,
        unit: it.type === "area" ? (u + "²") : u,
        points: it.points.map(function (p) { return { x: +p.x.toFixed(2), y: +p.y.toFixed(2) }; })
      };
    });
  };

  ScaleRulerWidget.prototype.removeMeasurement = function (index) {
    if (index < 0 || index >= this.items.length) return;
    this.items.splice(index, 1);
    this._renderAll();
    this._emit("onChange", { unit: this.unit, items: this.getMeasurements() });
  };

  ScaleRulerWidget.prototype.exportCsv = function (download) {
    var csv = buildTakeoffCsv(this.items, this.unit);
    if (download !== false) {
      var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.download = "scaleruler-takeoff.csv";
      a.href = url;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    }
    this._emit("onExport", { format: "csv", content: csv, count: this.items.length });
    return csv;
  };

  ScaleRulerWidget.prototype.exportJson = function (download) {
    var payload = {
      version: ScaleRulerWidget.version,
      unit: this.unit,
      scale: this.getScale(),
      measurements: this.getMeasurements()
    };
    var json = JSON.stringify(payload, null, 2);
    if (download !== false) {
      var blob = new Blob([json], { type: "application/json;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.download = "scaleruler-takeoff.json";
      a.href = url;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    }
    this._emit("onExport", { format: "json", content: json, data: payload, count: this.items.length });
    return json;
  };

  ScaleRulerWidget.prototype.exportPng = function (download) {
    if (!this.img) return null;
    this._redraw();
    var dataUrl = this.el.canvas.toDataURL("image/png");
    if (download !== false) {
      var a = document.createElement("a");
      a.download = "scaleruler-annotated.png";
      a.href = dataUrl;
      a.click();
    }
    this._emit("onExport", { format: "png", dataUrl: dataUrl, count: this.items.length });
    return dataUrl;
  };

  ScaleRulerWidget.prototype.reset = function () {
    this.items = [];
    this.currentPts = [];
    this.scaleState = null;
    this._hideCalBar();
    this.setMode("calibrate");
    this._renderAll();
    this._setStatus("Takeoff cleared & scale reset.");
    this._emit("onReset", { cleared: true });
  };

  ScaleRulerWidget.prototype._renderSidebar = function () {
    if (!this.el.tbody) return;
    var self = this;
    var prec = this.options.precision;
    var u = this.unit;

    if (this.el.scaleInfo) {
      if (this.scaleState) {
        this.el.scaleInfo.innerHTML =
          "<strong>Calibrated</strong>: " + this.scaleState.refPx.toFixed(1) + " px = " +
          this.scaleState.realLength + " " + this.scaleState.unit +
          "<br><span class=\"srw-muted\">" + this.scaleState.pxPerMeter.toFixed(2) + " px/m</span>";
      } else {
        this.el.scaleInfo.textContent = "Not calibrated. Click 2 points on a known reference dimension.";
      }
    }

    var totalLen = 0, totalArea = 0;
    this.items.forEach(function (it) {
      if (it.type === "area") totalArea += it.value;
      else totalLen += it.value;
    });
    if (this.el.totalLen) this.el.totalLen.textContent = totalLen.toFixed(prec) + " " + u;
    if (this.el.totalArea) this.el.totalArea.textContent = totalArea.toFixed(prec) + " " + u + "²";
    if (this.el.itemCount) this.el.itemCount.textContent = String(this.items.length);

    this.el.tbody.innerHTML = "";
    this.items.forEach(function (it, idx) {
      var tr = document.createElement("tr");
      var tdLabel = document.createElement("td");
      var inp = document.createElement("input");
      inp.type = "text";
      inp.className = "srw-inline-label";
      inp.value = it.label;
      inp.addEventListener("change", function () {
        it.label = inp.value.trim() || it.label;
        self._redraw();
      });
      tdLabel.appendChild(inp);

      var tdType = document.createElement("td");
      tdType.textContent = it.type;

      var tdVal = document.createElement("td");
      var unitLabel = it.type === "area" ? (u + "²") : u;
      tdVal.innerHTML = "<strong>" + it.value.toFixed(prec) + " " + unitLabel + "</strong>";

      var tdDel = document.createElement("td");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "srw-del-btn";
      btn.textContent = "×";
      btn.title = "Delete measurement";
      btn.addEventListener("click", function () { self.removeMeasurement(idx); });
      tdDel.appendChild(btn);

      tr.appendChild(tdLabel);
      tr.appendChild(tdType);
      tr.appendChild(tdVal);
      tr.appendChild(tdDel);
      self.el.tbody.appendChild(tr);
    });
  };

  ScaleRulerWidget.prototype._drawShape = function (pts, color, closed, badgeText) {
    if (!pts || !pts.length) return;
    var ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    if (closed) {
      ctx.closePath();
      ctx.fillStyle = "rgba(34, 197, 94, 0.22)";
      ctx.fill();
    }
    ctx.stroke();

    for (var j = 0; j < pts.length; j++) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pts[j].x, pts[j].y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (badgeText) {
      var cx = 0, cy = 0;
      for (var k = 0; k < pts.length; k++) { cx += pts[k].x; cy += pts[k].y; }
      cx /= pts.length;
      cy /= pts.length;
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      var tw = ctx.measureText(badgeText).width + 16;
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fillRect(cx - tw / 2, cy - 14, tw, 26);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - tw / 2, cy - 14, tw, 26);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(badgeText, cx - tw / 2 + 8, cy + 4);
    }
    ctx.restore();
  };

  ScaleRulerWidget.prototype._redraw = function () {
    if (!this.img || !this.ctx) return;
    var ctx = this.ctx;
    var prec = this.options.precision;
    var u = this.unit;

    ctx.clearRect(0, 0, this.el.canvas.width, this.el.canvas.height);
    ctx.drawImage(this.img, 0, 0);

    // Draw saved calibration reference line subtly
    if (this.scaleState && this.scaleState.p1 && this.scaleState.p2) {
      this._drawShape(
        [this.scaleState.p1, this.scaleState.p2],
        "#f59e0b",
        false,
        "Ref: " + this.scaleState.realLength + " " + this.scaleState.unit
      );
    }

    // Draw saved takeoff items
    var self = this;
    this.items.forEach(function (it) {
      var color = it.type === "area" ? "#22c55e" : (it.type === "polyline" ? "#a855f7" : "#3b82f6");
      var unitLabel = it.type === "area" ? (u + "²") : u;
      self._drawShape(it.points, color, it.type === "area", it.label + ": " + it.value.toFixed(prec) + " " + unitLabel);
    });

    // Draw live rubber-band preview
    if (this.currentPts.length > 0) {
      var preview = (this.hoverPt && !(this.mode === "calibrate" && this.currentPts.length === 2))
        ? this.currentPts.concat([this.hoverPt])
        : this.currentPts;
      var liveBadge = "";
      if (this.scaleState && preview.length >= 2) {
        if (this.mode === "area" && preview.length >= 3) {
          var liveA = px2ToUnit2(polygonAreaPx2(preview), this.scaleState.pxPerMeter, u);
          liveBadge = liveA.toFixed(prec) + " " + u + "²";
        } else if (this.mode === "line" || this.mode === "polyline") {
          var liveL = pxToUnit(polylineLengthPx(preview), this.scaleState.pxPerMeter, u);
          liveBadge = liveL.toFixed(prec) + " " + u;
        }
      }
      this._drawShape(preview, this.mode === "calibrate" ? "#fbbf24" : "#38bdf8", false, liveBadge);
    }
  };

  ScaleRulerWidget.prototype._renderAll = function () {
    this._renderSidebar();
    this._redraw();
  };

  ScaleRulerWidget.prototype.destroy = function () {
    if (this._destroyed) return;
    this._destroyed = true;
    var self = this;

    if (this.el.fileInput && this._bound.onFile) this.el.fileInput.removeEventListener("change", this._bound.onFile);
    if (this.el.btnSample && this._bound.onSample) this.el.btnSample.removeEventListener("click", this._bound.onSample);
    if (this.el.emptySample && this._bound.onEmptySample) this.el.emptySample.removeEventListener("click", this._bound.onEmptySample);
    Array.prototype.forEach.call(this.el.modeBtns || [], function (btn) {
      btn.removeEventListener("click", self._bound.onModeClick);
    });
    if (this.el.btnFinish && this._bound.onFinish) this.el.btnFinish.removeEventListener("click", this._bound.onFinish);
    if (this.el.unitSelect && this._bound.onUnit) this.el.unitSelect.removeEventListener("change", this._bound.onUnit);
    if (this.el.btnCsv && this._bound.onCsv) this.el.btnCsv.removeEventListener("click", this._bound.onCsv);
    if (this.el.btnJson && this._bound.onJson) this.el.btnJson.removeEventListener("click", this._bound.onJson);
    if (this.el.btnPng && this._bound.onPng) this.el.btnPng.removeEventListener("click", this._bound.onPng);
    if (this.el.btnReset && this._bound.onReset) this.el.btnReset.removeEventListener("click", this._bound.onReset);
    if (this.el.calApply && this._bound.onCalApply) this.el.calApply.removeEventListener("click", this._bound.onCalApply);
    if (this.el.calCancel && this._bound.onCalCancel) this.el.calCancel.removeEventListener("click", this._bound.onCalCancel);
    if (this.el.calInput && this._bound.onCalKey) this.el.calInput.removeEventListener("keydown", this._bound.onCalKey);
    if (this.el.stage) {
      this.el.stage.removeEventListener("dragover", this._bound.onDragOver);
      this.el.stage.removeEventListener("dragleave", this._bound.onDragLeave);
      this.el.stage.removeEventListener("drop", this._bound.onDrop);
    }
    if (this.el.canvas) {
      this.el.canvas.removeEventListener("mousemove", this._bound.onMouseMove);
      this.el.canvas.removeEventListener("click", this._bound.onClick);
      this.el.canvas.removeEventListener("dblclick", this._bound.onDblClick);
    }
    window.removeEventListener("keydown", this._bound.onKeyDown);

    this.items = [];
    this.img = null;
    this.scaleState = null;
    this.container.innerHTML = "";
    this.el = null;
  };

  return ScaleRulerWidget;
});
