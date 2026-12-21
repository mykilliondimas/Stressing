# Stress and Strain Rosette Analysis

[![Launch the app](https://img.shields.io/badge/Launch%20App-GitHub%20Pages-2ea44f?style=for-the-badge)](https://mykilliondimas.github.io/Stressing/)

A responsive educational calculator for two-dimensional plane stress and experimental strain-rosette analysis. The application is built with HTML, CSS, JavaScript modules, and SVG; it requires no server-side services, database, or runtime dependencies.

## Application

The calculator provides two analysis workspaces:

- **2D stress:** principal stresses, principal directions, maximum in-plane shear, stresses on a rotated plane, a live Mohr circle, and a rotated stress-element diagram.
- **Strain rosette:** rectangular (0°, 45°, 90°) and delta (0°, 60°, 120°) gauge layouts, Cartesian and principal strains, plane-stress conversion, and a live visualisation of gauge readings, tension/compression, deformation, and principal axes.

Both workspaces update as inputs change. The results include substituted calculation steps, symbol definitions, input validation, and example presets. The application does not transmit or persist user-entered values.

## Requirements

- A current browser such as Microsoft Edge, Firefox, Chrome, or Safari.
- Python 3 for the recommended local web server.
- Node.js is optional and is only needed to run the math test script.

No dependency installation is needed to run the application.

## Get the project

Clone the public repository:

```powershell
git clone https://github.com/mykilliondimas/Stressing.git
cd Stressing
```

To open the project in Visual Studio, choose **File → Open → Folder** and select the cloned `Stressing` directory.

## Run locally

1. Open a terminal in the project folder.
2. Start a local HTTP server:

   ```powershell
   python -m http.server 8080
   ```

3. Open `http://localhost:8080/` in your browser.
4. Open `http://localhost:8080/tests/validate.html` to run the browser validation fixture.
5. Stop the server with **Ctrl+C** in the terminal.

Serve the project over HTTP rather than opening `index.html` directly. Browsers restrict JavaScript modules and service workers when a page is opened from a `file://` address.

If Node.js is installed, run the calculation tests from the project folder:

```powershell
npm run test:math
```

An optional convenience server is available through `npm run serve`; it uses `npx` to download and launch `http-server` when needed.

## Use the calculator

### 2D stress

Enter `σx`, `σy`, and `τxy` in MPa. Set the plane angle with the slider or choose S1, S2, or S3. Review the principal and transformed stresses, the invariant check, calculation breakdown, Mohr circle, and stress-element diagram. Use **Reset** to return to the default example.

### Strain rosette

Choose the rectangular or delta layout and enter readings `εa`, `εb`, and `εc` in µε. Enter Young's modulus `E` in GPa and Poisson's ratio `ν`. Presets R1 and D1 load documented examples. Review the Cartesian and principal strains, derived plane-stress values, calculation breakdown, and live rosette diagram. Use **Reset** to restore the default rectangular example.

## Equations and conventions

Tension is positive and compression is negative. Positive `τxy` acts in `+y` on the `+x` face. Angles are measured counter-clockwise from the original `+x` axis. The stress Mohr circle displays positive shear downward. Strain conversion assumes small strain, isotropic linear elasticity, and plane stress; `γxy` denotes engineering shear strain.

For two-dimensional stress:

- `σavg = (σx + σy)/2`
- `R = sqrt(((σx - σy)/2)^2 + τxy^2)`
- `σ1, σ2 = σavg ± R`; `τmax = R`
- `θp1 = 1/2 atan2(2τxy, σx - σy)` and `θp2 = θp1 + 90°`
- `σx′ = σavg + (σx - σy)/2 cos(2θ) + τxy sin(2θ)`
- `σy′ = σavg - (σx - σy)/2 cos(2θ) - τxy sin(2θ)`
- `τx′y′ = -(σx - σy)/2 sin(2θ) + τxy cos(2θ)`

For rectangular rosettes:

- `εx = εa`
- `εy = εc`
- `γxy = 2εb - εa - εc`

For delta rosettes:

- `εx = εa`
- `εy = [2(εb + εc) - εa]/3`
- `γxy = 2(εb - εc)/sqrt(3)`

Principal strain values use `εavg = (εx + εy)/2`, `Rε = sqrt(((εx - εy)/2)^2 + (γxy/2)^2)`, and `ε1, ε2 = εavg ± Rε`. The principal direction is `θp1 = 1/2 atan2(γxy, εx - εy)`.

For isotropic plane stress:

- `σ1 = E/(1 - ν²)(ε1 + νε2)`
- `σ2 = E/(1 - ν²)(ε2 + νε1)`
- `E` is entered in GPa, strain in µε, and the result is in MPa using a `10^-3` conversion factor.
- `E` must be positive and `-1 < ν < 0.5`.

## Validation examples

The browser fixture checks 23 calculation and rosette-rendering cases. Expected values for the main presets are:

| Case | Inputs | Expected results |
|---|---|---|
| S1 | `σx=80`, `σy=20`, `τxy=40` MPa; `θ=45°` | `σ1=100`, `σ2=0`, `θp1=26.57°`, `σx′=90`, `σy′=10`, `τx′y′=-30` MPa |
| S2 | `σx=-60`, `σy=20`, `τxy=-30` MPa; `θ=135°` | `σ1=30`, `σ2=-70`, `σx′=10`, `σy′=-50`, `τx′y′=-40` MPa |
| S3 | `σx=50`, `σy=50`, `τxy=0` MPa | `R=0`, `σ1=σ2=50` MPa |
| R1 | `εa=400`, `εb=500`, `εc=-200` µε; `E=200` GPa; `ν=0.25` | `ε1=600`, `ε2=-400` µε; `σ1=106.67`, `σ2=-53.33` MPa |
| D1 | `εa=300`, `εb=300`, `εc=-300` µε; `E=200` GPa; `ν=0.25` | `ε1=500`, `ε2=-300` µε; `σ1=90.67`, `σ2=-37.33` MPa |

Run the browser fixture using the local server. The Node.js math suite checks the numerical transformations and invalid material-property inputs.

## Launch the application

[![Launch the app](https://img.shields.io/badge/Launch%20App-GitHub%20Pages-2ea44f?style=for-the-badge)](https://mykilliondimas.github.io/Stressing/)

Open the published calculator in a modern desktop or mobile browser. It runs as a static website and requires no separate installation. Use the stress and rosette tabs to enter measurements, review live results, and inspect the calculation breakdowns.

The deployment workflow publishes the site; use the **Actions** tab to review workflow runs and deployment details. For local use or testing, follow the instructions in [Run locally](#run-locally).

## Project structure

```text
index.html                 Application page
styles.css                 Responsive layout and visual styling
manifest.json              Installable-app metadata
icon.svg                   Browser and app icon
sw.js                      Offline application cache
src/app.js                 User interface and calculation presentation
src/stress.js              Plane-stress analysis
src/rosette.js             Rectangular and delta rosette calculations
src/mohrSvg.js             Stress Mohr-circle visualisation
src/elementSvg.js          Rotated stress-element visualisation
src/rosetteSvg.js          Live rosette visualisation
tests/validate.html        Browser validation fixture
tests/math.test.js         Node.js calculation tests
docs/WORKPLAN.md           Project delivery checklist
docs/EMT 5203 Project Tracker.pdf  Project tracking record
```

## Project records

The [project delivery checklist](docs/WORKPLAN.md) and [project tracker](docs/EMT%205203%20Project%20Tracker.pdf) are stored in `docs/` separately from the application files.