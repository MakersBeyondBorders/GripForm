import { jsPDF } from 'jspdf';
export function targetPDF() {
  const d = new jsPDF({ unit: 'mm', format: 'a4' });
  d.setTextColor(17, 77, 65);
  d.setFontSize(11);
  d.text(
    'GRIPFORM     /     MAKERS BEYOND BORDERS                                        2.0.0 RC1',
    18,
    18,
  );
  d.setFontSize(23);
  d.text('Photo measurement target', 18, 34);
  d.setFontSize(11);
  d.text(
    'Print at actual size (100%). Turn off scaling. Check the horizontal and vertical ring spacing\nwith a physical ruler. Both must measure 100 mm between centers.',
    18,
    44,
  );
  d.setLineWidth(0.22);
  d.setDrawColor(130, 148, 140);
  d.rect(42, 58, 126, 126);
  for (let [x, y] of [
    [55, 71],
    [155, 71],
    [155, 171],
    [55, 171],
  ]) {
    d.setFillColor(0);
    d.circle(x, y, 5, 'F');
    d.setFillColor(255);
    d.circle(x, y, 2.25, 'F');
  }
  d.setDrawColor(16, 75, 61);
  d.line(55, 193, 155, 193);
  for (let x = 0; x <= 100; x++)
    d.line(55 + x, 193, 55 + x, 193 + (x % 10 ? 1.4 : 3));
  d.setFontSize(10);
  d.text('100 mm scale check', 105, 203, { align: 'center' });
  d.setFontSize(14);
  d.text('Before you take the photo', 18, 218);
  d.setFontSize(11);
  [
    'Keep all four rings visible. Center a dark, flat outline inside them on a clean white surface.',
    'Keep the measured boundary in the plane of the paper. A paper tracing or end imprint works\nbetter than a tall shaft. Eliminate shadows and hold the camera square to the target.',
    'For two views, mark the same shaft location and photograph width and thickness separately.\nUse an end-on trace only for a true cross section. Check the dimensions with a ruler or calipers.',
    'A corrected picture still contains measurement error. Verify the printed fit coupon before use.',
  ].forEach((s, i) => d.text(s, 18, [229, 240, 257, 275][i]));
  return new Uint8Array(d.output('arraybuffer'));
}
