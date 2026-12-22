/* ============================================================
   ui.js — wires the DOM to the analysis modules.
   ============================================================ */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  function num(id, fallback) {
    var el = $(id);
    if (!el) return fallback;
    var v = parseFloat(el.value);
    return isFinite(v) ? v : fallback;
  }

  function fmt(v, d) {
    if (!isFinite(v)) return '—';
    if (Math.abs(v) < 1e-9) v = 0;
    return v.toFixed(d === undefined ? 3 : d);
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function showWarn(id, msg) {
    var el = $(id);
    if (!el) return;
    if (msg) { el.textContent = msg; el.hidden = false; }
    else     { el.hidden = true; }
  }

  /* ============================================================
     Tabs
     ============================================================ */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.panel');

  Array.prototype.forEach.call(tabs, function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-panel');
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(panels, function (p) {
        p.classList.toggle('is-active', p.id === 'panel-' + target);
      });
    });
  });

  /* ============================================================
     Panel 1 — 2D stress
     ============================================================ */
  var stressIds = ['sx', 'sy', 'txy', 'theta'];

  function updateStress() {
    var sx    = num('sx', 0);
    var sy    = num('sy', 0);
    var txy   = num('txy', 0);
    var theta = num('theta', 0);

    var res = Stress2D.analyse(sx, sy, txy, theta);

    setText('st_s1',  fmt(res.sigma1, 3));
    setText('st_s2',  fmt(res.sigma2, 3));
    setText('st_tp',  fmt(res.thetaP, 3));
    setText('st_tp2', fmt(res.thetaP2, 3));
    setText('st_tmax', fmt(res.tauMax, 3));
    setText('st_ts',  fmt(res.thetaS, 3));
    setText('st_savg', fmt(res.sigmaAvg, 3));
    setText('st_stheta', fmt(res.sigmaTheta, 3));
    setText('st_ttheta', fmt(res.tauTheta, 3));
    setText('st_sthetaperp', fmt(res.sigmaThetaPerp, 3));

    if (res.degenerate) {
      showWarn('stress-warn',
        'Degenerate state: \u03C3\u2081 = \u03C3\u2082 and \u03C4\u2098\u2090\u2093 = 0. ' +
        'The principal directions are undefined; \u03B8\u209A is reported as 0\u00B0 by convention.');
    } else {
      showWarn('stress-warn', '');
    }

    Mohr.render($('mohr'), res);
    Element.render($('element'), {
      sigma1: res.sigmaTheta,
      sigma2: res.sigmaThetaPerp,
      tau:    res.tauTheta,
      thetaDeg: theta
    });
  }

  Array.prototype.forEach.call(stressIds, function (id) {
    var el = $(id);
    if (el) el.addEventListener('input', updateStress);
  });

  /* ============================================================
     Panel 2 — strain rosette
     ============================================================ */
  var rosetteIds = ['e0', 'e1', 'e2', 'E', 'nu'];

  function currentRosetteType() {
    var checked = document.querySelector('input[name="rtype"]:checked');
    return checked ? checked.value : 'rectangular';
  }

  function updateRosetteLabels() {
    var type = currentRosetteType();
    if (type === 'delta') {
      $('lbl-e1').innerHTML = '&epsilon;<sub>60</sub>';
      $('lbl-e2').innerHTML = '&epsilon;<sub>120</sub>';
    } else {
      $('lbl-e1').innerHTML = '&epsilon;<sub>45</sub>';
      $('lbl-e2').innerHTML = '&epsilon;<sub>90</sub>';
    }
  }

  function updateRosette() {
    var type = currentRosetteType();
    var inp = {
      type: type,
      e0: num('e0', 0),
      e1: num('e1', 0),
      e2: num('e2', 0),
      E:  num('E', 200),
      nu: num('nu', 0.3)
    };

    if (!(inp.E > 0)) {
      showWarn('rosette-warn', 'Young\u2019s modulus must be positive.');
      return;
    }
    if (inp.nu <= -1 || inp.nu >= 0.5) {
      showWarn('rosette-warn', 'Poisson\u2019s ratio must lie in \u22121 < \u03BD < 0.5.');
      return;
    }
    showWarn('rosette-warn', '');

    var r = Rosette.analyse(inp);

    setText('ro_ex',   fmt(r.epsX, 3));
    setText('ro_ey',   fmt(r.epsY, 3));
    setText('ro_gxy',  fmt(r.gammaXY, 3));
    setText('ro_e1',   fmt(r.eps1, 3));
    setText('ro_e2',   fmt(r.eps2, 3));
    setText('ro_tp',   fmt(r.thetaP, 3));
    setText('ro_gmax', fmt(r.gammaMax, 3));

    setText('ro_sx',   fmt(r.sigmaX, 3));
    setText('ro_sy',   fmt(r.sigmaY, 3));
    setText('ro_txy',  fmt(r.tauXY, 3));
    setText('ro_s1',   fmt(r.sigma1, 3));
    setText('ro_s2',   fmt(r.sigma2, 3));
    setText('ro_G',    fmt(r.G_GPa, 3));

    /* ---- Mohr's circle of strain -------------------------
       Reuse the stress Mohr renderer by mapping
         sigma -> eps,  tau -> gamma/2
       The renderer expects { inputs, avg, half, R, ... }.
       ---------------------------------------------------- */
    var avgE = (r.epsX + r.epsY) / 2;
    var halfE = (r.epsX - r.epsY) / 2;
    var RE = Math.hypot(halfE, r.gammaXY / 2);

    Mohr.render($('mohr-strain'), {
      inputs: { sx: r.epsX, sy: r.epsY, txy: r.gammaXY / 2, thetaDeg: r.thetaP },
      avg: avgE,
      half: halfE,
      R: RE,
      sigma1: r.eps1,
      sigma2: r.eps2,
      sigmaTheta: r.eps1,
      tauTheta: 0,
      phiA: Math.atan2(r.gammaXY / 2, halfE)
    });

    Element.render($('element-strain'), {
      sigma1: r.eps1,
      sigma2: r.eps2,
      tau: 0,
      thetaDeg: r.thetaP
    });
  }

  Array.prototype.forEach.call(rosetteIds, function (id) {
    var el = $(id);
    if (el) el.addEventListener('input', updateRosette);
  });

  Array.prototype.forEach.call(
    document.querySelectorAll('input[name="rtype"]'),
    function (el) {
      el.addEventListener('change', function () {
        updateRosetteLabels();
        updateRosette();
      });
    }
  );

  /* ============================================================
     Panel 3 — validation
     ============================================================ */
  function renderValidation() {
    var results = Validate.run();
    var circle  = Validate.checkOnCircle();

    var html = '<div class="vwrap"><table class="vtable">';
    html += '<thead><tr><th>Quantity</th><th class="num">Expected</th>' +
            '<th class="num">Computed</th><th class="num">|Error|</th>' +
            '<th>Status</th></tr></thead><tbody>';

    results.forEach(function (r) {
      html += '<tr class="case-head"><td colspan="5">' + r.id + ' &mdash; ' +
              r.title + ' &nbsp;<span class="' + (r.pass ? 'pass' : 'fail') + '">' +
              (r.pass ? '&#10003; PASS' : '&#10007; FAIL') + '</span></td></tr>';

      r.checks.forEach(function (c) {
        html += '<tr><td>' + c.key + '</td>' +
                '<td class="num">' + c.expected.toFixed(4) + '</td>' +
                '<td class="num">' + c.computed.toFixed(4) + '</td>' +
                '<td class="num">' + c.error.toExponential(2) + '</td>' +
                '<td class="' + (c.pass ? 'pass' : 'fail') + '">' +
                (c.pass ? '&#10003;' : '&#10007;') + '</td></tr>';
      });
    });

    html += '</tbody></table></div>';

    html += '<h3 style="margin-top:22px">Mohr-circle consistency ' +
            '(point P must lie on the circle)</h3>';
    html += '<div class="vwrap"><table class="vtable"><thead><tr>' +
            '<th>Case</th><th class="num">|(s&minus;avg)&sup2; + &tau;&sup2; &minus; R&sup2;|</th>' +
            '<th>Status</th></tr></thead><tbody>';
    circle.forEach(function (c) {
      html += '<tr><td>' + c.id + '</td>' +
              '<td class="num">' + c.residual.toExponential(2) + '</td>' +
              '<td class="' + (c.pass ? 'pass' : 'fail') + '">' +
              (c.pass ? '&#10003;' : '&#10007;') + '</td></tr>';
    });
    html += '</tbody></table></div>';

    $('validation-out').innerHTML = html;
  }

  /* ============================================================
     Initial render
     ============================================================ */
  updateRosetteLabels();
  updateStress();
  updateRosette();
  renderValidation();

})();
