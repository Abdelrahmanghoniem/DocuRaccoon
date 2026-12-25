# Liquid background

Approved 2026-12-25. Changes the look in `2026-12-25-plain-and-fast-design.md`; everything else there still holds.

## Why

The flat green looked plain and the pages had too much empty space. The first screen should make an impression without
getting in the way of what it says.

## What changes

- The dark parts go from deep green to a very dark blue-green.
- Glossy blobs in teal, cyan, blue and violet drift, stretch and merge behind the first screen, the closing section and
  the side of the log in and sign up pages. They stay clear of the text.
- Coral still means "these two disagree" and nothing else, so no blob is pink, red or orange.
- The sections of the home page stand closer together, and the light ones get soft, still color shapes.
- Results pages stay plain.

## Rules

- The blobs are decoration: hidden from screen readers, never clickable, never needed to understand the page.
- They stop when they are off screen or the tab is hidden. With reduced motion they are one still picture.
- Without WebGL, or on a device that would draw it in software, a still CSS gradient takes their place.
- The drawing code loads after the page, so the text never waits for it.

## Approaches

1. **OGL and our own shader (chosen).** Small, and the blobs really melt together. We own the shader.
2. Three.js with React Three Fiber and drei. Ready-made blobs, but a much heavier download.
3. Paper Shaders. Quick to add, but flatter than the picture we aim for.
4. CSS and SVG. Lightest, but not glossy.
