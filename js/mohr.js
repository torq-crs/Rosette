/* ============================================================
   mohr.js — draws the Mohr's circle for a 2D stress state
   as an inline SVG.

   Convention: sigma to the right, tau plotted DOWNWARD positive.
   This makes a counter-clockwise rotation theta of the element
   correspond to a counter-clockwise rotation 2*theta of the
   point on the circle.
   ============================================================ */
(function (root) {
  'use strict';

  var W = 540, H = 440;
  var PAD = { l: 62, r: 26, t: 30, b: 52 };

  function niceStep(range, target) {
    if (!(range > 0)) return 1;
    var raw = range / target;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step;
    if (norm <= 1) step = 1;
    else if (norm <= 2) step = 2;
    else if (norm <= 5) step = 5;
    else step = 10;
    return step * mag;
  }

  function fmt(v, d) {
    if (Math.abs(v) < 1e-9) v = 0;
    return v.toFixed(d === undefined ? 1 : d);
  }

  /**
   * @param {HTMLElement} container
   * @param {Object} res  output of Stress2D.analyse()
   */
  function render(container, res) {
    var sx  = res.inputs.sx;
    var sy  = res.inputs.sy;
    var txy = res.inputs.txy;
    var avg = res.avg;
    var R   = res.R;

    var plotW = W - PAD.l - PAD.r;
    var plotH = H - PAD.t - PAD.b;

    /* ---- extents ---------------------------------------- */
    var sigMin = Math.min(avg - R, sx, sy);
    var sigMax = Math.max(avg + R, sx, sy);
    var xspan  = sigMax - sigMin;
    if (xspan < 1e-9) xspan = Math.max(1, Math.abs(avg) * 0.2);

    var tauExt = Math.max(R, Math.abs(txy), 1e-9);

    var xlo = sigMin - 0.16 * xspan;
    var xhi = sigMax + 0.16 * xspan;
    var ylo = -tauExt * 1.18;
    var yhi =  tauExt * 1.18;

    /* ---- uniform scale so the circle stays circular ------ */
    var s = Math.min(plotW / (xhi - xlo), plotH / (yhi - ylo));

    var midX = (xlo + xhi) / 2;
    var originX = PAD.l + plotW / 2;
    var originY = PAD.t + plotH / 2;

    function X(v) { return originX + (v - midX) * s; }
    function Y(v) { return originY + v * s; }   // tau positive downward

    /* ---- grid and axes ----------------------------------- */
    var out = [];
    out.push('<rect x="' + PAD.l + '" y="' + PAD.t + '" width="' + plotW +
             '" height="' + plotH + '" fill="#ffffff" stroke="#e5ebf3"/>');

    var xStep = niceStep(xhi - xlo, 6);
    var yStep = niceStep(yhi - ylo, 6);

    // vertical grid (sigma)
    for (var i = Math.ceil(xlo / xStep); i * xStep <= xhi; i++) {
      var sv = i * xStep;
      var px = X(sv);
      out.push('<line class="grid-line" x1="' + px + '" y1="' + PAD.t +
               '" x2="' + px + '" y2="' + (PAD.t + plotH) + '"/>');
      out.push('<text class="tick-lbl" x="' + px + '" y="' + (PAD.t + plotH + 16) +
               '" text-anchor="middle">' + fmt(sv, xStep < 1 ? 2 : 0) + '</text>');
    }

    // horizontal grid (tau)
    for (var j = Math.ceil(ylo / yStep); j * yStep <= yhi; j++) {
      var tv = j * yStep;
      var py = Y(tv);
      out.push('<line class="grid-line" x1="' + PAD.l + '" y1="' + py +
               '" x2="' + (PAD.l + plotW) + '" y2="' + py + '"/>');
      out.push('<text class="tick-lbl" x="' + (PAD.l - 8) + '" y="' + (py + 4) +
               '" text-anchor="end">' + fmt(tv, yStep < 1 ? 2 : 0) + '</text>');
    }

    // sigma axis (tau = 0)
    var y0 = Y(0);
    out.push('<line class="axis-line" x1="' + PAD.l + '" y1="' + y0 +
             '" x2="' + (PAD.l + plotW) + '" y2="' + y0 + '"/>');

    // tau axis (sigma = 0) if visible
    if (xlo < 0 && xhi > 0) {
      var x0 = X(0);
      out.push('<line class="axis-line" x1="' + x0 + '" y1="' + PAD.t +
               '" x2="' + x0 + '" y2="' + (PAD.t + plotH) + '"/>');
    }

    out.push('<text class="axis-label" x="' + (PAD.l + plotW - 4) + '" y="' +
             (y0 - 8) + '" text-anchor="end">&#963; (MPa)</text>');
    out.push('<text class="axis-label" x="' + (PAD.l + 6) + '" y="' + (PAD.t + 12) +
             '">&#964; (MPa, down +)</text>');

    /* ---- circle ------------------------------------------ */
    var cx = X(avg);
    var cy = Y(0);
    var rad = R * s;

    if (R > 1e-12) {
      out.push('<circle class="circle" cx="' + cx + '" cy="' + cy +
               '" r="' + rad + '"/>');
    } else {
      out.push('<circle class="pt-c" cx="' + cx + '" cy="' + cy + '" r="3.5"/>');
    }

    /* ---- x-face (A) and y-face (B) points ---------------- */
    var ax = X(sx), ay = Y(txy);
    var bx = X(sy), by = Y(-txy);

    out.push('<line class="diameter" x1="' + ax + '" y1="' + ay +
             '" x2="' + bx + '" y2="' + by + '"/>');

    out.push('<circle class="pt-a" cx="' + ax + '" cy="' + ay + '" r="5"/>');
    out.push('<text class="pt-lbl" x="' + (ax + 9) + '" y="' + (ay - 8) + '">A (x-face)</text>');

    out.push('<circle class="pt-b" cx="' + bx + '" cy="' + by + '" r="5"/>');
    out.push('<text class="pt-lbl" x="' + (bx + 9) + '" y="' + (by - 8) + '">B (y-face)</text>');

    /* ---- centre ------------------------------------------ */
    out.push('<circle class="pt-c" cx="' + cx + '" cy="' + cy + '" r="3.5"/>');

    /* ---- principal stresses on the sigma axis ------------ */
    var s1x = X(res.sigma1);
    var s2x = X(res.sigma2);
    if (R > 1e-12) {
      out.push('<circle class="pt-s" cx="' + s1x + '" cy="' + cy + '" r="4"/>');
      out.push('<circle class="pt-s" cx="' + s2x + '" cy="' + cy + '" r="4"/>');
      out.push('<text class="pt-lbl" x="' + s1x + '" y="' + (cy + 22) +
               '" text-anchor="middle">&#963;<tspan baseline-shift="sub" font-size="9">1</tspan> ' +
               fmt(res.sigma1, 1) + '</text>');
      out.push('<text class="pt-lbl" x="' + s2x + '" y="' + (cy - 12) +
               '" text-anchor="middle">&#963;<tspan baseline-shift="sub" font-size="9">2</tspan> ' +
               fmt(res.sigma2, 1) + '</text>');
    }

    /* ---- selected plane point P -------------------------- */
    var pax = X(res.sigmaTheta);
    var pay = Y(res.tauTheta);

    // radius to P (the 2-theta rotation)
    if (R > 1e-12) {
      out.push('<line class="radius" x1="' + cx + '" y1="' + cy +
               '" x2="' + pax + '" y2="' + pay + '"/>');

      // sweep the arc exactly through 2*theta
      var phiA = res.phiA;
      var phiP = phiA - 2 * res.inputs.thetaDeg * Math.PI / 180;
      var pts = [];
      var N = 72;
      for (var k = 0; k <= N; k++) {
        var phi = phiA + (phiP - phiA) * (k / N);
        var qx = X(avg + R * Math.cos(phi));
        var qy = Y(R * Math.sin(phi));
        pts.push(qx.toFixed(2) + ',' + qy.toFixed(2));
      }
      out.push('<polyline class="arc" points="' + pts.join(' ') + '"/>');

      // label the 2-theta arc at its midpoint
      var phiM = (phiA + phiP) / 2;
      var mx = X(avg + R * Math.cos(phiM));
      var my = Y(R * Math.sin(phiM));
      out.push('<text class="arc-lbl" x="' + mx + '" y="' + (my - 8) +
               '" text-anchor="middle">2&theta; = ' +
               fmt(2 * res.inputs.thetaDeg, 1) + '&#176;</text>');
    }

    out.push('<circle class="pt-p" cx="' + pax + '" cy="' + pay + '" r="5.5"/>');
    out.push('<text class="pt-lbl-p" x="' + (pax + 10) + '" y="' + (pay + 16) +
             '">P (&theta; = ' + fmt(res.inputs.thetaDeg, 1) + '&#176;)</text>');

    /* ---- assemble ---------------------------------------- */
    container.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" ' +
      'aria-label="Mohr\'s circle for the current stress state">' +
      out.join('') +
      '</svg>';
  }

  root.Mohr = { render: render };
})(typeof self !== 'undefined' ? self : this);
