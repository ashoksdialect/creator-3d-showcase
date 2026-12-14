# Creator 3D Showcase (`@aria.vance`)

Interactive WebGL + Three.js 3D website for an Instagram creator and visual director, featuring a scroll-driven and click-triggered transition from smartphone lockscreen → Instagram app tap ripple → live profile reveal → exploded 3D spatial KPI cards & media kit.

## Highlights

- **4-Act 3D Choreography:** Lockscreen glance → tactile IG icon tap & 3D shockwave → live `@aria.vance` profile on a `1024×2218` dynamic OLED canvas → spatial breakout of follower pills and clickable editorial cards → full creator media kit.
- **360° Inspect Mode:** Toggle **Inspect 3D** to freely orbit around the brushed-titanium chassis, rear sapphire triple-lens camera island, and spatial cards.
- **Easy Customization:** Edit [src/data/creator.js](src/data/creator.js) and replace assets in `public/assets/` to tailor for any creator.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & GitHub Pages

`npm run build` outputs the static site into `docs/` with relative `./` paths for direct GitHub Pages hosting (`main` branch → `/docs`).
