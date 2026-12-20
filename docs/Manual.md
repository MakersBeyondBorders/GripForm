# Current workflow

See [FormCore.md](FormCore.md) for team exchange, native files and version history.

For workshop patterns and printer plate options start with [Field.md](Field.md).

Read [Release.md](Release.md) first for personalized grips, transverse openings, GripCore 2, comparison history and schema 2 compatibility.

# From a measurement to a first print

1. **Choose an object.** On mobile tap Design, then Object. Use Browse objects to search for a spoon, toothbrush, pencil or custom shaft. A star saves a favorite locally. Keep current grip retains the exterior while changing the object. Recheck angles and fit when switching.
2. **Measure the section that must pass through the opening.** Use the drawing and ruler in the measurement PDF at actual size. Check its 50 mm line. Record entry, middle and far-end measurements. Include the widest obstruction along the assembly path. Use across-flats dimensions for regular hexagons and octagons, side length for squares, full bounding dimensions for ovals and flat profiles. For a round shaft divide a snug string length by π. A round object 31.4 mm around is about 10 mm across. The starting offset of 0.30 mm per side makes its straight opening about 10.60 mm. Try fit offsets in the kit before committing.
3. **Choose how to hold it.** Select a preference and apply a starting suggestion. Handedness changes the Anatomical family. Wrap paper around something comfortable and enter the circumference in Measure my hand. Choose a length that leaves the functional end and controls exposed.
4. **Adjust the outer profile.** Nominal width is a shaping input. Barrel reduces the end radii, oval scales the second axis and texture adds or removes material. Finished bounds appear in the PDF. Custom loft blends three width percentages. Inspect section views and use View to hide the amber object, switch projection or expose the bore. The cut plane opens the mesh visually. The two lower drawings are the material sections.
5. **Choose attachment and material.** Slip-on needs a free end. Use split shells when an end is blocked. M3 selection starts a smooth cylinder. Select GripCore for reusable receivers. The jacket is a separate print. In Advanced specify offset, rotation, simultaneous X and Y slopes, depth, tolerance, wall allowance and printer limits. Change units under Display. Physical sheet and calibration tools are explicitly metric.
6. **Print the coupon.** This is a 12 mm entry gauge. It does not establish full-length insertion, taper fit, closed-end clearance or retention. Check an unloaded stationary object. Review the build notes, then export the ZIP. If the model is invalid, change the offending input, Undo or preview the template reset.
7. **Compare trials.** I'm not sure opens the Discovery Kit. Pick a series, download and keep the numbered parts with their project files. Use a preferred sample button to apply it at full length and store a profile. That action resets the test bore to straight through except in the angle series. Compare two trials digitally or print Evaluation.pdf. Save comparisons locally or download notes before closing. Help opens the field checklist.

## Example paths

- **Pencil** — Try a hex shaft 7 mm across flats, cylinder 32 × 78 mm. A 7 mm corner-to-corner measurement is different. Check a flat with a ruler.
- **Teaspoon** — Measure width and thickness independently. Try the flat 13 × 3 mm example on a dry surrogate. A curved or expanding handle may require split shells. Keep away from food.
- **Toothbrush** — Check end obstructions, the narrow waist and any controls. Try a 14 × 9 mm oval surrogate. Keep away from water and mouth during testing.

## Photos and privacy

Use [Photo measurement](Photo-measurement.md) with the four-ring target or a ruler in the same plane. Mark two endpoints of known length and two edges. Repeat from the side for thickness. A single image cannot supply depth. Check with a physical ruler and coupon. Photos are decoded locally and omitted from saved projects. Choose a local alias for profiles. Snapshot labels, favorites, checklist notes and trial comparisons are excluded from complete ZIPs. Measurements and object types are in them. Inspect before sharing. IndexedDB is device and origin specific, unencrypted, and may be cleared by the browser. Use Projects to export JSON or open a JSON or complete ZIP. Clear site data on a shared device after backup.

## Project format

Schema 2 is a flat JSON object defined by src/model.js. Numeric dimensions use mm, angles degrees, ratio/end/front/mid/rear/fill percentages, density g/cm³, price USD/kg and flow mm³/s. Colors are six-digit hex. Entry is Z = 0. The sample integer 0–12 controls end marks. Missing parameters inherit defaults. Unknown fields are ignored. Unsupported schema versions and invalid enums are rejected. project.json is editable. passport.json records an export identifier and timestamp, parameters, estimates, notes, software version and unverified physical status. Separate trial records contain the design and observations. Session recovery stores up to eight earlier launches. Save named snapshots for intentional revisions.
