# Development and releases

## Local checks

Use Node.js 22. Install dependencies, run the tests, build the extension, and
package its contents with the manifest at the ZIP root:

```sh
npm ci
npm test
npm run build
python3 scripts/package-release.py browser-carve-test.zip
```

Load `dist/` as an unpacked extension for a browser check. The ZIP contains the
same files as `dist/` and can be unpacked for installation.

## Release

`package.json`, `manifest.json`, and the newest released `CHANGELOG.md` section
must name the same bare SemVer version, such as `0.2.1`. Before cutting a release,
move the relevant entries from `[Unreleased]` to that section. Every merged PR
since the prior tag needs its `#N` in the changelog or a reason in
`.changelog-exempt`. Run `bash scripts/release-gate.sh VERSION` to check this.

Create a draft GitHub release with the bare version as its tag, `main` as its
target, and the final notes in its body. The notes must have at least 40
characters. Review those notes before approving the workflow. The protected
`release-approval` environment needs at least one required reviewer; repository
administrators configure it.

Dispatch `release.yml` from `main` with the version. Its first job checks the
version, tag availability, changelog, draft, approval protection, tests, build,
and extension ZIP and userscript. After the environment reviewer approves, the workflow
rechecks the version and unchanged draft notes, creates the bare tag, attaches
the ZIP and userscript, and publishes that draft. If `main` moves before approval, dispatch
again so the checks cover the release commit. Never push a tag by hand: the
tag-push workflow reports that as an unauthorized release path.

The already published `0.2.0` release and tag stay as they are. The next version
is the first one cut by this workflow.
