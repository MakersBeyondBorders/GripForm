# GripCore 1 · open interface, millimeters

The Z axis runs from the receiver entry (0) to exit (L). The solid insert blank is a regular hexagonal prism 20 across flats, apothem 10, corners at angles 30 + 60i degrees measured from +X. The receiver is cut by a uniform outward polygon offset F, nominally 0.25 per side. Opposing flats therefore measure 20 + 2F. Change F in Advanced or Attachment. The blank and fastener-free stop keep the outer shape independent of the internal profile.

The insert has a 24 across-flats hex stop spanning Z = −2 to 0 and a round tactile boss 2 in diameter centered at X = 10.7, Y = 0. It projects another 0.7 toward negative Z. The blank and stop overlap 0.1 before Boolean union. The boss can interfere with bed contact. Orient in the slicer, provide supports as required and verify the flange seating surface. Keep the same length and receiver fit for every replacement. Version 1 has six equivalent indexing positions. It limits rotation but has no axial latch or single keyed orientation. Index by touch or add a contrasting external mark. Test for axial slip.

1. Select GripCore calibration in the kit. Print the three 14 mm samples at 0.15, 0.25 and 0.40 offsets. Check for free insertion, rattle, removal and any need to push on the object. Record the material, printer and orientation. Repeat for a change of process.
2. Print a full receiver and one cartridge. Align flats and seat the flange without forcing. Press the far end of the insert to remove. A user who cannot release it comfortably should try a different fit or attachment with assistance.
3. Switch object with Keep current grip enabled. Export just Cartridge using More export options. The three Core example pairs use L = 80 and F = 0.25. Compare receiver dimensions before mixing files.

Only version 1 with the same interface, effective offset, length and compatible measured prints is intended to mate. There is no prior version or certified interchangeability. A Flexible jacket uses a diameter-dependent interface and is incompatible with GripCore.

# GripCore 2 · experimental keyed and pinned interface

Select **GripCore 2** in Attachment. The earlier **GripCore** remains version 1. The two generations cannot be mixed. Each family requires the same effective length, receiver dimensions and fit. Make a cartridge set uses the current receiver and up to five object profiles. The first uses your current dimensions. Enter measurements for every other selection. An interference stops the set. The export includes one receiver, cartridges with one to five ID dots, editable JSON, an index, assembly notes and laid-out plates. Keep the cartridge IDs with the index.

| Feature | Value in mm |
|---|---|
| Blank | 29 across flats, extending from Z = 0 to L + 7 |
| Index | 3 × 5 rectangle centered at X = 15, Y = 0, united to blank |
| Receiver | Offset of the keyed outline by the selected per-side fit |
| Stop | 35 across flats, front face at Z = −2.2 |
| Tactile ID | One to five bumps projecting 0.7 beyond the stop |
| Cross hole | Along Y at X = 11.1 and Z = L + pin diameter / 2 + 0.35 |
| Pin trial | 2 or 3 nominal diameter with 0.4 diametral hole allowance |

The cross pin and keeper are externally sourced. Neither is part of the print. Verify usable pin length against the actual rear section, clearance to the hand, keeper access and snag risk. Align the single rib, seat the flange, fit the pin and secure its keeper. Remove the keeper and pin before pushing the cartridge out from the rear. Do not rely on a loose pin or deploy an assembly that requires excessive force to release. The pin is a geometric stop. No holding force, accessibility or durability is established. Do not mix version 2 parts with an older release. Read the pin diameter and effective length from each replacement project before printing.
