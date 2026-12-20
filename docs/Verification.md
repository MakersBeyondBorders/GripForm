# Gripform v2.0.0-rc.1 · engineering verification

## Makerspace

The 1.6.0-rc.1 source archive was compared against all 187 files before changes. The archive remains unchanged. See Baseline.sha256.

Run node tests/formcore.mjs and python tests/studio.py in a disposable checkout. The latter uses the Chromium setup described below. Two isolated offline sessions created separate branches from a common revision. Reconciliation produced a fourth revision with two parents. The test exercised a 390 px viewport, reload, assignment filtering, restore and undo. Native linked JSON matched the inputs byte for byte. The grip in the packet matched the selected jacket revision. Independent mesh inspection verified the STL files and matched the plate bounds and volume against the 3MF.

Separate offline checks loaded the exported JSON in Frameform 2.4.0 and BrailleForm 1.9.0-rc.1 and re-exported it. The frame project name and label text and objects matched. This exercise covered the included examples only. Browser, feature, field, photo and 183 positive and 14 negative geometry cases passed. No physical trials or external deployment.

## Field fabrication

The unchanged 1.5 repository ZIP is recorded in Baseline.sha256. In a disposable checkout run python tests/field.py with Playwright, NumPy and trimesh. Set CHROME to the Chromium executable. The browser ran offline, generated 11 packs and rejected a negative thickness and a 10 mm bed. SVG files parsed, the 100 mm perimeter plus 3 mm stock wrap width matched the neutral layer calculation, and the M3 guide contained an outline and four bolt circles. Independent mesh checks covered the cradle and 3MF plates for the sample and jacket. The compatible jacket produced two separate plates or one combined plate. The default pencil did not pass the jacket model check.

The four language selections persisted across reload and the workshop dialog fit a 390 px viewport. Each sample fabric PDF for a 300 mm circumference contained three pages including two pattern tiles. These checks do not validate physical scale, translation quality, usability or slicer import. Browser, feature, photo, synthetic image, geometry and independent mesh checks also ran during this release. See Field-results.txt for exported entries.

## Photographic measurement · 1.5 baseline

The preserved baseline is the v1.4.0-rc.1 repository ZIP. Its SHA-256 is recorded in Baseline.sha256. No live site was modified.

- Twelve synthetic images covered three silhouettes including a concave outline and four plane projections at different scales. All four ring markers were located in each image. The worst absolute width or height error was 0.20 mm. These controlled results are not a camera accuracy specification.
- A 120 dpi rasterization of the supplied PDF produced four detected centers. The four adjacent spans were within 0.30 mm of nominal in that raster. Invalid crossed and near-degenerate corners and a blank target were rejected.
- Offline Chromium loaded the bundled example, a supplied image and a simulated mobile two-view workflow. The example measured 18 × 10 mm. The two-view case gave 18 × 8 mm. Two-point ruler mode gave 18 mm. Synthetic paste and drop events, manual vertices, keyboard nudging, undo, review confirmation, editing and zoom were exercised. The monitored offline photo run observed file and blob URLs only.
- A nominal 20 × 18 mm concave silhouette measured 20.1 × 18.1 mm. The original grip failed the wall constraint. The approved wider suggestion generated a closed mesh. Independent section inspection of both the STL and fit coupon yielded approximately 20.70 × 18.70 mm including the 0.30 mm per-side clearance. Plate STL and 3MF geometry agreed. The source image filename was absent from the project and archive entries.
- The previous browser and feature suites passed, as did the 183 positive and 14 negative geometry cases. The kit and BrailleForm samples below were carried forward from the verified baseline.

Reproduce with node tests/optics.mjs (requires pdftoppm), python tests/capture.py, python tests/input_paths.py and python tests/check_photo_mesh.py. Run in a disposable copy. The synthetic source generator uses fast-png as a test dependency. The image set is regenerated and the measured ZIP overwritten by the tests. See Photo-results.txt for logged values.

## Previous v1.4.0-rc.1 verification

20 December 2026. Software tests only. The original 1.0.0-rc.1 ZIP was retained and its digest checked after development.

| Test | Observed result |
|---|---|
| Kernel matrix | 183 valid generations passed, including 108 template presets. Fourteen invalid cases rejected. |
| Independent sample inspection | 18 STL and 3MF pairs inspected using trimesh and a separate 3MF XML reader. Watertightness, winding, positive volume, component topology, bounds and volume agreement passed. The three reference openings matched the test expectations within 0.01 mm. |
| Discovery Kit | 67 samples across nine series, including six two-part calibrators. All 73 parts passed the STL and plate checks. All supplied trial IDs had raised geometry. |
| GripCore 2 | Browser produced one receiver and three cartridges. All four parts passed digital inspection. No pin hardware or physical insertion tested. |
| BrailleForm | Checked 12 numeric text sequences including the number indicator and the separate label STL volumes. No reader or physical dot test. |
| Browser | Chromium software WebGL, 1366 × 820 desktop, 390 × 844 simulated mobile viewport and 1440 × 900 feature run. Tested mobile width change, light, dark and high contrast, local snapshots, recovery, profile transfer, invalid geometry, complete ZIP import and offline keyboard export. No outside request in the monitored baseline workflow. |
| Feature paths | Quick start, worksheet and contact controls, schematic hand, rejected crossing polygon, accepted custom outline, exploded GripCore 2, cartridge ZIP, trial logging and recall, texture favorite and width lock. Passed. |
| Documentation | Rendered the new optional hand worksheet and checked desktop, mobile and exploded previews. |

A long Node regression run exhausted the single WebAssembly instance. The runner now reinitializes the kernel between groups. The browser uses a fresh, short-lived worker for each geometry build. A pin-clearance failure on the toothbrush led to a wider keyed interface. Preserve the final dimensions in GripCore.md.

## Reproduce

Use a clean disposable checkout. Install Node 22+, run npm ci, npm run build and npm test. Run node tests/kit.mjs to regenerate nine kit archives. Install Python Playwright, trimesh, NumPy, SciPy and networkx. Point CHROME at the Chromium executable. Run python tests/browser.py and python tests/features.py, then python tests/inspect_mesh.py, python tests/inspect_kit.py and python tests/labels.py. The last test uses the included BrailleForm export. Logs are in docs. The automated tests generate example files, temporary screenshots and archives.

These checks establish specific software behavior. The 90-second goal, installed behavior on physical phones, screen readers, switch navigation, complete WCAG review, Bambu Studio and other slicer imports, print repeatability, hardware engagement, retention, hygiene, comfort and clinical performance remain unverified. See Manufacturing.md before prototyping.
