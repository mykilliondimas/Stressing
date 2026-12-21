# EMT 5203 Project Delivery Checklist

## Project overview

The deliverable is a static web application for two-dimensional stress analysis and strain-rosette measurement. It uses HTML, CSS, JavaScript modules, and SVG. The application includes rectangular and delta rosette calculations, input validation, worked calculation steps, responsive controls, and numerical validation fixtures.

## Completed

- Stress transformation, principal stress, and invariant calculations.
- Rectangular and delta rosette strain transformations and plane-stress conversion.
- Interactive Mohr circle, rotated stress element, and live strain-rosette diagram.
- Input descriptions, result labels, substituted calculation steps, presets, and reset controls.
- Browser validation fixture and documented numerical examples.
- Local setup, usage, equations, and deployment instructions in the project README.

## Remaining before public release

- Enable GitHub Pages for the `main` branch using the repository root as the publishing source.
- Confirm the deployed URL loads successfully after publishing the approved application files.
- Verify the live application in a private browser session and on a mobile device.
- Test PWA installation and offline behavior on a supported mobile browser.

## Validation references

- Browser fixture: `../tests/validate.html` (23 calculation and rosette-rendering cases).
- Node.js calculation suite: `npm run test:math`.
- Main examples: S1, S2, S3, R1, and D1, documented in `../README.md`.

## Deployment target

- Repository: `https://github.com/mykilliondimas/Stressing`
- Intended application URL: `https://mykilliondimas.github.io/Stressing/`
- Current status: GitHub Pages is not enabled; the intended URL is not yet available.
