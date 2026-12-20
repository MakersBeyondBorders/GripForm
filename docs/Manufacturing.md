# Fabrication and physical verification plan

## Before slicing

Use inert, dry surrogates at a bench. Do not adapt powered cutting tools, mobility aids, live electrical equipment, sharp tools or load-bearing parts. Household, garden and workshop entries are measurement starting points for unloaded mock-ups only. Refer any task involving loss-of-control risk or significant functional limitations for appropriate professional review.

1. Print guide.pdf at actual size and check its scale bar. Mark an insertion depth on the object. Check the maximum section and any obstruction. Pick a clearance series around the measured uncertainty. Inspect the midsection and axial drawing for trapped pockets. A blind pocket opens at Z = 0. A tilted cavity has horizontal sections and may need extra allowance.
2. Open STL in millimeters or import 3MF as geometry. Each item is a separate solid. Verify scale, assign actual filaments, inspect every toolpath and ensure bed margins. Files carry geometry and material names, no printer-specific machine code. Individually exported parts start at the plate origin. The plate arranges parts in one row with 6 mm gaps.
3. Begin trials with a 0.4 mm nozzle, 0.2 mm layers and three perimeters if supported by the machine and spool profile. Use a controlled baseline and vary one factor at a time. Look for unsupported entry flanges, bridges over blind holes, horizontal hardware seats and fine texture lost in slicing. Reorient if required. Remove all support before testing. Do not assume the default axis gives a sound part.
4. Estimate only. For each solid the app uses up to surface area × 1.2 mm as shell volume and applies infill to the remainder. Mass uses filament density. Cost uses one price and time uses nominal volumetric flow. Supports, acceleration, cooling, swaps, purges and failure are excluded. Use the slicer estimate for planning.
5. Print the coupon. Measure printed dimensions at several positions, compare against the model, and record deviations, printer, nozzle, filament lot, orientation and conditions. Test insertion and removal without loading. Adjust clearance in small steps. If the object must be forced or it slips, stop and revise. Test a complete grip separately.

## Material trials

| Stock | First experiment |
|---|---|
| PLA | Smooth single-piece baseline. Examine thin seams for cracking. |
| PETG | Repeat the gauge series and inspect stringing and surface drag. |
| TPU or TPE | Use a compatible feed path and spool profile. Compare a separate jacket to a rigid trial and check removal. |
| ASA | Only use in an appropriate facility following printer and filament safety instructions. Check distortion. |
| Nylon | Follow the supplier's moisture conditioning instructions. Recheck fit after conditioning. |
| Other | Enter density and price, read the technical and safety sheets, print a coupon and establish a baseline. |

Follow machine and material instructions for ventilation, temperatures, drying, enclosure and handling. Hardness alone does not establish comfort, flex life or retention. For a PLA-only setup use a smooth test sleeve or split shells with two removable bands. For a low-resource trial, measure and cut a foam tube to length, open the end, fit on a stationary shaft and check for twist. A paper or cork pattern is a single outer layer around a cylindrical base. Dry fit first and mark the seam away from pressure points.

## Printer matrix for future work

| Test | Runs | Record |
|---|---|---|
| Consumer FDM and single-material Bambu Lab printer | Three copies each of pencil, flat spoon, oval toothbrush coupons, upright and side | Bore dimensions, print defects, bed adhesion, support removal, installation and repeatability |
| Bambu Lab multimaterial setup | Verify printer, feeder and spool compatibility. Assign separate parts in Bambu Studio. Repeat two-color rigid GripCore in one job, then separate flexible and rigid jobs where required | Plate placement, clearance, purging, material assignment, contamination, jamming and separation |
| Modular interfaces | Three clearance pairs, then one full receiver with three adapters | Swap without forcing, flange seating, unwanted axial travel, tactile distinction, ease of release |
| Split assembly | Two clamshell sets and hardware measured against CAD | Head and nut access, exposed threads, seam gap, pinch, stripping and rotation |
| Wear | Record the unloaded condition before, after 1, 10 and 25 install/remove cycles | Change in fit, cracks, debris, visible wear, delamination or loss of control |

These are proposed trial counts. They are not service-life ratings. No physical trials have been performed. Record failures as well as successes. Do not advance to loaded, clinical, food or personal care use based on a coupon.

## Field review

Inspect edges and surface before touching. Begin stationary, unloaded, over a padded surface. Check placement, removal, twist, migration, pressure spots, cleanability, residue, moisture and cracks. Ask the person to define what a good result means, including how they want to release the object. Offer a stop at any time. Discontinue immediately on discomfort, numbness, irritation, unexpected motion or loss of control. Recheck after modifications.

Keep prototypes out of contact with food and the mouth. For utensils and personal-care mock-ups separate parts, use only a cleaning process compatible with the specific materials, inspect seams and internal grooves and dry completely. Discard compromised parts. No validated disinfection or sterilization method is supplied. Printed layer lines and pockets complicate cleaning. A base resin designation cannot establish finished-part suitability.
