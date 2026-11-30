# Neon Steps coverage

On Node 24, run `npm ci --prefix tools/coverage --ignore-scripts`, then
`npm run coverage`. The report includes all four authored browser modules
(camera controller, tracker, game, motion). The runner checks the shipped
JavaScript against the pinned TypeScript compiler and reports lines and
branches without imposing a percentage gate.

The PR report uses local DOM, audio, motion, and video stand-ins. A test-only
loader joins only the controller's exact pinned MediaPipe import to a local
contract double. It checks what the app does with tracks, detector results,
and cleanup, not real MediaPipe inference, model accuracy, or physical
camera/sensor behavior. No models, network, or devices are used by the tests.
The original CI and static Pages deployment are unchanged.
