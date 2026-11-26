# iRide — Knowledge and Games

iRide offers an interactive 3D Engine Simulator and Traffic Endless Ride. Engine models, synthesized audio, game logic, images, and fonts are bundled with the web app.

## Run locally

Use Node 24 and pnpm 11.25.0.

1. Run `pnpm install --frozen-lockfile`.
2. Run `pnpm dev` and open http://127.0.0.1:3000.

The site runs without credentials, a database, or Docker.

## Verify changes

- `pnpm check` runs lint, TypeScript, unit tests, and a production build.
- `pnpm test:e2e` runs Playwright against that production build. Install Chromium and WebKit with `pnpm exec playwright install chromium webkit`.
