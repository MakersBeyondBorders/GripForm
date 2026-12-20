# Gripform 2.0.0-rc.1

Open **Projects → Makerspace** for offline team projects. Try [the FormCore walkthrough](docs/FormCore.md) and import examples/FormCore/Field-kit.formcore.json. Linked designs retain their own licenses. The example Coffee label is from BrailleForm, CC BY 4.0.

**Make the world easier to hold.** A local prototype design tool for [Makers Beyond Borders](https://makersbeyondborders.org).

Open **Gripform-Offline.html** in a current desktop browser. Start with the pencil, replace its across-flats measurement, and download **Fit coupon · STL**. Check that physical sample with the intended object. A full design ZIP includes editable dimensions, solid manufacturing parts, and a field worksheet.

## Field fabrication

Open **Build with what I have** for a workshop pack with stock-specific patterns, parts, costs and assembly guidance. See [the workshop guide](docs/Field.md) for the dimensional assumptions and repair instructions. The four Field PDFs are oversized fabric demonstrations for testing tiling. Replace measurements before fabrication.

## Photo measurement

Open Object → Photo measurement → Try example. Confirm the four centers, select End-on outline, then Find outline. Check the size before applying. Use [the printable target](docs/Gripform-Photo-Target.pdf) and [the photo guide](docs/Photo-measurement.md) for a new object. The examples/Photo directory includes three synthetic test images and the complete measured grip export. Project schema 2 stays compatible with previous input files.

## Install or publish

Copy the **gripform/** directory intact to the document root for https://mbparks.com/gripform/. No build step, database or service account is needed. Serve HTML, JS, PNG and webmanifest files with their standard MIME types over HTTPS. Do not apply an immutable cache policy to sw.js. The embedded script and styles, local blob workers, WebAssembly, and data images must be allowed by the site's content security policy. Visit once online, wait for service worker activation, reload offline, then use the browser's install or Add to Home Screen command if available. Use one deployment per origin for this build because storage and cache names are shared. For local testing run `python -m http.server 8080` and open http://localhost:8080/gripform/. The standalone edition works without the web server. File-origin storage availability varies. Keep JSON backups.

## Contents

- [New features and compatibility](docs/Release.md) and [67-sample kit](docs/Discovery.md)

- [User manual](docs/Manual.md) and [printable measurement and field sheets](docs/Measurement-and-field-guide.pdf)
- [Manufacturing and physical trials](docs/Manufacturing.md) and [GripCore 1 specification](docs/GripCore.md)
- [Research, assumptions and roadmap](docs/Roadmap.md), [verification](docs/Verification.md) and [limitations](docs/Limitations.md)
- examples/ contains paired JSON, STL and 3MF builds plus the Discovery Kit. Each Core- example includes the same first-generation receiver. Print only one receiver and the three different cartridges using the individual part export.
- src/ contains the editable application. tests/ contains repeatable checks. See THIRD-PARTY.md for licenses.

## Build from source

Use Node 22+ with npm. Run `npm ci` then `npm run build`. Keep the supplied generated PNG icons in gripform/. To regenerate them rasterize src/icon.svg at 192 and 512 px. The build embeds the worker, WASM, UI, CSS and notices. No CDN is used at runtime. Run `npm test` to regenerate example meshes. Use a disposable checkout for tests because they rewrite examples. For browser and independent inspection see docs/Verification.md.

The original source and Gripform samples are MIT licensed. The BrailleForm labels carry CC BY 4.0. This is a release candidate for prototype testing. There is no physical performance evidence or clinical validation. Read docs/Limitations.md before printing or sharing.
