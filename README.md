# 2D Stress & Strain Rosette Analyser

Live site: https://torq-crs.github.io/Rosette/

Interactive web application for two-dimensional stress transformation and
strain-rosette analysis, developed for **EMT 5203 Experimental Stress
Analysis** (BSc Mechatronic Engineering).



The app is a static site: plain HTML, CSS and JavaScript with no build step
and no third-party runtime dependencies.

---

## 1. Features

### 2D stress analysis
Inputs: normal stresses `sigma_x`, `sigma_y`, shear stress `tau_xy` and an
arbitrary plane angle `theta`.  Outputs:

- principal stresses `sigma_1`, `sigma_2` and their directions `theta_p`
- maximum in-plane shear stress `tau_max` and the plane on which it acts
- normal and shear stresses on the selected plane
- an interactive **Mohr's circle**
- an interactive **rotated stress element**

### Strain rosette analysis
Supports **rectangular (0°, 45°, 90°)** and **delta (0°, 60°, 120°)** rosettes.
Inputs: the three measured strains, Young's modulus `E` and Poisson's ratio
`nu`.  Outputs:

- `epsilon_x`, `epsilon_y` and the engineering shear strain `gamma_xy`
- principal strains and their direction
- principal stresses via isotropic linear elasticity under plane stress
- Mohr's circle of strain and rotated strain element

---

## 2. Equations

### 2.1 Stress transformation

```
sigma_theta = (sx + sy)/2 + (sx - sy)/2 * cos(2*theta) + tau_xy * sin(2*theta)
tau_theta   = -(sx - sy)/2 * sin(2*theta) + tau_xy * cos(2*theta)
```

### 2.2 Principal and maximum shear stresses

```
avg  = (sx + sy)/2
half = (sx - sy)/2
R    = sqrt(half^2 + tau_xy^2)

sigma_1,2 = avg +/- R
theta_p   = 0.5 * atan2(2*tau_xy, sx - sy)        (direction of sigma_1)
tau_max   = R                                      (maximum in-plane shear)
theta_s   = theta_p - 45 deg                       (plane of +tau_max)
sigma_avg = avg                                    (normal stress on that plane)
```

`atan2` is used rather than `atan` because it places the result in the correct
quadrant: the direction of `sigma_1` is `0.5 * atan2(2*tau_xy, sx - sy)`, not
`0.5 * atan(2*tau_xy/(sx - sy))`.

### 2.3 Strain rosette reduction

General strain transformation:

```
epsilon(theta) = epsilon_x cos^2(theta) + epsilon_y sin^2(theta)
                 + gamma_xy sin(theta) cos(theta)
```

**Rectangular (0°, 45°, 90°)**

```
epsilon_x  = epsilon_0
epsilon_y  = epsilon_90
gamma_xy   = 2*epsilon_45 - epsilon_0 - epsilon_90
```

**Delta (0°, 60°, 120°)**

```
epsilon_x  = epsilon_0
epsilon_y  = [2*(epsilon_60 + epsilon_120) - epsilon_0] / 3
gamma_xy   = 2*(epsilon_60 - epsilon_120) / sqrt(3)
```

Both reductions follow directly from the general transformation evaluated at
the three gauge angles; the derivation is shown in the application's
Validation panel and reproduced here for the delta case:

```
epsilon_60  = (1/4)ex + (3/4)ey + (sqrt(3)/4) gxy
epsilon_120 = (1/4)ex + (3/4)ey - (sqrt(3)/4) gxy

sum  =>  epsilon_60 + epsilon_120 = (1/2)ex + (3/2)ey
diff =>  epsilon_60 - epsilon_120 = (sqrt(3)/2) gxy
```

### 2.4 Principal strains

```
eps_1,2 = (ex + ey)/2 +/- sqrt(((ex - ey)/2)^2 + (gxy/2)^2)
theta_p = 0.5 * atan2(gxy, ex - ey)                 (direction of eps_1)
gamma_max = 2 * R_strain                            (max in-plane engineering shear)
```

### 2.5 Plane-stress isotropic linear elasticity

