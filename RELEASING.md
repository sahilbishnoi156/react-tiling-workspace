# Releasing

This repository publishes `react-tiling-workspace` to npm through the [GitHub Actions workflow](./.github/workflows/publish.yml). A pushed stable tag (`vX.Y.Z`) starts the workflow; do not run `npm publish` locally.

## Before a release

1. Choose a version that has not already been published. Check npm:

   ```bash
   npm view react-tiling-workspace version
   ```

2. Update `version` in `package.json`. Keep the root version in `package-lock.json` in sync:

   ```bash
   npm install --package-lock-only
   ```

3. Confirm both files report the same version, and that the matching tag does not already exist:

   ```bash
   node -p "require('./package.json').version"
   node -p "require('./package-lock.json').version"
   git ls-remote --tags origin "refs/tags/vX.Y.Z"
   ```

   Replace `X.Y.Z` with the release version. No output from the tag check means the remote tag is absent.

4. Run the same checks as the release workflow:

   ```bash
   npm ci
   npm ci --prefix demo
   npm run lint
   npm test
   npm run demo:build
   npm pack --dry-run
   ```

5. Commit and push the release changes to `main`. Make sure the commit includes the version and lockfile updates.

Before relying on the workflow, configure npm Trusted Publishing for this repository and `publish.yml`. In npm package settings, the GitHub Actions publisher should use owner `sahilbishnoi156`, repository `react-tiling-workspace`, and workflow `publish.yml`. Leave the environment blank; this workflow does not use a GitHub environment.

## Publish the release

Choose **one** of these methods. Both create/push the `vX.Y.Z` tag, which starts the npm workflow.

### GitHub website

1. Open the repository's **Releases** page and choose **Draft a new release**.
2. Enter `vX.Y.Z` under **Choose a tag**, then choose **Create new tag on publish**.
3. Set the target to `main` and confirm it points to the release commit.
4. Give the release the same version as its title. Add notes or generate them, then publish the release.

This creates both a Git tag and a GitHub Release entry.

### GitHub CLI

From the repository, after pushing the release commit to `main`, run:

```bash
gh release create vX.Y.Z --target main --title "vX.Y.Z" --generate-notes
```

Replace both occurrences of `X.Y.Z` with the version in `package.json`. This creates the tag and release entry; do not also create or push the same tag separately.

### Tag only

To publish to npm without creating a GitHub Release page entry:

```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

This is enough to start the npm workflow. You can create a GitHub Release later using that existing tag.

## Verify the publish

Open the repository's **Actions** tab and check the run for **Publish package**. It verifies the tag matches `package.json`, type-checks, tests, builds the package and demo, and publishes to npm. Confirm the published version with:

```bash
npm view react-tiling-workspace version
```

A GitHub Release is optional for npm publishing. Pushing the tag is what triggers the workflow.

## Optional: notify a product-site repository

The publish workflow can send a `repository_dispatch` event to another repository after npm publish succeeds. Configure these in this repository's **Settings → Secrets and variables → Actions**:

- **Variable** `PRODUCTS_REPOSITORY`: target in `owner/repository` format.
- **Secret** `PRODUCTS_REPOSITORY_DISPATCH_TOKEN`: a fine-grained token with **Contents: read and write** access to the target repository.

The target repository must have a workflow listening for the `npm-package-published` `repository_dispatch` event. The event includes the package name and version; the receiving workflow is responsible for updating its dependency and opening a pull request. The publish workflow only sends the event—it does not create that pull request.

If `PRODUCTS_REPOSITORY` is unset, notification is skipped. If it is set without the token, the workflow fails its credentials check. Since notification runs after npm publish, a notification failure can make the Actions run fail even though the package is already published; check the npm version before attempting any release again.
