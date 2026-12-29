/**
 * ZeroCloud PDF Builder v1.0.0
 * Zero-dependency pure JavaScript PDF 1.4 multi-page generator.
 * Embeds rasterized, burned-in JPEG pages with ZERO hidden text layer
 * and ZERO author/creator/producer metadata.
 *
 * Copyright (c) 2026 ZeroCloud Tools
 * License: CodeCanyon Regular / Extended License
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ZeroCloudPdfBuilder = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var PAGE_WIDTH_PRESETS = {
    a4: 595.28,
    letter: 612.0,
    fit: null
  };

  function asciiToBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) {
      out[i] = str.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function base64ToBytes(b64) {
    var clean = String(b64 || "").replace(/^data:[^;]+;base64,/, "");
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(clean, "base64"));
    }
    var bin = atob(clean);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function concatBytes(chunks) {
    var total = 0;
    for (var i = 0; i < chunks.length; i++) {
      total += chunks[i].length;
    }
    var res = new Uint8Array(total);
    var pos = 0;
    for (var j = 0; j < chunks.length; j++) {
      res.set(chunks[j], pos);
      pos += chunks[j].length;
    }
    return res;
  }

  /**
   * Build a strictly valid PDF 1.4 binary buffer from burned-in JPEG pages.
   * Contains NO text objects, NO font dictionaries, and NO /Info metadata dictionary.
   *
   * @param {Array<{jpegBytes: Uint8Array, widthPx: number, heightPx: number}>} pages
   * @param {{ pageSize?: "a4" | "letter" | "fit" }} [options]
   * @returns {Uint8Array}
   */
  function buildCleanPdfFromJpegs(pages, options) {
    if (!Array.isArray(pages) || pages.length === 0) {
      throw new Error("ZeroCloudPdfBuilder: at least one page is required.");
    }

    var opts = options || {};
    var pageSize = opts.pageSize || "a4";
    var targetWidthPt = Object.prototype.hasOwnProperty.call(PAGE_WIDTH_PRESETS, pageSize)
      ? PAGE_WIDTH_PRESETS[pageSize]
      : 595.28;

    var chunks = [];
    var offset = 0;

    function push(u8) {
      chunks.push(u8);
      offset += u8.length;
    }

    function pushStr(s) {
      push(asciiToBytes(s));
    }

    // Standard PDF 1.4 header + 4 high-bit binary marker bytes
    pushStr("%PDF-1.4\n");
    push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    var objOffsets = [0];
    var totalPages = pages.length;
    var pageIds = [];
    for (var p = 0; p < totalPages; p++) {
      pageIds.push(3 + p * 3);
    }

    // Obj 1: Catalog
    objOffsets[1] = offset;
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // Obj 2: Pages Tree
    objOffsets[2] = offset;
    pushStr(
      "2 0 obj\n<< /Type /Pages /Kids [" +
      pageIds.map(function (id) { return id + " 0 R"; }).join(" ") +
      "] /Count " + totalPages + " >>\nendobj\n"
    );

    for (var i = 0; i < totalPages; i++) {
      var pg = pages[i];
      if (!pg || !(pg.jpegBytes instanceof Uint8Array) || pg.jpegBytes.length < 4) {
        throw new Error("ZeroCloudPdfBuilder: invalid JPEG bytes on page " + (i + 1));
      }
      var widthPx = Math.max(1, Math.round(pg.widthPx));
      var heightPx = Math.max(1, Math.round(pg.heightPx));

      var pageObjId = 3 + i * 3;
      var imgObjId = 4 + i * 3;
      var cntObjId = 5 + i * 3;

      var ptW, ptH;
      if (targetWidthPt === null) {
        // 72pt = 96px standard web-to-point ratio
        ptW = +(widthPx * 0.75).toFixed(2);
        ptH = +(heightPx * 0.75).toFixed(2);
      } else {
        var scale = targetWidthPt / widthPx;
        ptW = +(widthPx * scale).toFixed(2);
        ptH = +(heightPx * scale).toFixed(2);
      }

      // Page Object
      objOffsets[pageObjId] = offset;
      pushStr(
        pageObjId + " 0 obj\n" +
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + ptW + " " + ptH + "] " +
        "/Resources << /XObject << /Im0 " + imgObjId + " 0 R >> >> " +
        "/Contents " + cntObjId + " 0 R >>\nendobj\n"
      );

      // Image XObject (DCTDecode JPEG stream)
      objOffsets[imgObjId] = offset;
      pushStr(
        imgObjId + " 0 obj\n" +
        "<< /Type /XObject /Subtype /Image /Width " + widthPx + " /Height " + heightPx + " " +
        "/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + pg.jpegBytes.length + " >>\nstream\n"
      );
      push(pg.jpegBytes);
      pushStr("\nendstream\nendobj\n");

      // Content stream drawing the single flattened raster image
      var content = "q\n" + ptW + " 0 0 " + ptH + " 0 0 cm\n/Im0 Do\nQ\n";
      var contentBytes = asciiToBytes(content);
      objOffsets[cntObjId] = offset;
      pushStr(cntObjId + " 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
      push(contentBytes);
      pushStr("endstream\nendobj\n");
    }

    var xrefPos = offset;
    var totalObjs = 2 + totalPages * 3;
    pushStr("xref\n0 " + (totalObjs + 1) + "\n");
    pushStr("0000000000 65535 f \n");
    for (var id = 1; id <= totalObjs; id++) {
      var offStr = String(objOffsets[id]);
      while (offStr.length < 10) offStr = "0" + offStr;
      pushStr(offStr + " 00000 n \n");
    }
    pushStr(
      "trailer\n<< /Size " + (totalObjs + 1) + " /Root 1 0 R >>\n" +
      "startxref\n" + xrefPos + "\n%%EOF\n"
    );

    return concatBytes(chunks);
  }

  /**
   * Pure JS extractor for embedded JPEG (DCTDecode) streams inside scanned PDFs.
   * Allows zero-dependency loading of scanned PDFs and previously exported PDFs.
   *
   * @param {Uint8Array} pdfBytes
   * @returns {Array<Uint8Array>}
   */
  function extractEmbeddedJpegsFromPdf(pdfBytes) {
    if (!(pdfBytes instanceof Uint8Array) || pdfBytes.length < 16) return [];
    var jpegs = [];
    var n = pdfBytes.length;
    var i = 0;
    while (i < n - 4) {
      // Look for JPEG SOI marker: FF D8 FF
      if (pdfBytes[i] === 0xff && pdfBytes[i + 1] === 0xd8 && pdfBytes[i + 2] === 0xff) {
        var start = i;
        var j = i + 3;
        var foundEnd = -1;
        while (j < n - 1) {
          if (pdfBytes[j] === 0xff && pdfBytes[j + 1] === 0xd9) {
            // Confirm next few bytes look like PDF stream end or whitespace
            var tail = "";
            for (var k = j + 2; k < Math.min(n, j + 16); k++) {
              tail += String.fromCharCode(pdfBytes[k]);
            }
            if (/^\s*endstream/.test(tail) || j - start > 512) {
              foundEnd = j + 2;
              break;
            }
          }
          j++;
        }
        if (foundEnd > start + 128) {
          jpegs.push(pdfBytes.slice(start, foundEnd));
          i = foundEnd;
          continue;
        }
      }
      i++;
    }
    return jpegs;
  }

  return {
    version: "1.0.0",
    buildCleanPdfFromJpegs: buildCleanPdfFromJpegs,
    extractEmbeddedJpegsFromPdf: extractEmbeddedJpegsFromPdf,
    base64ToBytes: base64ToBytes,
    asciiToBytes: asciiToBytes,
    concatBytes: concatBytes
  };
});
