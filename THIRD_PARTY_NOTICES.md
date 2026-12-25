# Third-party notices

Parts of the interface come from these libraries. The copied files are in `src/vendor`, and each one names its source, the
version it came from and what we changed.

| Library | What we use | Where it shows | Source | License |
|---|---|---|---|---|
| EvilCharts | Bar chart | Accuracy page | [legions-developer/evilcharts](https://github.com/legions-developer/evilcharts) at 4c2dd7c | MIT |
| BoardUI | Meter | Accuracy numbers, "How often do you agree?" | [BoardUI/boardui](https://github.com/BoardUI/boardui) at 8190cb4 | MIT |
| libraries.dev | `border-beam` 1.4.1, `thinking-orbs` 0.3.2 (npm) | Example on the home page, running checks | [libraries.dev](https://libraries.dev) | MIT |
| Transitions.dev | Tabs sliding, Number pop-in, Error state shake, Menu dropdown | Home page, accuracy numbers, login, account menu | [transitions.dev](https://transitions.dev) at fbd2aee | Its own, see below |
| OGL | WebGL drawing, `ogl` 1.0.11 (npm) | Liquid shapes on the home, log in and sign up pages | [oframe/ogl](https://github.com/oframe/ogl) | Unlicense |
| affectUI | Progress tracker, Skeleton | Running checks, loading lists | [flohoeller/affectui](https://github.com/flohoeller/affectui) at 7d3bca6 | MIT |
| beUI | Copy button, Text morph | Fix list | [starc007/ui-components](https://github.com/starc007/ui-components) at 11c8d54 | MIT |
| Bencho | Motion of the one-time code | Login code | [cabralorenzo/bencho](https://github.com/cabralorenzo/bencho) at 53e336c | MIT |

Transitions.dev may be used and changed in personal and commercial products. It may not be offered again as a library of
its own, so do not take `src/vendor/transitions-dev` out of this project to publish it as one.

## MIT License

- EvilCharts: Copyright (c) 2026 Gurbinder
- BoardUI: Copyright (c) 2026 Mertcan Dundar Esmergul (BoardUI)
- border-beam: Copyright (c) 2026 Jakub Antalik
- thinking-orbs: Copyright (c) 2026 Jakub Antalik
- affectUI: Copyright (c) 2026 Florian Höller (adfects)
- beUI: Copyright (c) 2026 Saurabh Chauhan
- Bencho: Copyright (c) 2026 Lorenzo Cabra

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