```
sigma_x = E/(1 - nu^2) * (epsilon_x + nu*epsilon_y)
sigma_y = E/(1 - nu^2) * (epsilon_y + nu*epsilon_x)
tau_xy  = G * gamma_xy ,   G = E / [2*(1 + nu)]

sigma_1 = E/(1 - nu^2) * (eps_1 + nu*eps_2)
sigma_2 = E/(1 - nu^2) * (eps_2 + nu*eps_1)
```

Principal stress directions coincide with principal strain directions for an
isotropic material.

---

## 3. Assumptions

1. **Plane stress** for the elasticity relations: `sigma_z = tau_xz = tau_yz = 0`.
2. **Isotropic, homogeneous, linear-elastic** material.
3. **Small strains**; engineering shear strain `gamma` (not tensor shear strain).
4. The rosette gauges are **perfectly aligned** at the nominal angles, are
   perfectly bonded, and measure the surface strain without transverse
   sensitivity correction.
5. The stress state is **uniform** over the gauge length.
6. No temperature compensation, no residual-stress correction.

---

## 4. Sign conventions

| Quantity | Positive when |
|---|---|
| `sigma_x`, `sigma_y` | Tensile (arrow points away from the face) |
| `tau_xy` | On the +x face it acts in the +y direction |
| `theta` | Measured counter-clockwise from the +x axis |
| `tau` on the Mohr diagram | Plotted **downward** positive (Hibbeler convention) |
| Strains | Tensile positive; `gamma` is the engineering shear strain |

The downward-positive `tau` axis is deliberate.  With this choice a
counter-clockwise rotation `theta` of the stress element corresponds to a
counter-clockwise rotation `2*theta` of the corresponding point on the Mohr
circle.  The sign is verified by the pure-shear case (validation case **S2**):
for `sx = sy = 0`, `tau_xy = 50` MPa the x-face point is at `(0, 50)` — the
bottom of the circle — and at `theta = 30°` the plane point is
`(43.3013, 25.0)` MPa, which lies counter-clockwise from the x-face point.

**Degenerate state.** When `sigma_1 = sigma_2` and `tau_xy = 0`, the circle has
radius zero and the principal directions are undefined.  The application
detects this (relative threshold `1e-9`) and displays a warning; `theta_p` is
reported as `0°` by convention rather than `NaN`.

---

## 5. Validation

All validation scenarios are stored in `js/validation_cases.js`, executed live
in the application's **Validation** tab, and executed head-less by:

```bash
node validation/run_checks.js
```

The script exits with code 0 only if every check passes.

### 5.1 2D stress cases

| Case | Inputs | Quantity | Expected (hand calc) | Computed | Status |
|---|---|---|---|---|---|
| **S1** | `sx=100, sy=40, txy=30` MPa, `theta=30°` | `sigma_1` | 112.4264 | 112.4264 | pass |
| | | `sigma_2` | 27.5736 | 27.5736 | pass |
| | | `theta_p` | 22.5° | 22.5° | pass |
| | | `tau_max` | 42.4264 | 42.4264 | pass |
| | | `sigma_theta` | 110.9808 | 110.9808 | pass |
| | | `tau_theta` | −10.9808 | −10.9808 | pass |
| **S2** | `sx=0, sy=0, txy=50` MPa, `theta=30°` | `sigma_1` | 50.0 | 50.0 | pass |
| | | `sigma_2` | −50.0 | −50.0 | pass |
| | | `theta_p` | 45.0° | 45.0° | pass |
| | | `tau_max` | 50.0 | 50.0 | pass |
| | | `sigma_theta` | 43.3013 | 43.3013 | pass |
| | | `tau_theta` | 25.0 | 25.0 | pass |
| **S3** | `sx=80, sy=80, txy=0` MPa, `theta=20°` | `sigma_1 = sigma_2` | 80.0 | 80.0 | pass |
| | | `tau_max` | 0.0 | 0.0 | pass |
| | | `sigma_theta` | 80.0 | 80.0 | pass |
| | | `tau_theta` | 0.0 | 0.0 | pass |

### 5.2 Strain rosette cases

