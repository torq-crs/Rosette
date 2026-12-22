/* ============================================================
   rosette.js — strain rosette reduction and plane-stress
   constitutive relations for an isotropic linear-elastic material.

   Units used throughout the app
     strains           microstrain (1e-6)
     E, G              GPa
     stresses          MPa
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Rosette = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RAD = Math.PI / 180;
  var DEG = 180 / Math.PI;
  var SQRT3 = Math.sqrt(3);

  function norm90(a) {
    var x = a % 180;
    if (x > 90)   x -= 180;
    if (x <= -90) x += 180;
    return x;
  }

  /* ---------- rosette reductions ---------------------------- */

  /**
   * Rectangular rosette (0, 45, 90 deg).
   *   eps_x = eps_0
   *   eps_y = eps_90
   *   gamma_xy = 2*eps_45 - eps_0 - eps_90
   */
  function fromRectangular(e0, e45, e90) {
    return {
      epsX:   e0,
      epsY:   e90,
      gammaXY: 2 * e45 - e0 - e90
    };
  }

  /**
   * Delta rosette (0, 60, 120 deg).
   *   eps_x = eps_0
   *   eps_y = [2(eps_60 + eps_120) - eps_0] / 3
   *   gamma_xy = 2(eps_60 - eps_120) / sqrt(3)
   */
  function fromDelta(e0, e60, e120) {
    return {
      epsX:   e0,
      epsY:   (2 * (e60 + e120) - e0) / 3,
      gammaXY: 2 * (e60 - e120) / SQRT3
    };
  }

  /* ---------- principal strains ----------------------------- */

  /**
   * Principal strains and their direction.
   *   eps_1,2 = avg +/- sqrt( half^2 + (gamma/2)^2 )
   *   tan(2*theta_p) = gamma_xy / (eps_x - eps_y)
   */
  function principalStrains(epsX, epsY, gammaXY) {
    var avg  = (epsX + epsY) / 2;
    var half = (epsX - epsY) / 2;
    var R    = Math.hypot(half, gammaXY / 2);

    var degenerate = R <= 1e-9 * Math.max(1, Math.abs(avg), Math.abs(epsX), Math.abs(epsY));
    var thetaP = degenerate ? 0 : norm90(DEG * 0.5 * Math.atan2(gammaXY, epsX - epsY));

    return {
      eps1: avg + R,
      eps2: avg - R,
      R: R,
      gammaMax: 2 * R,          // maximum in-plane engineering shear strain
      thetaP: thetaP,
      degenerate: degenerate
    };
  }

  /* ---------- plane-stress elasticity ----------------------- */

  /**
   * Isotropic linear-elastic plane stress.
   *   sigma_x = E/(1-nu^2) * (eps_x + nu*eps_y)
   *   sigma_y = E/(1-nu^2) * (eps_y + nu*eps_x)
   *   tau_xy  = G * gamma_xy ,  G = E / (2(1+nu))
   */
  function stressesPlaneStress(epsX, epsY, gammaXY, E_GPa, nu) {
    var E = E_GPa * 1e9;                 // Pa
    var c = E / (1 - nu * nu);
    var G = E / (2 * (1 + nu));
    var S = 1e-12;                       // microstrain * Pa  ->  MPa

    return {
      sigmaX: c * (epsX + nu * epsY) * S,
      sigmaY: c * (epsY + nu * epsX) * S,
      tauXY:  G * gammaXY * S,
      G_GPa:  G / 1e9,
      c:      c
    };
  }

  /* ---------- top-level analysis ---------------------------- */

  /**
   * @param {Object} inp
   *   type : 'rectangular' | 'delta'
   *   e0, e1, e2 : the three measured strains (microstrain)
   *   E  : Young's modulus (GPa)
   *   nu : Poisson's ratio
   */
  function analyse(inp) {
    var red;
    if (inp.type === 'delta') {
      red = fromDelta(inp.e0, inp.e1, inp.e2);
    } else {
      red = fromRectangular(inp.e0, inp.e1, inp.e2);
    }

    var p = principalStrains(red.epsX, red.epsY, red.gammaXY);
    var s = stressesPlaneStress(red.epsX, red.epsY, red.gammaXY, inp.E, inp.nu);
    var sp = stressesPlaneStress(p.eps1, p.eps2, 0, inp.E, inp.nu);

    return {
      inputs: inp,
      epsX: red.epsX,
      epsY: red.epsY,
      gammaXY: red.gammaXY,

      eps1: p.eps1,
      eps2: p.eps2,
      thetaP: p.thetaP,
      gammaMax: p.gammaMax,
      degenerate: p.degenerate,

      sigmaX: s.sigmaX,
      sigmaY: s.sigmaY,
      tauXY: s.tauXY,
      sigma1: sp.sigmaX,
      sigma2: sp.sigmaY,
      G_GPa: s.G_GPa
    };
  }

  return {
    fromRectangular: fromRectangular,
    fromDelta: fromDelta,
    principalStrains: principalStrains,
    stressesPlaneStress: stressesPlaneStress,
    analyse: analyse
  };
});
