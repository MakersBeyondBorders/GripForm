# Gripform 2.0.0-rc.1 · 20 December 2026

Added Projects → Makerspace, local work assignments, revision comparisons, two-parent branch resolution and FormCore 1 exchange. Handoff ZIP rebuilds the selected grip and includes native files and a work order. Existing Gripform projects stay on schema 2. See docs/FormCore.md for the workflow and sharing limits.

# Gripform 1.6.0-rc.1 · 20 December 2026

Added 11 workshop methods, editable cost comparison, tiled A4, SVG and DXF outputs, clamshell hole layouts, a V cradle STL and mixed or separate plates. The workshop and primary navigation support English, Spanish, French and Portuguese. See Field.md in docs for assumptions. Use the language menu under Build with what I have. Each workshop ZIP is separate from the full design ZIP. Keep both to reproduce a job.

# Gripform 1.5.0-rc.1 · 20 December 2026

This release adds independent width and side calibration, four-ring perspective correction, a local photo worker, editable silhouette extraction, and a review stage that checks the proposed grip before committing. See [Photo measurement](Photo-measurement.md). Each complete ZIP includes Photo-target.pdf. The general guide retains its separate ruler worksheet. The optional photoFit flag identifies projects derived from photo measurements. Numeric input remains available without any photo.

The following workflows continue from 1.4.

## Try a design

Use Quick start to choose a pencil, teaspoon or toothbrush. Choose Browse objects for all 108 templates. Replace the example sizes with physical measurements. Objects describe the part held in the grip. A mug template describes a handle segment, for example. Preview the measured section in amber. Inspect the finished bounds below the preview, which show the first physical part in assembled axes. The control for nominal width sets the underlying profile. Relief, flanges and added geometry change the final dimensions.

**Size and comfort.** Open How you hold it → Measure my hand. Record only what you need. A circumference gives diameter by division by π. Preferred length takes precedence over palm width. Clear the length field to use the palm width. Enabling contact features uses finger spacing and thumb position to make an editable starting design. Finger lengths and wrist preference are reference notes only. Review the suggestion before applying. The raw worksheet stays out of the project file. Saved worksheets and comparisons are stored in local IndexedDB. Delete them in their respective dialogs on shared devices.

**Grip shape.** The thumb and finger panel edits a raised rest, pressure relief, channel count, center spacing, width, depth and end flare. The rest mirrors for the left hand. Palm swell has an adjustable center. Hand preview uses schematic arcs and disappears in exploded mode. Advanced width and length locks protect edits and suggestions. Loading a complete project or applying a sample replaces its parameters. To correct a thin wall, inspect the proposed wider size and confirm or undo. Check every change against the intended hand.

**Custom geometry.** Choose Outline to type polygon vertices or read one SVG polygon or closed straight path with absolute M and L. SVG Y is inverted. No scripts or SVG elements are added to the page. The polygon is centered on its bounds and fitted to width and thickness. Do not use curves, transformations or multiple contours. Advanced → Intermediate section adds a station at a selectable depth and scale. Use a decreasing section toward the far end or consider split shells. A T or L handle uses a transverse opening along X at the middle or nearer one end. Start with a centered, straight slip-on through profile. Loop and D-handle reach and bar thickness control the added side geometry. Check the full object and the hand release path outside the app.

**Attachment.** Review the selected method before exporting. Strap shells have removable straps in recessed channels. M3 and M4 clamshells have different hardware seats. Inspect the actual hardware in a sectioned slicer view and verify both engagement and clearance. GripCore 2 uses a keyed cartridge with a cross pin behind the grip. See GripCore.md. These are experimental assemblies.

**Discovery.** Open I'm not sure, select a collection and choose the initial size and step in mm. Download one collection at a time. Review Index.csv before using a plate. Each ZIP has individual STL and project files, one or more 3MF plates grouped by material, and a worksheet. The optional five-piece starter is separate from the nine series. Select a favorite to check it at the full design length and apply it. Angled samples may need a larger full grip. A saved grip profile only retains exterior and fabrication fields. Keep the project JSON for the complete fit and angle. Under Compare two trials, store notes on this device or download JSON. Recalling scores does not replace the object.

## Data and compatibility

Project schema 2 accepts schema 1 through the new reader. Missing parameters inherit defaults. Presets include the original GripCore designation for compatibility. Do not open a schema 2 file with an older application. Custom outline coordinates are numeric pairs, station scale and location are percentages, and raw pin dimensions use millimeters. The keyed code is the number of raised dots. Old files are preserved separately. A prior M3 project is regenerated with new fastener spacing, so never mix old and new halves. Photo data, worksheet aliases and individual hand notes are excluded from standard ZIPs. Exported shapes, filenames, selected hand and dimensions can still reveal personal information.

## Release boundaries

This candidate covers development through batch 6 with partial implementation of the broader roadmap. There has been no public deployment, observed 90-second study, physical print, hardware load or wear test, clinical review, formal WCAG audit or co-design study. Use it for low-risk prototyping. All physical behavior is unverified.