| Case | Inputs | Quantity | Expected (hand calc) | Computed | Status |
|---|---|---|---|---|---|
| **R1** rectangular | `e0=400, e45=200, e90=−100` µε, `E=200` GPa, `nu=0.30` | `eps_x` | 400.0 | 400.0 | pass |
| | | `eps_y` | −100.0 | −100.0 | pass |
| | | `gamma_xy` | 100.0 | 100.0 | pass |
| | | `eps_1` | 404.9510 | 404.9510 | pass |
| | | `eps_2` | −104.9510 | −104.9510 | pass |
| | | `theta_p` | 5.65497° | 5.65497° | pass |
| | | `sigma_1` | 82.0803 | 82.0803 | pass |
| | | `sigma_2` | 3.6343 | 3.6343 | pass |
| **D1** delta | `e0=100, e60=300, e120=500` µε, `E=70` GPa, `nu=0.33` | `eps_x` | 100.0 | 100.0 | pass |
| | | `eps_y` | 500.0 | 500.0 | pass |
| | | `gamma_xy` | −230.9401 | −230.9401 | pass |
| | | `eps_1` | 530.9401 | 530.9401 | pass |
| | | `eps_2` | 69.0599 | 69.0599 | pass |
| | | `theta_p` | −75.0° | −75.0° | pass |
| | | `sigma_1` | 43.4970 | 43.4970 | pass |
| | | `sigma_2` | 19.1880 | 19.1880 | pass |

### 5.3 Geometric consistency

For every stress case the point `(sigma_theta, tau_theta)` is checked to lie on
the Mohr circle:

```
| (sigma_theta - avg)^2 + tau_theta^2 - R^2 | <= 1e-6 * max(1, R^2)
```

This catches sign errors in the transformation and in the drawing code that a
numeric comparison alone might miss.

### 5.4 Worked example (case S1)

```
sx = 100, sy = 40, txy = 30 MPa, theta = 30 deg

avg  = (100 + 40)/2 = 70
half = (100 - 40)/2 = 30
R    = sqrt(30^2 + 30^2) = 42.4264

sigma_1 = 70 + 42.4264 = 112.4264 MPa
sigma_2 = 70 - 42.4264 =  27.5736 MPa
theta_p = 0.5 * atan2(2*30, 100-40) = 0.5 * atan2(60, 60) = 22.5 deg
tau_max = 42.4264 MPa

At theta = 30 deg (2*theta = 60 deg):
sigma_theta = 70 + 30*cos(60) + 30*sin(60) = 70 + 15 + 25.9808 = 110.9808 MPa
tau_theta   = -30*sin(60) + 30*cos(60)     = -25.9808 + 15 = -10.9808 MPa
```

---

## 6. Running locally

No build step is required.  Because the app loads local files, serve it over
HTTP rather than opening `index.html` from the file system:

```bash
python3 -m http.server 8000
# then browse to http://localhost:8000/
```

or

```bash
npx serve .
```

To run the validation checks:

```bash
node validation/run_checks.js
```

---

## 7. Deployment

The application is deployed with **GitHub Pages**:

1. Push the repository to GitHub.
2. *Settings → Pages → Source*: **Deploy from a branch**, branch `main`,
   folder `/(root)`.
3. `index.html` is at the repository root and all asset paths are relative,
   so the site works under the `/<repo-name>/` sub-path.


---

## 8. Project structure

```
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── stress2d.js          # stress transformation and principal values
│   ├── rosette.js           # rosette reduction and plane-stress elasticity
│   ├── validation_cases.js  # inputs and expected values for every case
│   ├── validate.js          # comparison logic (browser + Node)
│   ├── mohr.js              # Mohr's circle SVG renderer
│   ├── element.js           # rotated element SVG renderer
│   └── ui.js                # DOM wiring
├── validation/
│   └── run_checks.js        # head-less validation runner
└── README.md
```

The analysis modules (`stress2d.js`, `rosette.js`) are pure functions with no
DOM access and use a UMD wrapper, so the same code runs in the browser and
under Node for the validation script.

---

## 9. Limitations

- Two-dimensional plane stress only; no `sigma_z`, no 3D.
- Principal directions are reported as undefined for equal-biaxial states.
- No temperature compensation or transverse-sensitivity correction for the
  strain gauges.
- `E` and `nu` must be supplied by the user; no material library.
- The application assumes the rosette gauges are perfectly aligned and bonded.
