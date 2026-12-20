# Design basis and priorities

## Evidence used

- [West Suffolk NHS paediatric occupational therapy, Mealtimes and Cutlery](https://www.wsh.nhs.uk/CMS-Documents/Services/paediatric-occupational-therapy-pre-school-resourc/k.-Mealtimes-and-Cutlery.pdf) describes built-up handles including foam. This motivated a low-cost tubing path. The clinical context of that resource does not define a universal fit.
- [Makers Making Change, Pen Ball](https://www.makersmakingchange.com/product/pen-ball/01tJR00000068zzYAA) and [Utensil Holder](https://www.makersmakingchange.com/product/utensil-holder/01tJR00000068zrYAA) demonstrate different approaches to writing and holding utensils. A sleeve still requires a grasp. Future co-design must include people who prefer a different retention method.
- [CCOHS, Hand Tool Ergonomics](https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.pdf) discusses task-dependent grip size and wrist alignment. Industrial handle recommendations cannot prescribe an adaptive writing grip. The 28, 32 and 36 mm trials are engineering choices for comparison.
- [Prusa, Modeling with 3D printing in mind](https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135) explains process-dependent tolerances. The 0.30 mm per-side default, 1.6 mm wall envelope and cartridge clearance series are trial settings. Calibrate each process.
- [Prusa, Food safe FDM printing](https://help.prusa3d.com/article/food-safe-fdm-printing_112313) describes hygiene concerns. This release limits utensil work to dry fit evaluation.
- [Manifold](https://github.com/elalish/manifold) supplies Boolean operations. The loft samples polar sections, joins adjacent rings and caps the ends. The object tool is subtracted from this solid. Browser geometry workers are discarded after each build to release native allocations.

## Status after 2.0.0-rc.1

Batches 1–8 are represented in this candidate. See Release.md for shipped workflows, Limitations.md for partial scope and Verification.md for test evidence. The release-candidate suffix remains pending real-world checks.

1. Stabilize with physical 3D printing, fit and release trials, co-design, assistive input, screen readers, timing tests and slicer-specific import checks. Improve hardware seat and global interference analysis. Revisit snap locks, replaceable pads and freeform profile stations using observed needs.
2. **1.5 candidate delivered** — next compare photo-derived profiles with gauge measurements across phones and lighting conditions.
3. **1.6 candidate delivered** — verify sheet allowances, cradle stability, translated instructions and slicer imports with field partners. Extend localization and add dimensioned exploded drawings and reusable printer presets.
4. **2.0 candidate delivered** — offline work orders, project history and FormCore exchange through native JSON. Next validate with two makerspaces, test recovery on shared devices and consider direct exchange support in both companion apps.
