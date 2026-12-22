/* ============================================================
   element.js — draws the rotated stress element and a rotated
   strain element as inline SVG.

   Local SVG coordinates: x to the right, y DOWN.
   "Up" on the element therefore means negative y.
   A counter-clockwise rotation of the element by theta is
   achieved with transform="rotate(-theta)".
   ============================================================ */
(function (root) {
  'use strict';

  var W = 460, H = 420;
  var L = 78;              // half side of the element, px

  function arrow(x1, y1, x2, y2, cls) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 1.5) return '';
    var ux = dx / len, uy = dy / len;
    var hs = Math.min(9, len * 0.4);
    var bx = x2 - ux * hs, by = y2 - uy * hs;
    var px = -uy * hs * 0.55, py = ux * hs * 0.55;
    return (
      '<line class="arrow-line ' + cls + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) +
      '" x2="' + bx.toFixed(1) + '" y2="' + by.toFixed(1) + '"/>' +
      '<polygon class="arrow-head ' + cls + '" points="' +
      x2.toFixed(1) + ',' + y2.toFixed(1) + ' ' +
      (bx + px).toFixed(1) + ',' + (by + py).toFixed(1) + ' ' +
      (bx - px).toFixed(1) + ',' + (by - py).toFixed(1) + '"/>'
    );
  }

  function fmt(v, d) {
    if (Math.abs(v) < 1e-9) v = 0;
    return v.toFixed(d === undefined ? 1 : d);
  }

  /**
   * Draw one face of the element.
   *
   * @param {number} fx,fy  face centre in local SVG coords
   * @param {number} nx,ny  unit outward normal (local SVG coords)
   * @param {number} sVal   normal stress on the face
   * @param {number} tVal   shear stress on the face
   * @param {number} tx,ty  unit direction of POSITIVE shear
   * @param {number} maxN   scaling reference for normal arrows
   * @param {number} maxS   scaling reference for shear arrows
   */
  function face(fx, fy, nx, ny, sVal, tVal, tx, ty, maxN, maxS, scaleRef) {
    var out = '';

    /* --- normal stress arrow --- */
    var zeroN = Math.abs(sVal) < 1e-6 * scaleRef;
    if (!zeroN) {
      var ln = 14 + 30 * Math.min(1, Math.abs(sVal) / maxN);
      var ax1, ay1, ax2, ay2;
      if (sVal >= 0) {                 // tension: outward
        ax1 = fx; ay1 = fy;
        ax2 = fx + nx * ln; ay2 = fy + ny * ln;
      } else {                         // compression: inward
        ax1 = fx + nx * ln; ay1 = fy + ny * ln;
        ax2 = fx; ay2 = fy;
      }
      out += arrow(ax1, ay1, ax2, ay2, sVal >= 0 ? 'arr-tension' : 'arr-compression');

      var lx = fx + nx * (ln + 16);
      var ly = fy + ny * (ln + 16) + 4;
      out += '<text class="stress-lbl ' +
             (sVal >= 0 ? 'lbl-tension' : 'lbl-compression') +
             '" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) +
             '" text-anchor="middle">' + fmt(sVal, 1) + '</text>';
    } else {
      out += '<text class="stress-lbl" x="' + (fx + nx * 22).toFixed(1) +
             '" y="' + (fy + ny * 22 + 4).toFixed(1) +
             '" text-anchor="middle">0</text>';
    }

    /* --- shear stress arrow --- */
    var zeroS = Math.abs(tVal) < 1e-6 * scaleRef;
    if (!zeroS) {
      var ls = 12 + 26 * Math.min(1, Math.abs(tVal) / maxS);
      var sx1, sy1, sx2, sy2;
      if (tVal >= 0) {
        sx1 = fx; sy1 = fy;
        sx2 = fx + tx * ls; sy2 = fy + ty * ls;
      } else {
        sx1 = fx + tx * ls; sy1 = fy + ty * ls;
        sx2 = fx; sy2 = fy;
      }
      out += arrow(sx1, sy1, sx2, sy2, 'arr-shear');

      out += '<text class="stress-lbl lbl-shear" x="' + (fx + tx * (ls + 14)).toFixed(1) +
             '" y="' + (fy + ty * (ls + 14) + 4).toFixed(1) +
             '" text-anchor="middle">' + fmt(tVal, 1) + '</text>';
    }

    return out;
  }

  /**
   * @param {HTMLElement} container
   * @param {Object} cfg
   *   sigma1, sigma2  : normal stresses on the two faces
   *   tau             : shear stress on the +x' face
   *   thetaDeg        : rotation of the element (CCW)
   *   label1, label2  : optional face labels (default sigma_theta, sigma_theta+90)
   */
  function render(container, cfg) {
    var ox = W / 2, oy = H / 2;
    var thRad = cfg.thetaDeg * Math.PI / 180;

    var sA = cfg.sigma1;      // on the +x' face
    var sB = cfg.sigma2;      // on the +y' face
    var tv = cfg.tau;

    var maxN = Math.max(Math.abs(sA), Math.abs(sB), 1e-9);
    var maxS = Math.max(Math.abs(tv), 1e-9);
    var scaleRef = Math.max(maxN, maxS, 1e-9);

    var out = [];

    /* ---- reference (unrotated) element ---- */
    out.push('<rect class="ele-ref" x="' + (-L) + '" y="' + (-L) +
             '" width="' + (2 * L) + '" height="' + (2 * L) + '"/>');

    /* ---- theta arc, drawn in the unrotated frame ---- */
    if (Math.abs(cfg.thetaDeg) > 0.5) {
      var ar = L * 0.62;
      var pts = [];
      var N = 40;
      for (var i = 0; i <= N; i++) {
        var a = -thRad * (i / N);          // SVG rotate sign
        pts.push((ar * Math.cos(a)).toFixed(2) + ',' + (ar * Math.sin(a)).toFixed(2));
      }
      out.push('<polyline class="theta-arc" points="' + pts.join(' ') + '"/>');

      var am = -thRad / 2;
      out.push('<text class="theta-lbl" x="' + (ar * 1.18 * Math.cos(am)).toFixed(1) +
               '" y="' + (ar * 1.18 * Math.sin(am) + 4).toFixed(1) +
               '" text-anchor="middle">&theta; = ' + fmt(cfg.thetaDeg, 1) + '&#176;</text>');
    }

    /* ---- rotated element ---- */
    out.push('<g transform="rotate(' + (-cfg.thetaDeg).toFixed(4) + ')">');

    out.push('<rect class="ele" x="' + (-L) + '" y="' + (-L) +
             '" width="' + (2 * L) + '" height="' + (2 * L) + '"/>');

    // local axes
    out.push('<line class="axis-rot" x1="0" y1="0" x2="' + (L * 1.28) + '" y2="0"/>');
    out.push('<line class="axis-rot" x1="0" y1="0" x2="0" y2="' + (-L * 1.28) + '"/>');
    out.push('<text class="axis-tag" x="' + (L * 1.32) + '" y="-6">x&#8242;</text>');
    out.push('<text class="axis-tag" x="6" y="' + (-L * 1.32) + '">y&#8242;</text>');

    // faces: (centre, outward normal, positive shear direction)
    // +x' face
    out.push(face( L, 0,  1,  0,  sA, tv,  0, -1, maxN, maxS, scaleRef));
    // +y' face (top of the SVG square, i.e. y = -L)
    out.push(face( 0, -L,  0, -1,  sB, tv,  1,  0, maxN, maxS, scaleRef));
    // -x' face
    out.push(face(-L, 0, -1,  0,  sA, tv,  0,  1, maxN, maxS, scaleRef));
    // -y' face
    out.push(face( 0,  L,  0,  1,  sB, tv, -1,  0, maxN, maxS, scaleRef));

    out.push('</g>');

    container.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="Rotated stress element">' +
      '<g transform="translate(' + ox + ',' + oy + ')">' +
      out.join('') +
      '</g></svg>';
  }

  root.Element = { render: render };
})(typeof self !== 'undefined' ? self : this);
