# CSRG preview design direction

Purpose: a university theoretical cosmology group website, not a product landing page or a science demonstration gallery. Visitors should immediately recognize the group and find research interests, people, meetings, papers, resources, and contact information.

Direction: precise, quiet, research-led. The original calculated network and the observed Planck sky are the only large visual elements. Preserve the Planck experience at Join. No invented scientific ornament, duplicate figures, oversized model documentation, artificial numbered sequence, repeated cards, or forced symmetry.

Visual tokens: ink #141b20, reading surface #1c2022, paper #eae8df, muted #b9c1c2, link #b9d2db, accent #d4b28a (sparing, drawn from the warm side of the Planck image). Retain established Chinese display face Noto Serif TC for the group name and tagline only, IBM Plex Sans TC for headings, Noto Sans TC for reading, LXGW WenKai TC for an actual member quotation. Do not add new font families or infer browser-specific styling.

Composition: shared 1160px measure with fluid gutters; header and section edges consistent. The entire network projection is in the first screen, not clipped or repeated. Research uses unnumbered topic prose, member directory uses group labels and natural-height entries, meetings and publication titles use research-oriented layouts, resources use functional tabs. Do not enforce one section template. Continuous subtle charcoal background; CMB fades into it, not a framed card. Only genuine content groupings use separators. Existing content and section IDs remain unchanged.

Implementation: replace accumulated CSS overrides with one coherent stylesheet. Keep existing API, static data, and security/noindex settings. Preserve reduced-motion and keyboard navigation. Retain scroll entrance animations, reading progress, interaction feedback, Planck animation, network camera motion, and navigation active state. Respect reduced-motion and pause controls. Do not remove existing motion merely to simplify the design. Browser testing in Edge at desktop and mobile widths, not a claim of Safari verification.

References consulted:
- https://github.com/anthropics/skills/tree/main/skills/frontend-design
- https://github.com/samber/cc-skills/tree/main/skills/frontend-design-deslop

Design decisions above are project-specific adaptations, not imported templates. Third-party skill files are not installed or executed.

## Observatory revision
Compared three locally rendered prototypes against the previous site using real public data: dark observation, light editorial, and an enlarged title/network composition. Chose dark observation for continuity with Planck; adjusted the member directory and research activity into one desktop spread, keeping all section IDs and preserving the existing CMB and original calculated network. Mobile stacks sections in document order. No extra scientific graphics or model explanations.
Additional design references consulted in the preceding design study:
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- https://github.com/leonxlnx/taste-skill
- https://github.com/pbakaus/impeccable
- https://github.com/MengTo/Skills
- https://github.com/bergside/awesome-design-skills
These are references, not installed dependencies or imported templates.

Motion preference: preserve earlier motion effects alongside new animations. Keep scientific motion faithful to the underlying data; avoid using layout shifts or fabricated physical evolution as visual effects.

Mobile/evolution revision: expose the CMB below the join text on narrow screens. Replace the fixed-snapshot camera sweep with playback of 161 numerical field-evolution frames at a fixed projection. No additional scientific display blocks. Retain motion preferences and interactions.
