# Sphere Lab · sphere-rd

An interactive simulator for reaction–diffusion systems and oscillating fields on a sphere. A spherical harmonic solver runs in the browser using WebGL 2 or a JavaScript CPU fallback. The interface uses Japanese when the browser's preferred language is Japanese and English otherwise. Use the header language button to switch at any time. The browser remembers your choice when local storage is available.

## Run locally

Open `index.html` directly or run `python3 -m http.server 8734 --bind 127.0.0.1` in this directory and open [Sphere Lab](http://127.0.0.1:8734/). No package installation is required.

All four models start at **Time 0** by default. **Snapshot** restores a saved intermediate state with the preset parameters and seed 123. It does not imply convergence. Select a preset in the same model to keep the selected start mode. Restart returns to time zero with the current parameters. Use **Restart with a new seed** to try another realization. The polar pair has a deterministic initial condition.

Drag the sphere to rotate it. Auto-rotation resumes at a fixed rate when you release it. Turn it off to hold the view. Arrow keys make small adjustments when the sphere has focus. Scroll to zoom. Save PNG exports the sphere.

**Surface relief** (GPU) displaces the visible mesh by up to 3%, 6% or 10% of its radius. The selected field drives the height. In phase view, height follows the real part so the phase wrap stays continuous. The solver still uses a sphere of fixed radius. Try [raised stripes](http://127.0.0.1:8734/?preset=bands&start=ready&relief=6).

At 1× the target is 60 simulation steps per second. Max adjusts the number of steps per animation frame to device speed. The counter reports steps, not frames. Model time is the step count multiplied by Δt.

## Models and presets

| Model | What to observe | Local examples |
| --- | --- | --- |
| Gray–Scott | V grows by consuming U. Vary the feed and removal rates to see spots split, rods grow and branches form. | [Growing rods](http://127.0.0.1:8734/?preset=rods), [irregular patterns](http://127.0.0.1:8734/?preset=chaos) |
| Brusselator | Compare stationary Turing patterns with rotating waves. Use the same oscillatory parameters with two different initial conditions. | [Stripes](http://127.0.0.1:8734/?preset=stripes&start=ready), [random spirals](http://127.0.0.1:8734/?preset=random-spirals), [polar pair](http://127.0.0.1:8734/?preset=spiral&start=ready) |
| Schnakenberg | The autocatalytic reaction 2U + V → 3U competes with feed and loss. See [Schnakenberg (1979)](https://doi.org/10.1016/0022-5193(79)90042-0). | [Spots](http://127.0.0.1:8734/?preset=schnakenberg), [fine spots](http://127.0.0.1:8734/?preset=fine-spots), [stripes](http://127.0.0.1:8734/?preset=bands), [waves](http://127.0.0.1:8734/?preset=waves) |
| Complex Ginzburg–Landau | Random real and imaginary fields develop vortices. Compare the phase winding with the amplitude minima. | [Multiple spirals](http://127.0.0.1:8734/?preset=cgl), [dense vortices](http://127.0.0.1:8734/?preset=cgl-dense) |

Preset links turn off auto-rotation. Append `&start=ready` to load the snapshot. Colors use fixed ranges per preset and field. Values outside the scale are clipped for display. Lighting and surface relief affect only the rendering.

### Watching stripes develop

For the Schnakenberg stripes, a = 0.01, b = 0.99, Dᵤ = 1, Dᵥ = 6.4 and R = 26. Some spots persist in early frames. With seed 123, the [10,000-step snapshot](http://127.0.0.1:8734/?preset=bands&start=ready) shows long curved bands at t = 600. Other seeds and observation times may show a mixture of spots and bands.

### Comparing spiral initial conditions

Both Brusselator spiral presets use a = 1, b = 2.6, Dᵤ = 1, Dᵥ = 0.2, R = 52 and Δt = 0.03.

- The polar pair starts with U = a + 0.3X and V = b/a + 0.3(Y/a − X), where X and Y are unit-sphere coordinates. The initial phase winds around the axis without a radial twist. The arms form as the fields evolve.
- The random preset adds independent uniform noise in [−0.2, 0.2] to the steady state (a, b/a). In the degree-84 CPU run with seed 123, the estimated core count fell from 148 at step 500 to 32 at step 6,000. It was still 32 at step 18,000. This observation does not establish the long-time limit.
- The counter estimates winding around the steady state on grid cells and polar caps. Noise, unresolved cores, and changes to a or b can make the estimate unreliable. A polar cap can contain multiple cores with cancelling charges.

### Other numerical observations

Gray–Scott presets I and II use F = 0.022 and 0.026 with k = 0.051. The patterns remained active for 12,000 steps in a finite run. Sensitivity to perturbations over this interval does not establish asymptotic chaos.

For CGL the equation is ∂ₜA = (1+iω)A + D(1+i c₁)ΔₛA − (1+i c₃)|A|²A. Each component starts with independent uniform noise in [−0.1, 0.1]. The live counter estimates positive and negative phase windings around A = 0, including the net winding in each polar cap. The default ω is twice the preset c₃. Its contribution rotates the phase by ωΔt per step without changing the amplitude.

## Origins and primary papers

### Gray–Scott

In 1983, P. Gray and S. K. Scott studied how autocatalysis in a stirred reactor at constant temperature could produce several stable concentrations under the same feed conditions. In 1993, J. E. Pearson simulated the reaction with diffusion on a plane and observed patterns including splitting spots.

- Gray & Scott (1983). [Autocatalytic reactions in the isothermal, continuous stirred tank reactor: Isolas and other forms of multistability](https://doi.org/10.1016/0009-2509%2883%2980132-8)
- Pearson (1993). [Complex Patterns in a Simple System](https://doi.org/10.1126/science.261.5118.189)

### Brusselator

In 1968, I. Prigogine and R. Lefever studied how a uniform chemical system exchanging matter with its surroundings could lose stability and develop order in space or time. One of their reaction schemes later became known as the Brusselator.

- Prigogine & Lefever (1968). [Symmetry Breaking Instabilities in Dissipative Systems. II](https://doi.org/10.1063/1.1668896)

### Schnakenberg

In 1979, J. Schnakenberg asked how few reactions a two-component chemical system needs to sustain oscillations. This simulation adds diffusion to one such reaction scheme to explore patterns on a sphere.

- Schnakenberg (1979). [Simple chemical reaction systems with limit cycle behaviour](https://doi.org/10.1016/0022-5193%2879%2990042-0)

### Complex Ginzburg–Landau

The complex Ginzburg–Landau equation has several roots. In 1971, K. Stewartson and J. T. Stuart studied how wave amplitudes evolve near an instability in flow between parallel plates. In the 1970s, Y. Kuramoto and T. Tsuzuki used complex amplitudes to investigate chemical oscillations and persistent concentration waves.

- Stewartson & Stuart (1971). [A non-linear instability theory for a wave system in plane Poiseuille flow](https://doi.org/10.1017/S0022112071001733)
- Kuramoto & Tsuzuki (1975). [On the Formation of Dissipative Structures in Reaction-Diffusion Systems](https://doi.org/10.1143/PTP.54.687)
- Kuramoto & Tsuzuki (1976). [Persistent Propagation of Concentration Waves in Dissipative Media Far from Thermal Equilibrium](https://doi.org/10.1143/PTP.55.356)

## How spherical harmonics work

Open [Methods](http://127.0.0.1:8734/?guide=1) and move the diffusion slider to compare real harmonics of degrees 2, 6 and 16. Each pattern keeps its shape under diffusion alone. Its amplitude falls by a factor of exp(−ℓ(ℓ+1)τ), where τ = Dt/R². Fine patterns fade faster. The degree-zero mode, which represents the average, stays constant. Reactions can regenerate fine structure and transfer amplitude between modes.

## Solver and checks

Choose a maximum degree of 84, 128 (default) or 168 in the sidebar or via `?degree=168`. The two higher settings use a 256 × 512 grid with 16,641 or 28,561 real modes per field. Higher degrees cost more per step. Switching during a run preserves time and transfers shared harmonic coefficients. Lowering the degree discards finer modes. Snapshots were computed at degree 84. Select Time 0 for a full run at the chosen resolution. Random initial fields depend on grid size.

The default grid has 256 Gauss–Legendre latitudes and 512 equidistant longitudes. The spherical harmonic expansion keeps degrees 0 through 128, giving 16,641 real modes per field. A wave of order 128 has 128 periods around the equator (about 2.8° per cycle). This spectral limit does not guarantee accurate dynamics at that scale. Zoom affects rendering only. Each step advances the local reaction with explicit Euler and applies the exact diffusion multiplier exp(−Dℓ(ℓ+1)Δt/R²) to each degree ℓ. For CGL the coefficient is complex. This first-order splitting, spectral truncation and aliasing of cubic terms can introduce errors including small negative concentrations. Quantitative research requires resolution and time-step convergence tests.

When WebGL 2 and EXT_color_buffer_float are available, startup compares two single-precision GPU steps with double-precision CPU results across the four models at degree 84 or with a dispersive CGL case at higher degrees. A maximum absolute difference of 1e−4 or more triggers the CPU fallback. This is a short consistency check only.

The GPU uses a two-stage Fourier transform in longitude and a Legendre transform in latitude. Max playback adapts the batch size using a one-pixel synchronization read. Full field reads for diagnostics occur about once a second. Open `benchmark.html` locally to measure CGL solver throughput without rendering and compare all four models against the CPU at each degree. Use `benchmark.html?check` for a short rendering and field integrity check at both start modes for every preset and degree. Use `benchmark.html?long` to run each preset from time zero at degree 128 through its snapshot step count.

| Command | Purpose |
| --- | --- |
| `node test.cjs` | Test harmonic decay, rotation, snapshots, localization and CGL phase advance. |
| `node prepare.cjs` | Regenerate all snapshots in preset order with 16-bit storage per field. Supply numeric indices to rebuild selected snapshots. |
| `node core-distance.cjs` | Start two Brusselator cores 120° apart and track their separation. |
| `node dynamics.cjs` | Measure phase winding and Gray–Scott perturbation growth. |
| `node chaos-check.cjs .022 .051` | Estimate area crossing V = 0.19 in both directions every 200 steps. |
| `node cgl-check.cjs` | Estimate CGL vortex counts after 1,200 steps, including polar caps. |

## Build

Run `node test.cjs && node build.cjs` to copy the browser files into `dist/`. Vercel uses this command and output directory. Local development scripts and benchmarks are excluded from the site.

## 日本語

球面上で4種類のモデルを計算するシミュレーターです。ブラウザの優先言語が日本語なら日本語で表示します。「時刻 0」で初期状態から、「計算済み」で保存した途中の状態から観察できます。Brusselator の「スパイラル（乱数）」と「スパイラル（両極）」は同じパラメータで初期条件だけが異なります。自動回転をオフにすると球を固定して波の動きを観察できます。

## License

[MIT License](LICENSE) · Copyright © 2026 dueyama
