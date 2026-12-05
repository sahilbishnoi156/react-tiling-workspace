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

Releases are maintainer-managed. The publish workflow runs when a stable `vX.Y.Z` tag is pushed and requires the tag to match the version in `package.json`. It type-checks, tests, builds the demo, and publishes to npm. Configure npm Trusted Publishing before creating a release tag.

To notify a separate product-site repository after publishing, configure the `PRODUCTS_REPOSITORY` Actions variable and `PRODUCTS_REPOSITORY_DISPATCH_TOKEN` secret in this repository. The receiving repository must handle the `npm-package-published` event and create its own dependency-update pull request.
