# Contributing

Thanks for your interest in improving `react-tiling-workspace`. For large changes, open an issue first to discuss the behavior and scope. Bug reports should include reproduction steps and the expected result.

## Development setup

```bash
npm ci
npm ci --prefix demo
npm run dev
```

The playground imports the library from `src/`, so source changes appear without building or publishing the package. `dist/` is generated and ignored; don't commit it.

## Checks

Run these before opening a pull request:

```bash
npm run lint
npm test
npm run demo:build
```

- `npm run lint` type-checks the library and demo.
- `npm test` builds the package and runs the test suite.
- `npm run demo:build` checks the production demo build.

For behavior changes, add focused tests under `tests/`. For UI changes, check desktop and mobile layouts in the playground and include a screenshot or short recording in the pull request when useful.

## Pull requests

- Keep each pull request focused on one change.
- Explain the problem, the behavior changed, and how you verified it.
- Update the README when a public API, package entry point, or consumer setup changes.
- Follow the existing TypeScript patterns and formatting.

## Releases

Releases are maintainer-managed. See [RELEASING.md](./RELEASING.md) for versioning, npm publishing, GitHub Releases, and optional product-site notifications.
