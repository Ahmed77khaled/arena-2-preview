# X-IDS — Independent comparison previews

The approved presentation remains in the original repository on `main`. This separate Pages repository builds the review branches without merging or changing their source.

| Version | Live URL | Source branch |
| --- | --- | --- |
| Main / approved | [Main](https://ahmed77khaled.github.io/arena-2/) | [main](https://github.com/Ahmed77khaled/arena-2/tree/main) |
| ChatGPT | [ChatGPT](https://ahmed77khaled.github.io/arena-2-preview/) | [chatgpt/phase-08-decision-tree-polish](https://github.com/Ahmed77khaled/arena-2/tree/chatgpt/phase-08-decision-tree-polish) |
| Arena | [Arena](https://ahmed77khaled.github.io/arena-2-preview/arena/) | [arena/slide13-review](https://github.com/Ahmed77khaled/arena-2/tree/arena/slide13-review) |
| Instinct | [Instinct](https://ahmed77khaled.github.io/arena-2-preview/instinct/) | [instinct](https://github.com/Ahmed77khaled/arena-2/tree/instinct) | 
| Readability pilot (03 and 05) | [Readability](https://ahmed77khaled.github.io/arena-2-preview/readability/) | [chatgpt/readability-review](https://github.com/Ahmed77khaled/arena-2/tree/chatgpt/readability-review) |
| Arena Refined (01–13) | [Arena Refined](https://ahmed77khaled.github.io/arena-2-preview/arena-refined/) | [arena/readability-review](https://github.com/Ahmed77khaled/arena-2/tree/arena/readability-review) |

Each build is isolated; the existing ChatGPT URL is retained. Vite uses relative asset paths. The deployment assembles the builds at the root, `/arena/`, `/instinct/`, `/readability/`, and `/arena-refined/`. Each path includes a `source-commit.txt` recording its built commit.

Use End on desktop to reach the last implemented slide (13), or swipe in landscape on mobile.

To refresh all previews after source changes, run **Deploy X-IDS Preview** from [Actions](https://github.com/Ahmed77khaled/arena-2-preview/actions). The workflow installs dependencies, runs each production build, runs direct tests for the Arena and Instinct alternatives, and publishes the combined Pages artifact. A failed build/test prevents publishing.

No merge into the original repository's `main` is needed.

Approved: Slides 03 and 05 readability pilot is now included in the ChatGPT review branch (`c42afa8`). Other slide designs and competition branches remain unchanged.

Full checkpoint: ChatGPT branch now includes the complete slide 01–13 readability pass (`169b473`). The `/readability/` path retains the approved 03/05 pilot for comparison. No Slide 14 or change to Arena/Instinct/main.

Latest ChatGPT preview: `8a77ffe` — removed only the two requested captions on slides 05 and 06.

Latest ChatGPT preview: `8ba2ffb` — approved plain-language System Architecture subtitle.

Latest ChatGPT preview: `d801bb9` — Slide 11 concluding text organized below the diagram.

Latest ChatGPT preview: `c6a03a8` — Slide 12 illustrative result shifted up/right, question position unchanged.

Latest ChatGPT preview: `0cee637` — align branches callout and size the second condition to its content.

Arena Refined added at `46550f0`; separate build and URL, no changes to the presentation source branches.

Opening checkpoint S01-05–08: ChatGPT `be60476`, Arena Refined `5370dd5`. Removed Slide 01 playback controls, counter and replay; retained keyboard fullscreen and touch navigation. Opening gate regression tests run in both builds.

Opening checkpoint S01-09–11: ChatGPT `f4ddbbf`, Arena Refined `702f934`. Adjusted only the title gap after the hyphen, removed the duplicate upper brand on Slide 01, and retained the original shield and animation.

Opening checkpoint S01-12–14: ChatGPT `f3e47cd`, Arena Refined `0d8db94`. Larger supervisor name, improved academic-credit font and higher-contrast opening typography; all other slides and shield unchanged.

Opening checkpoint S01-15–17: ChatGPT `9cb388e`, Arena Refined `2349f89`. Removed figure caption, kept waiting corner labels hidden, and made original timed phase labels visible on landscape phones. Final corner labels remain unchanged pending approval.

Slide 02 portrait reconstruction checkpoint: the ChatGPT preview source includes the new portrait-only scanner, local WebP asset mapping, and preloading (`eb7a7af`). The five final team photos are pending. Until provided, missing assets use anonymous silhouettes. This push requests a fresh preview build; deployment and tests must succeed before it is live.

Slide 02 photo checkpoint: four original transparent WebP portraits added to the ChatGPT source branch (`e743b9d`); Member 04 remains a placeholder until the fifth photo is supplied. Rebuild preview to publish the new assets.

Arena Refined S02 checkpoint: synchronized all nine file blobs from Arena's approved patch (`d27e8c6`) in source commit `6b6fe948bdfe29e5b0d97cb3d964f2b2084f1207`. Rebuild independent preview routes.

Portrait refresh: Amr Yasser approved crop in ChatGPT `8a65ee2` and Arena Refined `2086e52`. Rebuild previews.

Portrait refresh: approved Amr Hossam close crop in ChatGPT `293545d` and Arena Refined `fe6f5cd`. Rebuild previews.

ChatGPT preview: S01-B V3 Academic Supervision at `7fe3ea6`; rebuild independent previews.

S01-B V3: rerun preview CI with revised opening-gate assertions and supervision tests (`bee0a63`).

ChatGPT S02 preview: aligned short display names and responsibility labels (`d4b2757`).

ChatGPT S02: corrected short names Ahmed Elfalah, Amr Elrefaiy and Amr Elmowafy (`dfae299`).

ChatGPT S02: approved presentation topics under short names (`073ea26`).

ChatGPT S02: names-only card review; presentation topics retained (`dfeb824`).

ChatGPT S02: restored approved presentation topic labels (`0414079`).

Projector Phase 01 typography: ChatGPT `8df5536`, Arena Refined `86eff23`; future slide acceptance standard retained in both branches.

Projector Phase 01-B Group A: ChatGPT `68b01c1`, Arena Refined `923405a`; expanded opening and team layouts, ChatGPT supervision handoff updated.

Projector Phase 01-B Group B: ChatGPT `ce79017`, Arena Refined `7bd220b`; expanded S03–S06 layouts with shared geometry preserved.

Projector Phase 01-B Group C: ChatGPT `a362fe1`, Arena Refined `da6315b`; expanded S07–S10 layouts, feature legend and fixed count column.

Projector Phase 01-B Group D: ChatGPT `ccca9aa`, Arena Refined `8228896`; model card and explanatory layouts expanded. All four layout groups implemented, visual QA pending.

Projector Phase 02 Colors & Contrast: ChatGPT `ee5f173`, Arena Refined `9318539`; shared high-contrast palette and calmer card surfaces. Layout/timing retained.

Projector Phase 03 Charts & Diagrams: ChatGPT `d55edca`, Arena Refined `18ba8d3`; thicker semantic strokes, chart bars/ring and clearer axes; original values, routes and timings retained.

Projector Phase 04 Animation Optimization: ChatGPT `af9bc2e`, Arena Refined `a8128b2`; shared 1.5x logical motion clock, synchronized counters and opening, manual navigation retained.

Projector Phase 05 Display Modes: ChatGPT `21d27b4`, Arena Refined `414cc44`; P switches persistent projector/cinematic visual modes without resetting slide state.

S08 presenter adjustment: ChatGPT `253e1ab`, Arena Refined `8bed5d6`. Duplicate removal counter now runs for 1.8s real time, then conflict removal and final equation. Prior browser QA is for Phase 05.

S05 visual review follow-up: ChatGPT `1d93b56`, Arena Refined `787cfb2`; five bounded objective cards and real gutters aligned with existing SVG centers. S08 timing retained. S11 footer and Arena S13 narration proximity identified for further review; no S14 changes.

Final visual follow-up S02/S09/S11/S13: ChatGPT `9010e71`, Arena Refined `681aa50`. Portrait slots enlarged, donut counter inherits intended large size, ML summary clears footer, Arena RF narration and pill geometry improved. S05/S08 fixes retained; S14 not started.

S03/S04 calm teaching motion: ChatGPT `71f5fcb`, Arena Refined `a9660de`; teaching CSS animations and Problem counters run at 0.75x rather than 1.5x, preserving transitions, network and other slide timings. S14 remains untouched.

S03 scan completion: ChatGPT `265f5f9`, Arena Refined `9802757`; one out-and-back sweep with fade-out and SCAN COMPLETE status, replays on re-entry, no infinite beam. S04 calm motion retained, S14 untouched.

Approved S03 directional soft beam: ChatGPT `192a6a8`, Arena Refined `8e3e1ae`. Thin bright core, mirrored soft directional trail, feathered ends and scan-region clipping; one forward/reverse pass with completion state. Existing timing retained; S14 untouched.

S05 ↔ S06 morph smoothness: ChatGPT `0d1c7f0`, Arena Refined `111a03a`. Dedicated 1.87-second settling window, no competing layer zoom/surge, staged architecture reveals, scoped animation event handling. Prior scan and other slide changes retained; S14 untouched.

Approved redesign Phase A: ChatGPT `36411b7`, Arena Refined `6d94112`. S06 nine-step numbered pipeline, three layers, semantic objectives handoff without stretched connectors; S08 independent progressive connectors follow destination cards, unchanged row-count timing. S05 layout, S09/S11/S12/S13 and S14 remain untouched in this phase.

Approved Phase B: ChatGPT `fabcd1a`, Arena Refined `8c79c2f`. S09 distinct X/excluded/y cards, original nine-group donut, class node in target card. S11 explicit prepare/split, train models, evaluate stages and independent test branch; original data retained. Other slides unchanged.

Approved Phase B micro-polish: ChatGPT `d2bc413`, Arena Refined `d08efb9`. S05/S06 build 11.1% longer, same handoff; S04 attack count centered and slightly enlarged; S09 mobile footer clearance corrected. No changes to S12–24.

C12-02 — enlarged Decision Tree nodes and structural labels: ChatGPT `0befd47`, Arena Refined `7825854`. C12-01 geometry, route and timing preserved. Existing CI runs qa/testModelLayout.cjs in both current variants.

C12-03 — separate Decision Tree Advantages (left) and Limitations (right) into matched-width columns: ChatGPT `60c9a35`, Arena Refined `a01d574`. Original copy and diagram timing preserved. Existing CI runs the updated model-layout tests.

C12-04 — user feedback: centred tree, lowered comparison panels, two-line Decision Nodes label, removed definition and baseline-role paragraphs. ChatGPT `c09ac18`, Arena Refined `b789fa2`. Preserved node radii and logical timings.

C12-05 — authorized mobile landscape-only closing question clearance: ChatGPT `598bab6`, Arena Refined `279cc38`. Desktop styling, tree, result, timings unchanged. Rebuild and run browser regression before acceptance.

C13-01 — enlarged five Random Forest canopies within existing vote columns: ChatGPT `c3dfad2`, Arena Refined `2c80f76`. Preserve variant-specific design, illustrative votes, timing and explanatory text; S12 unchanged.

C13-02 — concise Random Forest teaching copy, preserving geometry, votes, timing and handoff: ChatGPT `c6b5ccb`, Arena Refined `da966bb`.

C13-02 corrected: keep concise X-IDS role; ChatGPT `2279ba9`, Arena Refined `d2b41bd`. Original teaching-point test retained.

C13-03 — matched left/right comparison panels and aligned forest/votes: ChatGPT `d7c9e23`, Arena Refined `7921612`.

C13-03 correction — Arena teaching rail clearance: ChatGPT `d7c9e23` unchanged, Arena `bce88e6`.

C13-04 — show final class and count after all five tally segments: ChatGPT `7f661e8`, Arena `645f690`; layout and handoff unchanged.

C13-05 — clarify sequential boosting handoff without implementing S14: ChatGPT `db83ae2`, Arena `3aca355`.

D1-F01 — mobile landscape S11 summary clearance and held-out route registration; ChatGPT `d4a5394`, Arena `cd77d8b`. Desktop, content and timing unchanged.

S13 user-requested static explanation removal + D1-F02 mobile S10 readability: ChatGPT `8ee2ab2`, Arena `9a2dfd0`. Retain comparison cards, vote animation, question and chart data.

User visual revision: remove shared top-left X-IDS / RESEARCH SYSTEMS wordmark, recenter S13 forest and votes, enlarge comparison cards. ChatGPT `e431247`, Arena `8f31c7d`. Opening identity retained.

Retry after updating historical opening test to approved global wordmark removal: ChatGPT `2d16802`, Arena `d11fbd6`. No source design change from previous trigger.

D2 documentation-based correction — roster, flow definition, enhanced dataset, feature preparation and neutral cleaned-data outcome. ChatGPT `ef7e58a`, Arena `b12f6aa`. Notebook-dependent implementation verification deferred.

D2 retry: align historical team-display test with the documented roster. ChatGPT `6af166c`, Arena `b12f6aa`.

User refinement — short display names, centered S05/S09 takeaway, one-second S05/S06 handoff, reposition S12/S13 comparison cards. ChatGPT `c586212`, Arena `73e95c9`.

Retry latest user refinements with exact one-second morph timing guard: ChatGPT `ead8fcb`, Arena `9b66356`.

Arena S05 mobile footer clearance correction; ChatGPT `ead8fcb` unchanged, Arena `adaf9a0`. Actual architecture handoff measured 976/990ms in previous QA.

S14 ChatGPT only — XGBoost sequential additive-score scene `51cba42`; Arena Refined remains `adaf9a0` pending independent Arena implementation. Browser acceptance pending.

S14 ChatGPT mobile role-strip clearance correction `809a823`; Arena unchanged.

S14 ChatGPT progressive error correction redesign `11aceb2`: open sequential tree diagram, animated additive score indicator; Arena remains independent. Targeted browser QA required.

Arena S14 exact bundle import `b7a68d0`; ChatGPT unchanged `11aceb2`. Include Arena S14 static tests; browser QA pending.

ChatGPT S14 From Error to Detection story pass `47642e3`; Arena source unchanged pending combined correction and story implementation. Browser verification tracked separately.

ChatGPT S14 audience simplification `dfcf894`: three short story beats, reduced copy, preserved score animation and accessibility. Arena independent revision pending.

S14 ChatGPT desktop training label clearance correction `ec6c663`; scoped retry pending.

Arena S14 final refinement imported with exact original four-commit history: `aed5415`. ChatGPT remains `ec6c663`. Browser review is required before approval.

Arena S14 exact targeted correction `11ffeb5` imported; deploy and browser acceptance tracked separately. ChatGPT unchanged `ec6c663`.

ChatGPT S14 synchronized tree-to-score composition `f2a0998` following approved visual concept. Arena unchanged `11ffeb5`.

ChatGPT S14: exact Codex mobile footer correction `fb0f51b` independently verified (6/6 browser, 68/68 code). Arena unchanged.
