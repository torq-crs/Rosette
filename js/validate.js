/* ============================================================
   validate.js — runs the validation cases against the live
   analysis modules and returns a structured comparison.
   Shared by the browser UI and by validation/run_checks.js.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./stress2d.js'),
      require('./rosette.js'),
      require('./validation_cases.js')
    );
  } else {
    root.Validate = factory(root.Stress2D, root.Rosette, root.ValidationCases);
  }
})(typeof self !== 'undefined' ? self : this, function (Stress2D, Rosette, Cases) {
  'use strict';

  /** Compute the quantities that a case declares an expectation for. */
  function computeCase(c) {
    if (c.kind === 'stress') {
      var r = Stress2D.analyse(
        c.inputs.sigmaX, c.inputs.sigmaY, c.inputs.tauXY, c.inputs.theta
      );
      return {
        sigma1:     r.sigma1,
        sigma2:     r.sigma2,
        thetaP:     r.thetaP,
        tauMax:     r.tauMax,
        sigmaTheta: r.sigmaTheta,
        tauTheta:   r.tauTheta
      };
    }
    if (c.kind === 'rosette') {
      var q = Rosette.analyse(c.inputs);
      return {
        epsX:    q.epsX,
        epsY:    q.epsY,
        gammaXY: q.gammaXY,
        eps1:    q.eps1,
        eps2:    q.eps2,
        thetaP:  q.thetaP,
        sigma1:  q.sigma1,
        sigma2:  q.sigma2
      };
    }
    throw new Error('Unknown case kind: ' + c.kind);
  }

  /** Run every case and return an array of comparison records. */
  function run() {
    return Cases.map(function (c) {
      var got = computeCase(c);
      var checks = Object.keys(c.expected).map(function (key) {
        var exp = c.expected[key];
        var val = got[key];
        var err = Math.abs(val - exp);
        return {
          key: key,
          expected: exp,
          computed: val,
          error: err,
          pass: err <= c.tol
        };
      });
      return {
        id: c.id,
        title: c.title,
        kind: c.kind,
        checks: checks,
        pass: checks.every(function (k) { return k.pass; })
      };
    });
  }

  /**
   * Extra geometric consistency check for the stress cases:
   * the point (sigma_theta, tau_theta) must lie on the Mohr circle.
   */
  function checkOnCircle() {
    return Cases.filter(function (c) { return c.kind === 'stress'; })
      .map(function (c) {
        var r = Stress2D.analyse(
          c.inputs.sigmaX, c.inputs.sigmaY, c.inputs.tauXY, c.inputs.theta
        );
        var lhs = Math.pow(r.sigmaTheta - r.avg, 2) + Math.pow(r.tauTheta, 2);
        var rhs = Math.pow(r.R, 2);
        return {
          id: c.id,
          residual: Math.abs(lhs - rhs),
          pass: Math.abs(lhs - rhs) <= 1e-6 * Math.max(1, rhs)
        };
      });
  }

  return { computeCase: computeCase, run: run, checkOnCircle: checkOnCircle };
});
