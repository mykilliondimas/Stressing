# ESA_WebApp

Interactive web application for 2D stress and strain rosette analysis (EMT 5203).

## Run locally

Open `index.html` in a browser, or use Visual Studio's Open Folder workflow and preview it with a local web server. Run `tests/validate.html` to check the starter validation cases.

## Features

- 2D stress principal stresses, principal-plane angles, maximum in-plane shear, and transformed stresses
- Rectangular (0°, 45°, 90°) and Delta (0°, 60°, 120°) strain rosettes
- Live stress Mohr circle and rotated stress-element SVG
- Stress and rosette presets
- Android PWA manifest and offline service worker
- Input validation and browser validation fixtures

## Sign conventions and assumptions

- Tension is positive; compression is negative.
- Positive `τxy` acts in `+y` on the `+x` face.
- Stress element angle `θ` is measured counter-clockwise from `+x`.
- Mohr stress circle plots `+σ` right and `+τ` down, matching an element rotation of `θ` to a circle rotation of `2θ`.
- Strain engineering shear is `γxy = 2εxy`; strain Mohr circles plot `γ/2` vertically.
- Plane-stress rosette analysis assumes isotropic, linear-elastic material behavior and small strains.
- Stress is entered in MPa, Young's modulus in GPa, and strain in microstrain.
- `E` must be positive and `ν` must satisfy `-1 < ν < 0.5`.

## Equations

For 2D stress:

- `σavg = (σx + σy)/2`
- `R = sqrt(((σx - σy)/2)^2 + τxy^2)`
- `σ1 = σavg + R`, `σ2 = σavg - R`
- `τmax = R`
- `θp1 = 1/2 atan2(2τxy, σx - σy)`
- `σx′ = σavg + (σx - σy)/2 cos(2θ) + τxy sin(2θ)`
- `σy′ = σavg - (σx - σy)/2 cos(2θ) - τxy sin(2θ)`
- `τx′y′ = -(σx - σy)/2 sin(2θ) + τxy cos(2θ)`

For a rectangular rosette:

- `εx = εa`
- `εy = εc`
- `γxy = 2εb - εa - εc`

For a delta rosette:

- `εx = εa`
- `εy = (2(εb + εc) - εa)/3`
- `γxy = 2(εb - εc)/sqrt(3)`

Principal strains use `εavg = (εx + εy)/2`, `Rε = sqrt(((εx - εy)/2)^2 + (γxy/2)^2)`, and `θp1 = 1/2 atan2(γxy, εx - εy)`.

For plane stress:

- `σ1 = E/(1 - ν²)(ε1 + νε2)`
- `σ2 = E/(1 - ν²)(ε2 + νε1)`
- Conversion: `GPa × µε × 10^-3 = MPa`

## Validation cases

The browser fixture in `tests/validate.html` checks S1, S2, S3, R1, and D1.

| Case | Inputs | Expected key outputs |
|---|---|---|
| S1 | σx=80, σy=20, τxy=40 MPa, θ=45° | σ1=100, σ2=0, θp1=26.57°, σx′=90, σy′=10, τx′y′=-30 MPa |
| S2 | σx=-60, σy=20, τxy=-30 MPa, θ=135° | σ1=30, σ2=-70, θp1=-71.57°/108.43°, σx′=10, σy′=-50, τx′y′=-40 MPa |
| S3 | σx=50, σy=50, τxy=0 MPa | R=0, σ1=σ2=50 MPa |
| R1 | 400,500,-200 µε; E=200 GPa; ν=0.25 | ε1=600, ε2=-400 µε; σ1=106.67, σ2=-53.33 MPa |
| D1 | 300,300,-300 µε; E=200 GPa; ν=0.25 | ε1=500, ε2=-300 µε; σ1=90.67, σ2=-37.33 MPa |

## Deployment

This is a static app and can be deployed directly with GitHub Pages. Publish the repository's main branch from the root folder and test the live URL in a public, incognito browser session and on Android.

## Project tracker

See `WORKPLAN.md` and `EMT 5203 Project Tracker.pdf` for milestones and submission evidence.
