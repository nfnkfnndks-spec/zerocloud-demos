/**
 * ZeroCloudPdfRedact v1.0.0
 * Commercial Embeddable HTML5/JS True Burn-In PDF Redaction Widget.
 * 100% client-side, zero cloud upload, zero external dependencies.
 *
 * Copyright (c) 2026 ZeroCloud Tools
 * License: CodeCanyon Regular / Extended License
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    var builder = null;
    try { builder = require("./pdf-builder.js"); } catch (_) {}
    module.exports = factory(builder);
  } else {
    root.ZeroCloudPdfRedact = factory(root.ZeroCloudPdfBuilder);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (PdfBuilder) {
  "use strict";

  var DEFAULT_OPTIONS = {
    theme: "dark",
    defaultStyle: "black",
    pageSize: "a4",
    jpegQuality: 0.92,
    exportFilename: "redacted-clean-zero-metadata.pdf",
    maxPages: 100,
    allowSample: true,
    allowRotate: true,
    allowReorder: true,
    allowPngExport: true,
    showToolbar: true,
    showSidebar: true,
    pdfjsLib: null,
    onLoad: null,
    onRedact: null,
    onExport: null,
    onChange: null,
    onError: null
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

  function normalizeRect(rect, defaultStyle) {
    var rawX = Number(rect.x || 0);
    var rawY = Number(rect.y || 0);
    var rawW = Number(rect.width !== undefined ? rect.width : rect.w || 0);
    var rawH = Number(rect.height !== undefined ? rect.height : rect.h || 0);
    var x = Math.round(rawW >= 0 ? rawX : rawX + rawW);
    var y = Math.round(rawH >= 0 ? rawY : rawY + rawH);
    var width = Math.max(1, Math.round(Math.abs(rawW)));
    var height = Math.max(1, Math.round(Math.abs(rawH)));
    var style = rect.style || defaultStyle || "black";
    if (style !== "black" && style !== "pixelate" && style !== "white") {
      style = "black";
    }
    return { x: x, y: y, width: width, height: height, style: style };
  }

  function createSampleDocumentDataUrls() {
    var urls = [];
    // Page 1: Synthetic Confidential NDA & Bank Settlement Form
    var c1 = document.createElement("canvas");
    c1.width = 1000;
    c1.height = 1320;
    var g = c1.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 1000, 1320);

    // Header bar
    g.fillStyle = "#0f172a";
    g.fillRect(0, 0, 1000, 118);
    g.fillStyle = "#f8fafc";
    g.font = "bold 30px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    g.fillText("NORTHSTAR SETTLEMENT & TAX STATEMENT", 54, 58);
    g.fillStyle = "#94a3b8";
    g.font = "16px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    g.fillText("SYNTHETIC SAMPLE DOCUMENT FOR REDACTION TESTING  |  PAGE 1 OF 2", 54, 92);

    // Highlighted PII block
    g.fillStyle = "#fff1f2";
    g.strokeStyle = "#fda4af";
    g.lineWidth = 2;
    g.fillRect(54, 152, 892, 340);
    g.strokeRect(54, 152, 892, 340);

    g.fillStyle = "#9f1239";
    g.font = "bold 18px sans-serif";
    g.fillText("SENSITIVE CLIENT INFORMATION (DRAG OVER VALUES BELOW TO REDACT)", 78, 188);

    var fields = [
      ["Client Legal Name:", "Jordan A. Mercer (Demo Account)"],
      ["Social Security / Tax ID:", "XXX-48-9204  (Sample ID)"],
      ["Wire Routing / IBAN:", "021000021  /  ACCT #8849-2031-7740"],
      ["Home Mailing Address:", "742 Evergreen Terrace, Suite 410, Austin, TX 78701"],
      ["Verified Phone & Email:", "+1 (512) 555-0194  |  jordan.mercer@example.test"],
      ["Settlement Total:", "$148,500.00 USD  (Escrow Ref #NS-2026-0891)"]
    ];

    var y = 232;
    for (var i = 0; i < fields.length; i++) {
      g.fillStyle = "#475569";
      g.font = "bold 17px sans-serif";
      g.fillText(fields[i][0], 78, y);
      g.fillStyle = "#0f172a";
      g.font = "bold 18px monospace";
      g.fillText(fields[i][1], 320, y);
      y += 42;
    }

    // Body clauses
    g.fillStyle = "#0f172a";
    g.font = "bold 22px sans-serif";
    g.fillText("1. Confidentiality & True Redaction Verification", 54, 550);
    g.fillStyle = "#334155";
    g.font = "17px sans-serif";
    var lines = [
      "Standard PDF editors frequently place a black rectangle annotation on top of underlying",
      "text without removing the original character stream. Anyone can press Ctrl+A, copy, and",
      "paste the supposedly hidden Tax ID, wire account, or salary directly into Notepad.",
      "",
      "ZeroCloud PDF Redact Widget rasterizes every page inside your local browser canvas,",
      "permanently overwrites the raw RGB pixels inside every redaction rectangle, and encodes",
      "a brand-new PDF 1.4 file with zero selectable text layer and zero author metadata.",
      "",
      "Try it now:",
      "  1. Drag rectangles over the Tax ID, Account #, and Email in the pink section above.",
      "  2. Switch between Solid Black, Heavy Mosaic, or Whiteout modes in the toolbar.",
      "  3. Click 'Export Clean PDF' and verify in any PDF viewer that zero text can be copied."
    ];
    var ly = 592;
    for (var l = 0; l < lines.length; l++) {
      g.fillText(lines[l], 54, ly);
      ly += 30;
    }

    // Table section
    g.fillStyle = "#f8fafc";
    g.fillRect(54, 985, 892, 46);
    g.strokeStyle = "#cbd5e1";
    g.lineWidth = 1.5;
    g.strokeRect(54, 985, 892, 210);
    g.fillStyle = "#0f172a";
    g.font = "bold 16px sans-serif";
    g.fillText("DATE", 74, 1014);
    g.fillText("DESCRIPTION", 230, 1014);
    g.fillText("INTERNAL CODE", 620, 1014);
    g.fillText("AMOUNT", 820, 1014);

    var txRows = [
      ["2026-04-01", "Milestone 1 Disbursement — Escrow Clear", "TXN-99401-A", "$48,500.00"],
      ["2026-05-15", "Milestone 2 Disbursement — Client Signoff", "TXN-99482-B", "$60,000.00"],
      ["2026-06-30", "Final Retainer Release — Holdback Clear", "TXN-99519-C", "$40,000.00"]
    ];
    var ty = 1068;
    g.font = "16px monospace";
    for (var r = 0; r < txRows.length; r++) {
      g.fillStyle = "#334155";
      g.fillText(txRows[r][0], 74, ty);
      g.fillText(txRows[r][1], 230, ty);
      g.fillStyle = "#b91c1c";
      g.fillText(txRows[r][2], 620, ty);
      g.fillStyle = "#0f172a";
      g.fillText(txRows[r][3], 820, ty);
      ty += 46;
    }

    g.fillStyle = "#94a3b8";
    g.font = "14px sans-serif";
    g.fillText("Generated locally in-browser by ZeroCloud PDF Redact Widget (Synthetic Demo Data)", 54, 1272);
    urls.push({ dataUrl: c1.toDataURL("image/png"), name: "Sample-Settlement-Page1.png" });

    // Page 2: Synthetic Signature & Witness Addendum
    var c2 = document.createElement("canvas");
    c2.width = 1000;
    c2.height = 1320;
    var g2 = c2.getContext("2d");
    g2.fillStyle = "#ffffff";
    g2.fillRect(0, 0, 1000, 1320);

    g2.fillStyle = "#0f172a";
    g2.fillRect(0, 0, 1000, 118);
    g2.fillStyle = "#f8fafc";
    g2.font = "bold 30px sans-serif";
    g2.fillText("ADDENDUM B — SIGNATURE & IDENTITY VERIFICATION", 54, 58);
    g2.fillStyle = "#94a3b8";
    g2.font = "16px sans-serif";
    g2.fillText("SYNTHETIC SAMPLE DOCUMENT FOR MULTI-PAGE EXPORT  |  PAGE 2 OF 2", 54, 92);

    g2.fillStyle = "#f1f5f9";
    g2.strokeStyle = "#cbd5e1";
    g2.lineWidth = 2;
    g2.fillRect(54, 165, 892, 260);
    g2.strokeRect(54, 165, 892, 260);

    g2.fillStyle = "#0f172a";
    g2.font = "bold 20px sans-serif";
    g2.fillText("Authorized Signatory Record", 82, 210);
    g2.font = "17px monospace";
    g2.fillStyle = "#334155";
    g2.fillText("Passport / License ID : DL-TX-77401928  (Sample)", 82, 262);
    g2.fillText("Date of Birth         : 1988-09-14      (Sample)", 82, 304);
    g2.fillText("Emergency Contact     : Taylor R. Mercer  +1 (512) 555-0148", 82, 346);
    g2.fillText("Internal Case Key     : CASE-PRIV-2026-4412", 82, 388);

    // Simulated handwritten signature
    g2.strokeStyle = "#1e3a8a";
    g2.lineWidth = 4;
    g2.beginPath();
    g2.moveTo(95, 560);
    g2.bezierCurveTo(140, 480, 190, 610, 250, 530);
    g2.bezierCurveTo(290, 490, 320, 575, 410, 540);
    g2.stroke();
    g2.strokeStyle = "#64748b";
    g2.lineWidth = 1.5;
    g2.beginPath();
    g2.moveTo(82, 600);
    g2.lineTo(460, 600);
    g2.stroke();
    g2.fillStyle = "#475569";
    g2.font = "15px sans-serif";
    g2.fillText("Authorized Signature (Drag box here to redact signature)", 82, 626);

    g2.fillStyle = "#ecfdf5";
    g2.strokeStyle = "#6ee7b7";
    g2.lineWidth = 2;
    g2.fillRect(54, 710, 892, 180);
    g2.strokeRect(54, 710, 892, 180);
    g2.fillStyle = "#065f46";
    g2.font = "bold 20px sans-serif";
    g2.fillText("MULTI-PAGE CONTROLS CHECKLIST", 82, 756);
    g2.font = "16px sans-serif";
    g2.fillText("• Reorder Page 1 and Page 2 using the Up / Down buttons in the left sidebar.", 82, 796);
    g2.fillText("• Rotate any page 90 degrees or remove unwanted pages before exporting.", 82, 828);
    g2.fillText("• Exported PDF merges all pages with burned-in redactions & 0 bytes sent to any server.", 82, 860);

    urls.push({ dataUrl: c2.toDataURL("image/png"), name: "Sample-Addendum-Page2.png" });
    return urls;
  }

  function ZeroCloudPdfRedact(container, options) {
    if (typeof container === "string") {
      container = document.querySelector(container);
    }
    if (!container || !container.appendChild) {
      throw new Error("ZeroCloudPdfRedact: valid DOM container element or selector is required.");
    }

    this.container = container;
    this.options = mergeOptions(DEFAULT_OPTIONS, options);
    this.pages = []; // { id, img, src, boxes: [{x,y,width,height,style}], rotation, name }
    this.activeIndex = -1;
    this.maskStyle = this.options.defaultStyle;
    this._dragging = false;
    this._sx = 0;
    this._sy = 0;
    this._cx = 0;
    this._cy = 0;
    this._idSeq = 1;
    this._destroyed = false;
    this._bound = {};

    this._mount();
    this._bindEvents();
    this._renderAll();
  }

  ZeroCloudPdfRedact.version = "1.0.0";
  ZeroCloudPdfRedact.normalizeRect = normalizeRect;

  ZeroCloudPdfRedact.prototype._emit = function (cbName, payload) {
    var fn = this.options[cbName];
    if (typeof fn === "function") {
      try {
        fn.call(this, payload);
      } catch (err) {
        if (cbName !== "onError") {
          this._emitError(err);
        }
      }
    }
  };

  ZeroCloudPdfRedact.prototype._emitError = function (err) {
    var message = err && err.message ? err.message : String(err);
    this._setStatus(message, "error");
    this._emit("onError", { message: message, error: err });
  };

  ZeroCloudPdfRedact.prototype._mount = function () {
    var opts = this.options;
    this.container.innerHTML = "";

    var root = document.createElement("div");
    root.className = "zcpr-root";
    root.setAttribute("data-theme", opts.theme === "light" ? "light" : "dark");

    var html = "";
    if (opts.showToolbar) {
      html +=
        '<div class="zcpr-toolbar">' +
          '<div class="zcpr-group">' +
            '<label class="zcpr-btn zcpr-btn-primary" title="Load PNG, JPG, WebP, or PDF pages">' +
              '<span>+ Load Files</span>' +
              '<input type="file" class="zcpr-file-input" accept="image/*,.pdf,application/pdf" multiple>' +
            '</label>' +
            (opts.allowSample
              ? '<button type="button" class="zcpr-btn zcpr-btn-sample">Load Sample Contract</button>'
              : '') +
          '</div>' +
          '<div class="zcpr-group">' +
            '<select class="zcpr-select zcpr-style-select" aria-label="Redaction style">' +
              '<option value="black">Solid Black Burn-In</option>' +
              '<option value="pixelate">Heavy Mosaic Burn-In</option>' +
              '<option value="white">Whiteout Burn-In</option>' +
            '</select>' +
            '<button type="button" class="zcpr-btn zcpr-btn-undo" title="Undo last redaction (Ctrl+Z)">Undo</button>' +
            '<button type="button" class="zcpr-btn zcpr-btn-clear" title="Clear all boxes on current page">Clear Page</button>' +
            (opts.allowRotate
              ? '<button type="button" class="zcpr-btn zcpr-btn-rotate" title="Rotate active page 90°">Rotate 90°</button>'
              : '') +
          '</div>' +
          '<div class="zcpr-group zcpr-group-right">' +
            (opts.allowPngExport
              ? '<button type="button" class="zcpr-btn zcpr-btn-png" title="Download current redacted page as PNG">Export PNG</button>'
              : '') +
            '<button type="button" class="zcpr-btn zcpr-btn-export">Export Clean PDF</button>' +
          '</div>' +
        '</div>';
    }

    html +=
      '<div class="zcpr-body">' +
        (opts.showSidebar
          ? '<aside class="zcpr-sidebar">' +
              '<div class="zcpr-sidebar-head">' +
                '<span class="zcpr-sidebar-title">Pages (<span class="zcpr-page-count">0</span>)</span>' +
                '<span class="zcpr-badge-offline">0 Bytes Uploaded</span>' +
              '</div>' +
              '<div class="zcpr-page-list"></div>' +
            '</aside>'
          : '') +
        '<div class="zcpr-stage">' +
          '<div class="zcpr-empty">' +
            '<div class="zcpr-empty-icon">&#128274;</div>' +
            '<h3 class="zcpr-empty-title">100% Client-Side True Burn-In PDF Redaction</h3>' +
            '<p class="zcpr-empty-desc">Drop PNG, JPG, WebP, or scanned PDF pages here — or click <strong>Load Sample Contract</strong> to test irreversible pixel redaction immediately. Zero files ever leave this browser.</p>' +
            (opts.allowSample
              ? '<button type="button" class="zcpr-btn zcpr-btn-primary zcpr-empty-sample">Try 1-Click Sample Document</button>'
              : '') +
          '</div>' +
          '<canvas class="zcpr-canvas"></canvas>' +
        '</div>' +
      '</div>' +
      '<div class="zcpr-statusbar">' +
        '<span class="zcpr-status-text">Ready — 100% offline client-side engine.</span>' +
        '<span class="zcpr-stats-text">0 pages · 0 redactions</span>' +
      '</div>';

    root.innerHTML = html;
    this.container.appendChild(root);

    this.el = {
      root: root,
      fileInput: root.querySelector(".zcpr-file-input"),
      btnSample: root.querySelector(".zcpr-btn-sample"),
      emptySample: root.querySelector(".zcpr-empty-sample"),
      styleSelect: root.querySelector(".zcpr-style-select"),
      btnUndo: root.querySelector(".zcpr-btn-undo"),
      btnClear: root.querySelector(".zcpr-btn-clear"),
      btnRotate: root.querySelector(".zcpr-btn-rotate"),
      btnPng: root.querySelector(".zcpr-btn-png"),
      btnExport: root.querySelector(".zcpr-btn-export"),
      pageCount: root.querySelector(".zcpr-page-count"),
      pageList: root.querySelector(".zcpr-page-list"),
      stage: root.querySelector(".zcpr-stage"),
      empty: root.querySelector(".zcpr-empty"),
      canvas: root.querySelector(".zcpr-canvas"),
      statusText: root.querySelector(".zcpr-status-text"),
      statsText: root.querySelector(".zcpr-stats-text")
    };

    if (this.el.styleSelect) {
      this.el.styleSelect.value = this.maskStyle;
    }
    this.ctx = this.el.canvas.getContext("2d");
  };

  ZeroCloudPdfRedact.prototype._setStatus = function (msg, level) {
    if (!this.el || !this.el.statusText) return;
    this.el.statusText.textContent = msg;
    this.el.statusText.setAttribute("data-level", level || "info");
  };

  ZeroCloudPdfRedact.prototype._bindEvents = function () {
    var self = this;

    if (this.el.fileInput) {
      this._bound.onFileChange = function (e) {
        if (e.target.files && e.target.files.length) {
          self.loadFile(e.target.files);
          e.target.value = "";
        }
      };
      this.el.fileInput.addEventListener("change", this._bound.onFileChange);
    }

    if (this.el.btnSample) {
      this._bound.onSample = function () { self.loadSampleDocument(); };
      this.el.btnSample.addEventListener("click", this._bound.onSample);
    }
    if (this.el.emptySample) {
      this._bound.onEmptySample = function () { self.loadSampleDocument(); };
      this.el.emptySample.addEventListener("click", this._bound.onEmptySample);
    }

    if (this.el.styleSelect) {
      this._bound.onStyleChange = function (e) {
        self.maskStyle = e.target.value;
        self._setStatus("Redaction brush set to: " + self.maskStyle);
      };
      this.el.styleSelect.addEventListener("change", this._bound.onStyleChange);
    }

    if (this.el.btnUndo) {
      this._bound.onUndo = function () { self.undo(); };
      this.el.btnUndo.addEventListener("click", this._bound.onUndo);
    }
    if (this.el.btnClear) {
      this._bound.onClear = function () { self.clear(); };
      this.el.btnClear.addEventListener("click", this._bound.onClear);
    }
    if (this.el.btnRotate) {
      this._bound.onRotate = function () { self.rotatePage(self.activeIndex, 90); };
      this.el.btnRotate.addEventListener("click", this._bound.onRotate);
    }
    if (this.el.btnPng) {
      this._bound.onPng = function () { self.exportPng(); };
      this.el.btnPng.addEventListener("click", this._bound.onPng);
    }
    if (this.el.btnExport) {
      this._bound.onExport = function () { self.exportPdf(); };
      this.el.btnExport.addEventListener("click", this._bound.onExport);
    }

    // Drag & drop files onto stage
    this._bound.onDragOver = function (e) {
      e.preventDefault();
      self.el.stage.classList.add("zcpr-dragover");
    };
    this._bound.onDragLeave = function () {
      self.el.stage.classList.remove("zcpr-dragover");
    };
    this._bound.onDrop = function (e) {
      e.preventDefault();
      self.el.stage.classList.remove("zcpr-dragover");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        self.loadFile(e.dataTransfer.files);
      }
    };
    this.el.stage.addEventListener("dragover", this._bound.onDragOver);
    this.el.stage.addEventListener("dragleave", this._bound.onDragLeave);
    this.el.stage.addEventListener("drop", this._bound.onDrop);

    // Pointer drawing on canvas (mouse + touch unified)
    this._bound.onPointerDown = function (e) {
      if (self.activeIndex < 0 || e.button > 0) return;
      e.preventDefault();
      var pt = self._getCanvasPoint(e);
      self._dragging = true;
      self._sx = self._cx = pt.x;
      self._sy = self._cy = pt.y;
      if (self.el.canvas.setPointerCapture && e.pointerId !== undefined) {
        try { self.el.canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    };
    this._bound.onPointerMove = function (e) {
      if (!self._dragging) return;
      var pt = self._getCanvasPoint(e);
      self._cx = pt.x;
      self._cy = pt.y;
      self._renderCanvas();
    };
    this._bound.onPointerUp = function () {
      if (!self._dragging) return;
      self._dragging = false;
      var w = self._cx - self._sx;
      var h = self._cy - self._sy;
      if (Math.abs(w) >= 6 && Math.abs(h) >= 6) {
        self.addRedaction({
          x: self._sx,
          y: self._sy,
          width: w,
          height: h,
          style: self.maskStyle
        }, self.activeIndex);
      } else {
        self._renderCanvas();
      }
    };
    this.el.canvas.addEventListener("pointerdown", this._bound.onPointerDown);
    window.addEventListener("pointermove", this._bound.onPointerMove);
    window.addEventListener("pointerup", this._bound.onPointerUp);

    // Keyboard Undo shortcut when widget is focused
    this._bound.onKeyDown = function (e) {
      if (self._destroyed) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (self.el.root.contains(document.activeElement) || document.activeElement === document.body) {
          if (self.activeIndex >= 0 && self.pages[self.activeIndex].boxes.length > 0) {
            e.preventDefault();
            self.undo();
          }
        }
      }
    };
    window.addEventListener("keydown", this._bound.onKeyDown);
  };

  ZeroCloudPdfRedact.prototype._getCanvasPoint = function (e) {
    var rect = this.el.canvas.getBoundingClientRect();
    var scaleX = this.el.canvas.width / Math.max(1, rect.width);
    var scaleY = this.el.canvas.height / Math.max(1, rect.height);
    var x = Math.max(0, Math.min(this.el.canvas.width, (e.clientX - rect.left) * scaleX));
    var y = Math.max(0, Math.min(this.el.canvas.height, (e.clientY - rect.top) * scaleY));
    return { x: x, y: y };
  };

  ZeroCloudPdfRedact.prototype.loadImageDataUrl = function (dataUrl, name) {
    var self = this;
    return new Promise(function (resolve, reject) {
      if (self.pages.length >= self.options.maxPages) {
        var limitErr = new Error("Maximum page limit reached (" + self.options.maxPages + ").");
        self._emitError(limitErr);
        reject(limitErr);
        return;
      }
      var img = new Image();
      img.onload = function () {
        var page = {
          id: self._idSeq++,
          img: img,
          src: dataUrl,
          boxes: [],
          rotation: 0,
          name: name || ("Page " + (self.pages.length + 1))
        };
        self.pages.push(page);
        self.activeIndex = self.pages.length - 1;
        self._renderAll();
        self._setStatus("Loaded \"" + page.name + "\" (" + img.naturalWidth + "x" + img.naturalHeight + " px). Drag on canvas to redact.");
        var info = {
          pageIndex: self.activeIndex,
          pageCount: self.pages.length,
          name: page.name,
          width: img.naturalWidth,
          height: img.naturalHeight
        };
        self._emit("onLoad", info);
        self._emit("onChange", self._getSummary());
        resolve(info);
      };
      img.onerror = function () {
        var err = new Error("Failed to decode image: " + (name || "unknown"));
        self._emitError(err);
        reject(err);
      };
      img.src = dataUrl;
    });
  };

  ZeroCloudPdfRedact.prototype._loadPdfFile = function (file) {
    var self = this;
    var pdfjs = this.options.pdfjsLib || (typeof window !== "undefined" ? window.pdfjsLib : null);

    return file.arrayBuffer().then(function (buf) {
      var u8 = new Uint8Array(buf);

      // Path A: Optional PDF.js adapter provided by host app
      if (pdfjs && typeof pdfjs.getDocument === "function") {
        return pdfjs.getDocument({ data: u8 }).promise.then(function (pdfDoc) {
          var chain = Promise.resolve();
          var loaded = [];
          for (var p = 1; p <= pdfDoc.numPages; p++) {
            (function (pageNum) {
              chain = chain.then(function () {
                return pdfDoc.getPage(pageNum).then(function (pg) {
                  var vp = pg.getViewport({ scale: 2.0 });
                  var c = document.createElement("canvas");
                  c.width = vp.width;
                  c.height = vp.height;
                  return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () {
                    return self.loadImageDataUrl(c.toDataURL("image/png"), file.name + " (P" + pageNum + ")").then(function (info) {
                      loaded.push(info);
                    });
                  });
                });
              });
            })(p);
          }
          return chain.then(function () { return loaded; });
        });
      }

      // Path B: Zero-dependency pure JS extraction for scanned/image-based PDFs
      if (PdfBuilder && typeof PdfBuilder.extractEmbeddedJpegsFromPdf === "function") {
        var jpegs = PdfBuilder.extractEmbeddedJpegsFromPdf(u8);
        if (jpegs.length > 0) {
          var chain2 = Promise.resolve();
          var loaded2 = [];
          jpegs.forEach(function (jpgBytes, idx) {
            chain2 = chain2.then(function () {
              return new Promise(function (res, rej) {
                var blob = new Blob([jpgBytes], { type: "image/jpeg" });
                var reader = new FileReader();
                reader.onload = function () {
                  self.loadImageDataUrl(reader.result, file.name + " (P" + (idx + 1) + ")")
                    .then(function (info) { loaded2.push(info); res(); })
                    .catch(rej);
                };
                reader.onerror = rej;
                reader.readAsDataURL(blob);
              });
            });
          });
          return chain2.then(function () { return loaded2; });
        }
      }

      var err = new Error(
        "Vector PDF detected without PDF.js configured. Drop PNG/JPG/WebP or scanned PDF pages, or pass options.pdfjsLib to rasterize vector PDFs."
      );
      self._emitError(err);
      return Promise.reject(err);
    });
  };

  ZeroCloudPdfRedact.prototype.loadFile = function (fileOrList) {
    var self = this;
    var files = [];
    if (!fileOrList) return Promise.resolve([]);
    if (typeof FileList !== "undefined" && fileOrList instanceof FileList) {
      files = Array.prototype.slice.call(fileOrList);
    } else if (Array.isArray(fileOrList)) {
      files = fileOrList;
    } else {
      files = [fileOrList];
    }

    var results = [];
    var chain = Promise.resolve();

    files.forEach(function (f) {
      chain = chain.then(function () {
        if (!f) return;
        var isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
        if (isPdf) {
          return self._loadPdfFile(f).then(function (arr) {
            results = results.concat(arr);
          });
        }
        if (f.type && !f.type.startsWith("image/")) {
          self._emitError(new Error("Unsupported file type: " + f.name));
          return;
        }
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () {
            self.loadImageDataUrl(reader.result, f.name)
              .then(function (info) { results.push(info); resolve(); })
              .catch(reject);
          };
          reader.onerror = function () {
            var err = new Error("Failed reading file: " + f.name);
            self._emitError(err);
            reject(err);
          };
          reader.readAsDataURL(f);
        });
      });
    });

    return chain.then(function () { return results; });
  };

  ZeroCloudPdfRedact.prototype.loadSampleDocument = function () {
    var self = this;
    var samples = createSampleDocumentDataUrls();
    var chain = Promise.resolve();
    var loaded = [];
    samples.forEach(function (s) {
      chain = chain.then(function () {
        return self.loadImageDataUrl(s.dataUrl, s.name).then(function (info) {
          loaded.push(info);
        });
      });
    });
    return chain.then(function () {
      self.activeIndex = Math.max(0, self.pages.length - samples.length);
      self._renderAll();
      self._setStatus("Sample 2-page confidential contract loaded. Drag over any sensitive field to burn-in redact.");
      return loaded;
    });
  };

  ZeroCloudPdfRedact.prototype.addRedaction = function (rect, pageIndex) {
    var idx = pageIndex !== undefined ? pageIndex : this.activeIndex;
    if (idx < 0 || idx >= this.pages.length) return null;
    var box = normalizeRect(rect, this.maskStyle);
    this.pages[idx].boxes.push(box);
    this._renderAll();
    this._setStatus("Added " + box.style + " burn-in mask (" + box.width + "x" + box.height + " px) on Page " + (idx + 1) + ".");
    var payload = {
      pageIndex: idx,
      redaction: box,
      pageRedactionCount: this.pages[idx].boxes.length,
      totalRedactions: this._countTotalBoxes()
    };
    this._emit("onRedact", payload);
    this._emit("onChange", this._getSummary());
    return box;
  };

  ZeroCloudPdfRedact.prototype.undo = function (pageIndex) {
    var idx = pageIndex !== undefined ? pageIndex : this.activeIndex;
    if (idx < 0 || idx >= this.pages.length) return null;
    var removed = this.pages[idx].boxes.pop() || null;
    this._renderAll();
    if (removed) {
      this._setStatus("Undid last redaction on Page " + (idx + 1) + ".");
      this._emit("onChange", this._getSummary());
    }
    return removed;
  };

  ZeroCloudPdfRedact.prototype.clear = function (pageIndex) {
    if (pageIndex === "all") {
      this.pages.forEach(function (pg) { pg.boxes = []; });
      this._renderAll();
      this._setStatus("Cleared all redaction boxes across all pages.");
      this._emit("onChange", this._getSummary());
      return;
    }
    var idx = pageIndex !== undefined ? pageIndex : this.activeIndex;
    if (idx < 0 || idx >= this.pages.length) return;
    this.pages[idx].boxes = [];
    this._renderAll();
    this._setStatus("Cleared all redaction boxes on Page " + (idx + 1) + ".");
    this._emit("onChange", this._getSummary());
  };

  ZeroCloudPdfRedact.prototype.rotatePage = function (pageIndex, degrees) {
    var idx = pageIndex !== undefined ? pageIndex : this.activeIndex;
    if (idx < 0 || idx >= this.pages.length) return;
    var deg = Number(degrees || 90);
    this.pages[idx].rotation = (this.pages[idx].rotation + deg + 360) % 360;
    this.pages[idx].boxes = [];
    this._renderAll();
    this._setStatus("Rotated Page " + (idx + 1) + " to " + this.pages[idx].rotation + "°.");
    this._emit("onChange", this._getSummary());
  };

  ZeroCloudPdfRedact.prototype.movePage = function (fromIndex, toIndex) {
    if (
      fromIndex < 0 || fromIndex >= this.pages.length ||
      toIndex < 0 || toIndex >= this.pages.length ||
      fromIndex === toIndex
    ) return;
    var item = this.pages.splice(fromIndex, 1)[0];
    this.pages.splice(toIndex, 0, item);
    this.activeIndex = toIndex;
    this._renderAll();
    this._emit("onChange", this._getSummary());
  };

  ZeroCloudPdfRedact.prototype.removePage = function (pageIndex) {
    if (pageIndex < 0 || pageIndex >= this.pages.length) return;
    this.pages.splice(pageIndex, 1);
    if (this.pages.length === 0) {
      this.activeIndex = -1;
    } else if (this.activeIndex >= this.pages.length) {
      this.activeIndex = this.pages.length - 1;
    }
    this._renderAll();
    this._setStatus("Removed page. " + this.pages.length + " page(s) remaining.");
    this._emit("onChange", this._getSummary());
  };

  ZeroCloudPdfRedact.prototype.getPages = function () {
    return this.pages.map(function (pg, i) {
      return {
        index: i,
        id: pg.id,
        name: pg.name,
        rotation: pg.rotation,
        width: pg.img.naturalWidth,
        height: pg.img.naturalHeight,
        redactions: pg.boxes.slice()
      };
    });
  };

  ZeroCloudPdfRedact.prototype._countTotalBoxes = function () {
    var total = 0;
    for (var i = 0; i < this.pages.length; i++) total += this.pages[i].boxes.length;
    return total;
  };

  ZeroCloudPdfRedact.prototype._getSummary = function () {
    return {
      pageCount: this.pages.length,
      activeIndex: this.activeIndex,
      totalRedactions: this._countTotalBoxes()
    };
  };

  ZeroCloudPdfRedact.prototype._drawBurnedPage = function (targetCanvas, pg) {
    var tctx = targetCanvas.getContext("2d");
    var rot = pg.rotation % 360;
    var swap = rot === 90 || rot === 270;
    var w = swap ? pg.img.naturalHeight : pg.img.naturalWidth;
    var h = swap ? pg.img.naturalWidth : pg.img.naturalHeight;

    targetCanvas.width = w;
    targetCanvas.height = h;
    tctx.fillStyle = "#ffffff";
    tctx.fillRect(0, 0, w, h);

    tctx.save();
    tctx.translate(w / 2, h / 2);
    tctx.rotate((rot * Math.PI) / 180);
    tctx.drawImage(pg.img, -pg.img.naturalWidth / 2, -pg.img.naturalHeight / 2);
    tctx.restore();

    // Irreversibly overwrite pixels inside every redaction rectangle
    for (var i = 0; i < pg.boxes.length; i++) {
      var b = pg.boxes[i];
      if (b.style === "pixelate") {
        var cell = Math.max(10, Math.round(Math.min(b.width, b.height) / 3));
        for (var py = b.y; py < b.y + b.height; py += cell) {
          for (var px = b.x; px < b.x + b.width; px += cell) {
            var v = ((px * 13 + py * 7) % 85) + 28;
            tctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
            tctx.fillRect(
              px,
              py,
              Math.min(cell, b.x + b.width - px),
              Math.min(cell, b.y + b.height - py)
            );
          }
        }
      } else if (b.style === "white") {
        tctx.fillStyle = "#ffffff";
        tctx.fillRect(b.x, b.y, b.width, b.height);
      } else {
        tctx.fillStyle = "#000000";
        tctx.fillRect(b.x, b.y, b.width, b.height);
      }
    }
  };

  ZeroCloudPdfRedact.prototype._renderCanvas = function () {
    if (this.activeIndex < 0 || !this.pages[this.activeIndex]) {
      this.el.canvas.style.display = "none";
      this.el.empty.style.display = "flex";
      return;
    }
    this.el.canvas.style.display = "block";
    this.el.empty.style.display = "none";
    this._drawBurnedPage(this.el.canvas, this.pages[this.activeIndex]);

    if (this._dragging) {
      var ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = Math.max(2, this.el.canvas.width / 380);
      ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
      ctx.fillRect(this._sx, this._sy, this._cx - this._sx, this._cy - this._sy);
      ctx.strokeRect(this._sx, this._sy, this._cx - this._sx, this._cy - this._sy);
      ctx.restore();
    }
  };

  ZeroCloudPdfRedact.prototype._renderSidebar = function () {
    if (!this.el.pageList) return;
    var self = this;
    if (this.el.pageCount) {
      this.el.pageCount.textContent = String(this.pages.length);
    }

    this.el.pageList.innerHTML = "";
    this.pages.forEach(function (pg, idx) {
      var card = document.createElement("div");
      card.className = "zcpr-thumb" + (idx === self.activeIndex ? " is-active" : "");

      var img = document.createElement("img");
      img.src = pg.src;
      img.alt = pg.name;
      card.appendChild(img);

      var bar = document.createElement("div");
      bar.className = "zcpr-thumb-bar";

      var label = document.createElement("span");
      label.className = "zcpr-thumb-label";
      label.textContent = "P" + (idx + 1) + " · " + pg.boxes.length + " mask" + (pg.boxes.length === 1 ? "" : "s");
      bar.appendChild(label);

      var actions = document.createElement("span");
      actions.className = "zcpr-thumb-actions";

      if (self.options.allowReorder) {
        var upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.textContent = "↑";
        upBtn.title = "Move page up";
        upBtn.disabled = idx === 0;
        upBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          self.movePage(idx, idx - 1);
        });
        actions.appendChild(upBtn);

        var dnBtn = document.createElement("button");
        dnBtn.type = "button";
        dnBtn.textContent = "↓";
        dnBtn.title = "Move page down";
        dnBtn.disabled = idx === self.pages.length - 1;
        dnBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          self.movePage(idx, idx + 1);
        });
        actions.appendChild(dnBtn);
      }

      var rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "zcpr-thumb-rm";
      rmBtn.textContent = "×";
      rmBtn.title = "Remove page";
      rmBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        self.removePage(idx);
      });
      actions.appendChild(rmBtn);

      bar.appendChild(actions);
      card.appendChild(bar);

      card.addEventListener("click", function () {
        self.activeIndex = idx;
        self._renderAll();
      });

      self.el.pageList.appendChild(card);
    });
  };

  ZeroCloudPdfRedact.prototype._renderAll = function () {
    this._renderSidebar();
    this._renderCanvas();
    if (this.el.statsText) {
      this.el.statsText.textContent =
        this.pages.length + " page" + (this.pages.length === 1 ? "" : "s") +
        " · " + this._countTotalBoxes() + " redaction" + (this._countTotalBoxes() === 1 ? "" : "s");
    }
  };

  ZeroCloudPdfRedact.prototype.exportPng = function (filename, download) {
    if (this.activeIndex < 0 || !this.pages[this.activeIndex]) {
      this._emitError(new Error("No active page to export as PNG."));
      return null;
    }
    var off = document.createElement("canvas");
    this._drawBurnedPage(off, this.pages[this.activeIndex]);
    var dataUrl = off.toDataURL("image/png");
    var outName = filename || ("redacted-page-" + (this.activeIndex + 1) + ".png");
    if (download !== false) {
      var a = document.createElement("a");
      a.download = outName;
      a.href = dataUrl;
      a.click();
    }
    this._setStatus("Exported burned-in PNG: " + outName);
    return { dataUrl: dataUrl, width: off.width, height: off.height, filename: outName };
  };

  ZeroCloudPdfRedact.prototype.exportPdf = function (filename, download) {
    if (!this.pages.length) {
      this._emitError(new Error("Load at least one page before exporting PDF."));
      return null;
    }
    if (!PdfBuilder || typeof PdfBuilder.buildCleanPdfFromJpegs !== "function") {
      this._emitError(new Error("ZeroCloudPdfBuilder is missing. Include pdf-builder.js before zerocloud-pdf-redact.js."));
      return null;
    }

    var self = this;
    var off = document.createElement("canvas");
    var quality = Math.max(0.4, Math.min(1.0, Number(this.options.jpegQuality || 0.92)));
    var jpegPages = this.pages.map(function (pg) {
      self._drawBurnedPage(off, pg);
      var dataUrl = off.toDataURL("image/jpeg", quality);
      return {
        jpegBytes: PdfBuilder.base64ToBytes(dataUrl),
        widthPx: off.width,
        heightPx: off.height
      };
    });

    var pdfBytes = PdfBuilder.buildCleanPdfFromJpegs(jpegPages, { pageSize: this.options.pageSize });
    var blob = new Blob([pdfBytes], { type: "application/pdf" });
    var outName = filename || this.options.exportFilename || "redacted-clean-zero-metadata.pdf";

    if (download !== false) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.download = outName;
      a.href = url;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    var result = {
      bytes: pdfBytes,
      blob: blob,
      byteLength: pdfBytes.length,
      pageCount: this.pages.length,
      redactionCount: this._countTotalBoxes(),
      filename: outName
    };

    this._setStatus(
      "Exported true-redacted PDF (" + result.pageCount + " pages, " +
      (result.byteLength / 1024).toFixed(1) + " KB, 0 hidden text, 0 metadata)."
    );
    this._emit("onExport", result);
    return result;
  };

  ZeroCloudPdfRedact.prototype.destroy = function () {
    if (this._destroyed) return;
    this._destroyed = true;

    if (this.el.fileInput && this._bound.onFileChange) {
      this.el.fileInput.removeEventListener("change", this._bound.onFileChange);
    }
    if (this.el.btnSample && this._bound.onSample) {
      this.el.btnSample.removeEventListener("click", this._bound.onSample);
    }
    if (this.el.emptySample && this._bound.onEmptySample) {
      this.el.emptySample.removeEventListener("click", this._bound.onEmptySample);
    }
    if (this.el.styleSelect && this._bound.onStyleChange) {
      this.el.styleSelect.removeEventListener("change", this._bound.onStyleChange);
    }
    if (this.el.btnUndo && this._bound.onUndo) {
      this.el.btnUndo.removeEventListener("click", this._bound.onUndo);
    }
    if (this.el.btnClear && this._bound.onClear) {
      this.el.btnClear.removeEventListener("click", this._bound.onClear);
    }
    if (this.el.btnRotate && this._bound.onRotate) {
      this.el.btnRotate.removeEventListener("click", this._bound.onRotate);
    }
    if (this.el.btnPng && this._bound.onPng) {
      this.el.btnPng.removeEventListener("click", this._bound.onPng);
    }
    if (this.el.btnExport && this._bound.onExport) {
      this.el.btnExport.removeEventListener("click", this._bound.onExport);
    }
    if (this.el.stage) {
      this.el.stage.removeEventListener("dragover", this._bound.onDragOver);
      this.el.stage.removeEventListener("dragleave", this._bound.onDragLeave);
      this.el.stage.removeEventListener("drop", this._bound.onDrop);
    }
    if (this.el.canvas) {
      this.el.canvas.removeEventListener("pointerdown", this._bound.onPointerDown);
    }
    window.removeEventListener("pointermove", this._bound.onPointerMove);
    window.removeEventListener("pointerup", this._bound.onPointerUp);
    window.removeEventListener("keydown", this._bound.onKeyDown);

    this.pages = [];
    this.activeIndex = -1;
    this.container.innerHTML = "";
    this.el = null;
  };

  return ZeroCloudPdfRedact;
});
