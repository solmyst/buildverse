# City performance

Open the engine panel with ~ and choose High to lock the graphics tier. Frame time p95 covers the last 120 rendered intervals. At 60 fps a frame has 16.7 ms. CPU time measures the game callback and excludes GPU completion and display latency.

## Repeat the three routes

Build with `npm run build`. Serve the exported `out` directory on port 3138. The benchmark uses an optional local Playwright installation and Chrome. Install the runner with `npm install --no-save --package-lock=false playwright`.

Run `node tests/city-performance.cjs`. Set CITY_URL to override the local URL including the #city fragment. Each run uses an isolated profile, unlocks the two suits there, selects High and checks the active mode. The viewport is 1280 × 720 at a 1.5 render ratio. The route samples are short, about two seconds of driving or swinging and three seconds of flight. The probe counts animation callbacks containing WebGL clears, so skipped callbacks do not inflate the result.

Run `UNCAP=1 node tests/city-performance.cjs` separately for a throughput diagnostic. This disables Chrome's frame limit and GPU vsync in that test process. It cannot establish how many frames the display presented.

## M1 Pro observations

Normal Chrome delivered 30 fps before and after. The blank page also received about 30 callbacks per second. Low Power Mode was enabled. With browser limits disabled the initial driving, flight and swing runs averaged 45.0, 46.0 and 42.7 fps. Removing the game's gate in a temporary diagnostic allowed much higher throughput but wasted work. The replacement keeps a 60 Hz deadline across late callbacks. Batches and animated joints also preserve shared vertices while retaining the same triangles, materials and shadows.

The first final unlocked run averaged 59.1, 58.5 and 60.1 fps respectively. The 95th percentile frame gaps were 24.2, 24.2 and 25.5 ms. Swinging had the longest CPU callback times. A steady visible 60 fps remains unverified.
