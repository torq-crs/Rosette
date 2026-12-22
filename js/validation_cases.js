/* ============================================================
   validation_cases.js — inputs and independently calculated
   expected values for every validation scenario.

   The "expected" column was obtained by hand (see README) and
   cross-checked with an independent NumPy script.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ValidationCases = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return [

    /* ---------------- 2D stress ---------------- */
    {
      id: 'S1',
      kind: 'stress',
      title: '2D stress — general biaxial state with shear, plane at 30°',
      inputs: { sigmaX: 100, sigmaY: 40, tauXY: 30, theta: 30 },
      expected: {
        sigma1:     112.4264,
        sigma2:      27.5736,
        thetaP:      22.5,
        tauMax:      42.4264,
        sigmaTheta: 110.9808,
        tauTheta:   -10.9808
      },
      tol: 1e-3
    },
    {
      id: 'S2',
      kind: 'stress',
      title: '2D stress — pure shear, plane at 30°',
      inputs: { sigmaX: 0, sigmaY: 0, tauXY: 50, theta: 30 },
      expected: {
        sigma1:      50.0,
        sigma2:     -50.0,
        thetaP:      45.0,
        tauMax:      50.0,
        sigmaTheta:  43.3013,
        tauTheta:    25.0
      },
      tol: 1e-3
    },
    {
      id: 'S3',
      kind: 'stress',
      title: '2D stress — equal biaxial (degenerate principal directions)',
      inputs: { sigmaX: 80, sigmaY: 80, tauXY: 0, theta: 20 },
      expected: {
        sigma1:     80.0,
        sigma2:     80.0,
        tauMax:      0.0,
        sigmaTheta: 80.0,
        tauTheta:    0.0
      },
      tol: 1e-6
    },

    /* ---------------- strain rosettes ---------------- */
    {
      id: 'R1',
      kind: 'rosette',
      title: 'Rectangular rosette (0°, 45°, 90°) — steel, E = 200 GPa, ν = 0.30',
      inputs: { type: 'rectangular', e0: 400, e1: 200, e2: -100, E: 200, nu: 0.30 },
      expected: {
        epsX:     400.0,
        epsY:    -100.0,
        gammaXY:  100.0,
        eps1:     404.9510,
        eps2:    -104.9510,
        thetaP:     5.65497,
        sigma1:    82.0803,
        sigma2:     3.6343
      },
      tol: 1e-3
    },
    {
      id: 'D1',
      kind: 'rosette',
      title: 'Delta rosette (0°, 60°, 120°) — aluminium, E = 70 GPa, ν = 0.33',
      inputs: { type: 'delta', e0: 100, e1: 300, e2: 500, E: 70, nu: 0.33 },
      expected: {
        epsX:     100.0,
        epsY:     500.0,
        gammaXY: -230.9401,
        eps1:     530.9401,
        eps2:      69.0599,
        thetaP:   -75.0,
        sigma1:    43.4970,
        sigma2:    19.1880
      },
      tol: 1e-2
    }
  ];
});
