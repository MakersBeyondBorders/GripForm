# Gripform workshop · 2.0 RC1

Open Gripform-Offline.html locally. On a phone choose Design. Set a project length and object section, then open **Build with what I have**. The language menu sits below this button. Only the language preference and changes applied to the project persist after closing the workshop. Keep the workshop ZIP with your project for the material measurements and cost assumptions.

## Pick a process

- **Foam, cork, cardboard or opened bicycle tube**. Measure around the actual base with a strip of paper. A thin shaft may first need a built-up base. Enter the measured circumference and stock thickness. The flat width for one unstretched layer equals circumference plus pi times thickness. Tape a paper trial first. Bring the ends together without overlap. Use two removable ties clear of the grasp. The outer diameter estimate assumes a circle. Compression, stretching, adhesive and noncircular corners change the fit.
- **Fabric**. The seam allowance is added to all four edges. Cut the outer rectangle, hem the short ends, join the long edges at the dashed marks and turn the sleeve. Check fit on the object. The SVG and PDF show the seam. DXF contains only the outer cut.
- **Foam, PVC or silicone tube**. The 18 mm wide strip gauges length only. Measure the tube ID and wall. The clearance shown is diametral relative to the circular equivalent of the entered perimeter. A negative value indicates interference. Check the widest portion of the insertion path independently. Use another size if it binds.
- **Wood**. Start with a blank larger than the rounded model bounds. Axial and transverse drawings show sections of the digital design. Use these as contour references. Check the full geometry and leave machining allowance. Clamshell bolt layouts show nominal through holes in a flat projected rectangle, excluding seats and recesses. Align the center and end datums on a flat face. Never wrap this drawing around a cylinder.
- **FDM**. Separate prints assigns each part its own 3MF. Combined plate packs parts in rows and starts another plate if needed. Set an unobstructed square bed and usable height in mm. Apply to project stores bed, height and filament price in the current design. For Bambu Studio, load each plate as geometry, select the printer, match each named part to a material, check exclusions and review sliced layers. A flexible jacket uses TPU. Check support and material compatibility. Print a coupon before committing. Printer profiles and AMS assignments stay in the slicer.

## Check the outputs

Use A4 at 100% and measure the 50 mm line. Trim adjoining sheets on the faint frame. Match adjacent edges by X and Y offset. Each frame spans 176 × 220 mm. Only framed patterns are full scale. Page one shows the model sections at the indicated scale. SVG includes a 2 mm margin. DXF is in mm. Inspect imported dimensions and operations before manufacturing.

The optional cradle is a 50 mm long open V support for positioning a round sample during hand assembly. Use separate supports for long samples. It cannot clamp work or guide a drill. Check the STL against your printer before making it.

Expand Material cost to compare estimates. Select a row to change its unit rate. Enter equivalent functional choices before comparing. Stock defaults are illustrative. Wood uses a per-blank price, sheets use area, tubes use length and FDM uses estimated mass at one blended price. Waste, ties, thread, hardware, labor and power are excluded.

## Inspect, repair and replace

Trial only with an inert object over a soft surface. Stop for slipping, pinching, pain, tearing or cracks. Remove ties before unwrapping. Replace crushed foam or damp cardboard, restitch loose seams in sound fabric and replace split tubes. Retire cracked wood. For printed assemblies, open the original project and regenerate the matching plate. Replace damaged hardware and check fit again unloaded. Never rely on a repair for a safety-critical task. See Manufacturing.md for physical validation steps.

## Community translation

Edit src/languages.js in the source package. Keep the English key and append one translation to each row, preserving order. Add the language code in src/field.js and the matching option in src/index.html. Run npm run build, test a small screen and inspect exported PDFs. The embedded PDF font covers Western European text. Other scripts need suitable font support. Advanced controls, model names, errors and slicer notes still use English.
