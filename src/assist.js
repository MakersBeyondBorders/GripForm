// All drawings use trusted preset data. Imported profile strings never enter HTML.
export function picture(k) {
  const paths = {
    Pencil: 'M7 25L17 17H73V33H17Z M17 17V33 M22 24H68 M61 17V33',
    Teaspoon: 'M31 22C26 9 5 12 5 25S26 41 31 28L69 30Q80 25 69 20Z',
    Toothbrush:
      'M5 17H26V27H39Q47 20 74 24V33H46L33 31H5Z M10 17V26M15 17V26M20 17V26',
    Round: 'M40 8A17 17 0 1 0 40.1 8Z',
    Hex: 'M25 16L40 8L55 16V34L40 42L25 34Z',
    Flat: 'M11 19H69Q76 25 69 31H11Q4 25 11 19Z',
    Oval: 'M40 11A30 14 0 1 0 40.1 11Z',
    Cylinder: 'M15 10H65Q79 25 65 40H15Q1 25 15 10Z M15 10Q29 25 15 40',
    Barrel:
      'M15 14Q40 2 65 14Q77 25 65 36Q40 48 15 36Q3 25 15 14Z M15 14Q27 25 15 36',
    'Rounded triangle': 'M32 9Q40 1 48 9L65 31Q70 42 55 42H25Q10 42 15 31Z',
    'Palm swell':
      'M9 15C34 16 47 0 69 13Q79 25 69 37C47 50 34 34 9 35Q2 25 9 15Z',
    Hourglass: 'M11 9Q40 24 69 9Q79 25 69 41Q40 26 11 41Q1 25 11 9Z',
    Anatomical: 'M9 16Q26 16 37 7Q50 1 69 14Q78 25 69 36Q52 44 9 36Z',
    'Slip-on': 'M8 8H57V19H8Z M8 31H57V42H8Z M77 25H29M35 20L29 25L35 30',
    'Split shells': 'M8 5H72V16H8Z M8 34H72V45H8Z M19 25H61',
    GripCore: 'M5 8H42V18H5Z M5 32H42V42H5Z M29 21H65V15H73V35H65V29H29Z',
    'Flexible jacket': 'M8 6H72V15H8Z M8 35H72V44H8Z M12 18H68V32H12Z',
    'M3 clamshell':
      'M8 9H72V22H8Z M8 28H72V41H8Z M20 5V44M60 5V44 M16 5H24 M56 5H64',
    Slit: 'M59 21A19 19 0 1 0 59 29H48A9 9 0 1 1 48 21Z',
    'Band channels': 'M7 13H73V37H7Z M16 11H22V39H16Z M58 11H64V39H58Z',
  };
  return (
    '<svg class="sketch" aria-hidden="true" viewBox="0 0 80 50"><path d="' +
    (paths[k] || paths.Cylinder) +
    '" stroke="currentColor" stroke-linejoin="round" stroke-width="2.2" fill="currentColor" fill-opacity=".12"/></svg>'
  );
}
export function cards(k, value, options) {
  return (
    '<div class="tiles">' +
    options
      .map(
        (v, i) =>
          '<button type=button data-pick="' +
          k +
          '" data-v="' +
          v +
          '" aria-pressed="' +
          (v === value) +
          '">' +
          picture(v) +
          '<span>' +
          v +
          '</span></button>',
      )
      .join('') +
    '</div>'
  );
}
export function overhang(parts) {
  let area = 0;
  for (let { v, f } of parts)
    for (let i = 0; i < f.length; i += 3) {
      let a = f[i] * 3,
        b = f[i + 1] * 3,
        c = f[i + 2] * 3;
      if (Math.max(v[a + 2], v[b + 2], v[c + 2]) < 0.2) continue;
      let u = v[b] - v[a],
        w = v[b + 1] - v[a + 1],
        t = v[b + 2] - v[a + 2],
        r = v[c] - v[a],
        s = v[c + 1] - v[a + 1],
        q = v[c + 2] - v[a + 2],
        z = u * s - w * r;
      if (z < -Math.hypot(w * q - t * s, t * r - u * q)) area -= z / 2;
    }
  return area;
}
