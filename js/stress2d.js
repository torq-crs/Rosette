/* ============================================================
   stress2d.js — 2D stress transformation and principal values
   UMD module: works as a browser global (Stress2D) and in Node.

   Sign convention
     sigma positive in tension
     tau_xy positive when, on the +x face, it acts in the +y direction
     theta measured counter-clockwise from the +x axis
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Stress2D = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RAD = Math.PI / 180;
  var DEG = 180 / Math.PI;

  /** Normalise an angle to the half-open interval (-90, 90] degrees. */
  function norm90(a) {
    var x = a % 180;
    if (x > 90)  x -= 180;
    if (x <= -90) x += 180;
    return x;
  }

  /**
   * Stress components on a plane whose normal is rotated counter-clockwise
   * by thetaDeg from the +x axis.
   *
   *   sigma_theta = avg + half*cos(2t) + tau*sin(2t)
   *   tau_theta   = -half*sin(2t) + tau*cos(2t)
   */
  function transform(sx, sy, txy, thetaDeg) {
    var th = thetaDeg * RAD;
    var c2 = Math.cos(2 * th);
    var s2 = Math.sin(2 * th);
    var avg  = (sx + sy) / 2;
    var half = (sx - sy) / 2;

    return {
      sigma:     avg + half * c2 + txy * s2,
      tau:      -half * s2 + txy * c2,
      sigmaPerp: avg - half * c2 - txy * s2
    };
  }

  /**
   * Full 2D stress analysis.
   * @returns {Object} every derived quantity the UI needs.
   */
  function analyse(sx, sy, txy, thetaDeg) {
    var avg  = (sx + sy) / 2;
    var half = (sx - sy) / 2;
    var R    = Math.hypot(half, txy);

    // Relative threshold so that a genuinely equal-biaxial state is flagged.
    var degenerate = R <= 1e-9 * Math.max(1, Math.abs(avg), Math.abs(sx), Math.abs(sy));

    var t = transform(sx, sy, txy, thetaDeg);

    // Direction of sigma_1.  atan2 keeps the quadrant; the factor 1/2
    // because the Mohr circle rotates through 2*theta.
    var thetaP  = degenerate ? 0 : norm90(DEG * 0.5 * Math.atan2(2 * txy, sx - sy));
    var thetaP2 = degenerate ? 0 : norm90(thetaP + 90);

    // Positive maximum in-plane shear acts on the plane theta_p - 45 deg.
    var thetaS  = degenerate ? 45 : norm90(thetaP - 45);

    return {
      inputs:  { sx: sx, sy: sy, txy: txy, thetaDeg: thetaDeg },
      avg:     avg,
      half:    half,
      R:       R,
      degenerate: degenerate,

      sigma1:  avg + R,
      sigma2:  avg - R,
      tauMax:  R,
      thetaP:  thetaP,
      thetaP2: thetaP2,
      thetaS:  thetaS,
      sigmaAvg: avg,

      sigmaTheta:     t.sigma,
      tauTheta:       t.tau,
      sigmaThetaPerp: t.sigmaPerp,

      // Angle of the x-face point on the Mohr circle, in the (sigma, tau)
      // plane, measured from the +sigma axis with tau taken as the
      // mathematical (upward) ordinate.  Used by the drawing code only.
      phiA: Math.atan2(txy, half)
    };
  }

  return {
    RAD: RAD,
    DEG: DEG,
    norm90: norm90,
    transform: transform,
    analyse: analyse
  };
});
