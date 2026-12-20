# Gripform 1.5 · photo measurement

**Start in Object → Photo measurement.** The tool transfers a flat measurement to the grip editor. It does not scan a three-dimensional object. Choose Try example to practice without a camera. Dimensions in this window are always millimeters.

## Practice without a printer

1. In Width / end, select Try example. Verify the blue points are centered on the four black rings, numbered clockwise from the upper left.
2. Select Confirm & straighten. Choose End-on outline, then Find outline. The demo has an 18 × 10 mm rounded rectangle.
3. Inspect the highlighted boundary. Choose Keep end profile & review. Verify the size, select Outline, check the confirmation box and apply. Undo restores the previous project.
4. For a more difficult test open examples/Photo/Concave.png. The nominal test shape is 20 × 18 mm. The perspective-corrected outline preserves the corner recess. If the current grip is too small, review the proposed width. The new size is only applied when you choose the wider-grip button.

## A real object

Print Gripform-Photo-Target.pdf at actual size, with scaling off. Check both directions between the ring centers with a physical ruler. Reject a print if the horizontal or vertical span differs from 100 mm. Use the new four-ring sheet for automatic calibration. The square on the general worksheet is a ruler reference only.

Place an outline or impression of the end in the center of the white area. Use a solid dark silhouette, keep all four rings visible, and avoid shadows and reflections. Photograph nearly square to the sheet. A raised edge is closer to the lens than the sheet and can appear larger than it really is. The correction applies only to the target plane. Never take an entire side silhouette for a cross section. For a curved or varying shaft, mark the insertion path and check its widest obstruction.

Choose Camera on a compatible phone or Open image. The camera button requests the rear camera through the browser's image picker. The platform may offer a file picker. Drop a local raster image into the work area or paste one from the clipboard. The browser must support the image format. JPEG or PNG is preferred. The limit is 30 MB per image and the working copy is reduced to at most 1,800 pixels on its longer edge.

**Four-ring target.** Check the four selected centers. If they are wrong, choose Clear and tap upper left, upper right, lower right, lower left. Confirm the scale. The image is resampled to a square 100 mm wide. For a very oblique view, retake the photo.

**Ruler.** Choose Two-point ruler, enter a known distance, choose its endpoints, then confirm. Use a long span in the same plane as the object. There is no perspective correction in ruler mode.

## Select a measurement

- **Width and thickness.** Choose Distance between two edges. Mark the opposing edges across the object at the same station. Keep the width. Repeat with a separate image and independent calibration in Thickness, or go directly to Review and type a verified thickness. Check the section selection. Combining width and thickness starts with an oval for profiles that previously used one dimension. Round, square, hex and octagon use width alone. For regular polygons measure across flats.
- **End-on contour.** Align its width horizontally on the sheet. Click the boundary in order or choose Find outline. Detection follows the largest enclosed dark component, preserving concavities and ignoring internal holes. Increase Dark cutoff to include lighter pixels, decrease it to reject darker shadows, then run detection again. Use a smaller simplification tolerance for more detail. Check for lost features. At most 128 vertices can enter the editor. Side thickness, when supplied, rescales the end contour vertically. It does not reconstruct intermediate sections.
- **Point correction.** Select a point, drag it or change its pixel coordinates. Insert after splits the following edge. Remove deletes one vertex. Undo point reverses an edit. Zoom to inspect fine edges. On a keyboard, focus the image, move with the arrows, use Shift for ten pixels and press Enter. Numeric fields can place points without dragging. Discard view removes that image and its readings.

## Confirm and verify

The allowance uses twice the estimated working pixel scale plus a two-pixel relative calibration term scaled by the measured span. Automated simplification adds the requested tolerance. The software keeps a larger existing project allowance by default. This heuristic is not a confidence interval or guaranteed error bound. It excludes lens distortion, printer scale error, perspective outside the reference plane, shadows, user placement errors and lost detail. It is recorded separately from the clearance used to cut the bore.

Review width, thickness, section and allowance against physical measurements. Print the fit coupon before the full grip. Check the full insertion and removal path separately. A closed mesh is no evidence of retention, comfort, hygiene or load capacity.

## Data handling

Photos are decoded in browser memory. Closing the measurement window discards the working images. The camera or operating system may independently keep its original. Gripform stores the derived dimensions, profile points, allowance and a photoFit flag. These measurements are included in exported projects. The source pixels, camera metadata and image filenames are excluded. For privacy, inspect exported project files before sharing.
