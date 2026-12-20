/**
 * Lightweight self-contained QR Code SVG generator (ISO/IEC 18004, Byte mode, ECC Level M)
 * Supports Versions 1-10 (up to 213 UTF-8 bytes) — zero external dependencies.
 */
(function (global) {
  "use strict";

  // Version 1..10 capacities in bytes at ECC Level M, plus RS block definitions:
  // [totalCodewords, ecCodewordsPerBlock, group1Blocks, group1DataCW, group2Blocks, group2DataCW]
  var VERSION_SPECS = [
    null,
    [26, 10, 1, 16, 0, 0],   // V1: 21x21, max 14 bytes
    [44, 16, 1, 28, 0, 0],   // V2: 25x25, max 26 bytes
    [70, 26, 1, 44, 0, 0],   // V3: 29x29, max 42 bytes
    [100, 18, 2, 32, 0, 0],  // V4: 33x33, max 64 bytes
    [134, 24, 2, 43, 0, 0],  // V5: 37x37, max 84 bytes
    [172, 16, 4, 27, 0, 0],  // V6: 41x41, max 106 bytes
    [196, 18, 4, 31, 0, 0],  // V7: 45x45, max 122 bytes
    [242, 22, 2, 38, 2, 39], // V8: 49x49, max 152 bytes
    [292, 22, 3, 36, 2, 37], // V9: 53x53, max 180 bytes
    [346, 26, 4, 43, 1, 44]  // V10: 57x57, max 213 bytes
  ];

  var ALIGNMENT_POSITIONS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  // GF(256) with primitive polynomial 0x11d (285)
  var GF_EXP = new Uint8Array(512);
  var GF_LOG = new Uint8Array(256);
  (function initGF() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) {
      GF_EXP[j] = GF_EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecLen) {
    var poly = [1];
    for (var i = 0; i < ecLen; i++) {
      var next = new Array(poly.length + 1).fill(0);
      var factor = GF_EXP[i];
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  function encodeUtf8(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 128) out.push(c);
      else if (c < 2048) out.push((c >> 6) | 192, (c & 63) | 128);
      else out.push((c >> 12) | 224, ((c >> 6) & 63) | 128, (c & 63) | 128);
    }
    return out;
  }

  function selectVersion(byteLen) {
    for (var v = 1; v < VERSION_SPECS.length; v++) {
      var s = VERSION_SPECS[v];
      var totalDataCW = s[2] * s[3] + s[4] * s[5];
      // Header bits: 4 (mode 0100) + (v <= 9 ? 8 : 16) char count
      var headerBits = 4 + (v <= 9 ? 8 : 16);
      var maxBytes = Math.floor((totalDataCW * 8 - headerBits) / 8);
      if (byteLen <= maxBytes) return v;
    }
    throw new Error("QR payload too long for version 10 (" + byteLen + " bytes)");
  }

  function buildCodewords(bytes, version) {
    var spec = VERSION_SPECS[version];
    var ecPerBlock = spec[1];
    var g1Blocks = spec[2];
    var g1DataCW = spec[3];
    var g2Blocks = spec[4];
    var g2DataCW = spec[5];
    var totalDataCW = g1Blocks * g1DataCW + g2Blocks * g2DataCW;

    var bits = [];
    function pushBits(val, len) {
      for (var i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode indicator: Byte (0100)
    pushBits(4, 4);
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) {
      pushBits(bytes[i], 8);
    }

    var capacityBits = totalDataCW * 8;
    var terminatorLen = Math.min(4, capacityBits - bits.length);
    pushBits(0, terminatorLen);
    while (bits.length % 8 !== 0) bits.push(0);

    var padBytes = [0xec, 0x11];
    var padIdx = 0;
    while (bits.length < capacityBits) {
      pushBits(padBytes[padIdx % 2], 8);
      padIdx++;
    }

    var dataCW = new Uint8Array(totalDataCW);
    for (var b = 0; b < totalDataCW; b++) {
      var val = 0;
      for (var k = 0; k < 8; k++) {
        val = (val << 1) | bits[b * 8 + k];
      }
      dataCW[b] = val;
    }

    var dataBlocks = [];
    var ecBlocks = [];
    var offset = 0;
    for (var b1 = 0; b1 < g1Blocks; b1++) {
      var blk1 = dataCW.slice(offset, offset + g1DataCW);
      offset += g1DataCW;
      dataBlocks.push(blk1);
      ecBlocks.push(rsComputeEC(blk1, ecPerBlock));
    }
    for (var b2 = 0; b2 < g2Blocks; b2++) {
      var blk2 = dataCW.slice(offset, offset + g2DataCW);
      offset += g2DataCW;
      dataBlocks.push(blk2);
      ecBlocks.push(rsComputeEC(blk2, ecPerBlock));
    }

    var interleaved = [];
    var maxDataLen = Math.max(g1DataCW, g2DataCW);
    for (var c = 0; c < maxDataLen; c++) {
      for (var blkIdx = 0; blkIdx < dataBlocks.length; blkIdx++) {
        if (c < dataBlocks[blkIdx].length) interleaved.push(dataBlocks[blkIdx][c]);
      }
    }
    for (var e = 0; e < ecPerBlock; e++) {
      for (var eIdx = 0; eIdx < ecBlocks.length; eIdx++) {
        interleaved.push(ecBlocks[eIdx][e]);
      }
    }
    return interleaved;
  }

  function createMatrix(version) {
    var size = version * 4 + 17;
    var modules = Array.from({ length: size }, function () {
      return new Int8Array(size); // 0 = unset, 1 = light, 2 = dark
    });
    var isFunction = Array.from({ length: size }, function () {
      return new Uint8Array(size);
    });

    function setFunc(r, c, dark) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      modules[r][c] = dark ? 2 : 1;
      isFunction[r][c] = 1;
    }

    function drawFinder(top, left) {
      for (var dr = -1; dr <= 7; dr++) {
        for (var dc = -1; dc <= 7; dc++) {
          var r = top + dr;
          var c = left + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          var inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          var onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          var inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inInner));
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    var pos = ALIGNMENT_POSITIONS[version];
    for (var i = 0; i < pos.length; i++) {
      for (var j = 0; j < pos.length; j++) {
        var ar = pos[i];
        var ac = pos[j];
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) {
          continue;
        }
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            var dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(ar + dr, ac + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (var t = 8; t < size - 8; t++) {
      if (!isFunction[6][t]) setFunc(6, t, t % 2 === 0);
      if (!isFunction[t][6]) setFunc(t, 6, t % 2 === 0);
    }

    // Dark module + reserve format info areas
    setFunc(size - 8, 8, true);
    for (var k = 0; k < 9; k++) {
      if (k !== 6) {
        isFunction[8][k] = 1;
        isFunction[k][8] = 1;
      }
    }
    for (var m = 0; m < 8; m++) {
      isFunction[8][size - 1 - m] = 1;
      isFunction[size - 1 - m][8] = 1;
    }

    // Reserve version info areas for version >= 7
    if (version >= 7) {
      for (var vr = 0; vr < 6; vr++) {
        for (var vc = 0; vc < 3; vc++) {
          isFunction[vr][size - 11 + vc] = 1;
          isFunction[size - 11 + vc][vr] = 1;
        }
      }
    }

    return { size: size, modules: modules, isFunction: isFunction };
  }

  function drawVersionInfo(grid, version) {
    if (version < 7) return;
    var rem = version;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    var bits = (version << 12) | rem;
    var size = grid.size;
    for (var j = 0; j < 18; j++) {
      var dark = ((bits >>> j) & 1) === 1;
      var a = size - 11 + (j % 3);
      var b = Math.floor(j / 3);
      grid.modules[b][a] = dark ? 2 : 1;
      grid.modules[a][b] = dark ? 2 : 1;
    }
  }

  function drawFormatInfo(grid, mask) {
    // ECC Level M = 00
    var data = (0 << 3) | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((data << 10) | rem) ^ 0x5412;
    var size = grid.size;

    for (var j = 0; j < 6; j++) {
      var d1 = ((bits >>> j) & 1) === 1;
      grid.modules[8][j] = d1 ? 2 : 1;
      grid.modules[size - 1 - j][8] = d1 ? 2 : 1;
    }
    var d6 = ((bits >>> 6) & 1) === 1 ? 2 : 1;
    grid.modules[8][7] = d6;
    grid.modules[size - 7][8] = d6;
    grid.modules[8][8] = ((bits >>> 7) & 1) === 1 ? 2 : 1;
    grid.modules[7][8] = ((bits >>> 8) & 1) === 1 ? 2 : 1;
    for (var k = 9; k < 15; k++) {
      grid.modules[14 - k][8] = ((bits >>> k) & 1) === 1 ? 2 : 1;
    }
    for (var m = 7; m < 15; m++) {
      grid.modules[8][size - 15 + m] = ((bits >>> m) & 1) === 1 ? 2 : 1;
    }
  }

  function placeData(grid, codewords) {
    var size = grid.size;
    var bitIdx = 0;
    var totalBits = codewords.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          if (!grid.isFunction[y][x]) {
            var dark = false;
            if (bitIdx < totalBits) {
              dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
              bitIdx++;
            }
            grid.modules[y][x] = dark ? 2 : 1;
          }
        }
      }
    }
  }

  function maskCondition(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMask(grid, mask) {
    var size = grid.size;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (!grid.isFunction[r][c] && maskCondition(mask, r, c)) {
          grid.modules[r][c] = grid.modules[r][c] === 2 ? 1 : 2;
        }
      }
    }
  }

  function penaltyScore(grid) {
    var size = grid.size;
    var score = 0;
    var darkCount = 0;

    function isDark(r, c) {
      return grid.modules[r][c] === 2;
    }

    // Rule 1 & Rule 4
    for (var r = 0; r < size; r++) {
      var runRow = 0;
      var lastRow = false;
      var runCol = 0;
      var lastCol = false;
      for (var c = 0; c < size; c++) {
        var dr = isDark(r, c);
        if (dr) darkCount++;
        if (c === 0 || dr !== lastRow) {
          if (runRow >= 5) score += 3 + (runRow - 5);
          runRow = 1;
          lastRow = dr;
        } else {
          runRow++;
        }

        var dc = isDark(c, r);
        if (c === 0 || dc !== lastCol) {
          if (runCol >= 5) score += 3 + (runCol - 5);
          runCol = 1;
          lastCol = dc;
        } else {
          runCol++;
        }
      }
      if (runRow >= 5) score += 3 + (runRow - 5);
      if (runCol >= 5) score += 3 + (runCol - 5);
    }

    // Rule 2: 2x2 blocks
    for (var y = 0; y < size - 1; y++) {
      for (var x = 0; x < size - 1; x++) {
        var d = isDark(y, x);
        if (d === isDark(y, x + 1) && d === isDark(y + 1, x) && d === isDark(y + 1, x + 1)) {
          score += 3;
        }
      }
    }

    // Rule 3: finder-like 1:1:3:1:1 patterns
    var pat1 = [true, false, true, true, true, false, true, false, false, false, false];
    var pat2 = [false, false, false, false, true, false, true, true, true, false, true];
    for (var row = 0; row < size; row++) {
      for (var col = 0; col <= size - 11; col++) {
        var m1 = true, m2 = true, m3 = true, m4 = true;
        for (var p = 0; p < 11; p++) {
          if (isDark(row, col + p) !== pat1[p]) m1 = false;
          if (isDark(row, col + p) !== pat2[p]) m2 = false;
          if (isDark(col + p, row) !== pat1[p]) m3 = false;
          if (isDark(col + p, row) !== pat2[p]) m4 = false;
        }
        if (m1 || m2) score += 40;
        if (m3 || m4) score += 40;
      }
    }

    var total = size * size;
    var pct = Math.abs((darkCount * 100) / total - 50);
    score += Math.floor(pct / 5) * 10;
    return score;
  }

  function generateMatrix(text) {
    var bytes = encodeUtf8(text);
    var version = selectVersion(bytes.length);
    var codewords = buildCodewords(bytes, version);
    var bestMask = 0;
    var bestScore = Infinity;

    for (var mask = 0; mask < 8; mask++) {
      var grid = createMatrix(version);
      placeData(grid, codewords);
      applyMask(grid, mask);
      drawFormatInfo(grid, mask);
      drawVersionInfo(grid, version);
      var s = penaltyScore(grid);
      if (s < bestScore) {
        bestScore = s;
        bestMask = mask;
      }
    }

    var finalGrid = createMatrix(version);
    placeData(finalGrid, codewords);
    applyMask(finalGrid, bestMask);
    drawFormatInfo(finalGrid, bestMask);
    drawVersionInfo(finalGrid, version);
    return finalGrid;
  }

  function renderQRCodeSVG(text, label) {
    var grid = generateMatrix(text);
    var size = grid.size;
    var quiet = 4;
    var viewSize = size + quiet * 2;
    var paths = [];

    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (grid.modules[r][c] === 2) {
          paths.push("M" + (c + quiet) + "," + (r + quiet) + "h1v1h-1z");
        }
      }
    }

    var ariaLabel = (label || "UPI Payment QR Code").replace(/"/g, "&quot;");
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      viewSize +
      " " +
      viewSize +
      '" width="220" height="220" role="img" aria-label="' +
      ariaLabel +
      '" shape-rendering="crispEdges">' +
      '<rect width="100%" height="100%" fill="#ffffff"/>' +
      '<path d="' +
      paths.join("") +
      '" fill="#0B3B36"/>' +
      "</svg>"
    );
  }

  global.AdcnodeQR = {
    generateMatrix: generateMatrix,
    renderSVG: renderQRCodeSVG
  };
})(window);
