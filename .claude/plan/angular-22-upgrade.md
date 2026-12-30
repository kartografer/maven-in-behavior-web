# Plan: Angular 22 Upgrade

- **Reviewed:** 2026-12-30
- **Status:** Steps 0–5 implemented 2026-12-30. Still to do: the manual CMS check. Step 4 needed no changes, since Firebase 13 already brought the audit to 0. Every step was trialled in a throwaway clone of `origin/main` (`010871c`).
- **Branch:** `chore/angular-22-upgrade` (from `main`)
- **Model:** [rg-foundations-web PR #101](https://github.com/kartografer/rg-foundations-web/pull/101) (Angular 20 → 22, merged)
- **Related:** follows [`angular-upgrade.md`](angular-upgrade.md) (Angular 21). This covers its "Later: Angular 22" and "Karma → Vitest" items.

## TL;DR

The blocker from November is gone: **`@angular/fire` 22.0.0 is stable**. The app can move from Angular 21 to 22 now, in one PR.

|                            | Now (`main`)                                 | After (measured in the trial)           |
| -------------------------- | -------------------------------------------- | --------------------------------------- |
| Angular                    | 21.2                                         | 22.3                                    |
| TypeScript                 | 5.9                                          | 6.0                                     |
| Firebase                   | 12                                           | 13                                      |
| Unit tests                 | Karma + Jasmine, 14/14                       | Vitest in headless Chromium, 14/14      |
| `npm audit`                | 44 (2 critical, 21 high, 20 moderate, 1 low) | **0**                                   |
| Prod initial JS (raw / gz) | 943 kB / 248 kB                              | 1.03 MB / 270 kB (budget warns at 2 MB) |

Angular 21 is supported until 2027-06, so this isn't an emergency. The security findings are the reason to do it soon.

## 1. What differs from rg-foundations

Copying PR #101 as is would break this repo in three places:

| Topic            | rg-foundations                    | Here                                                                                                                                                                                |
| ---------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Change detection | Switched to `OnPush` + one signal | `AppComponent` holds the whole CMS in plain mutable fields. Switching to `OnPush` alone **fails 4 of 14 tests**. Keep `Eager` (what `ng update` writes) and turn off the lint rule. |
| Vitest           | jsdom                             | Specs measure real layout ("Read more", photo focal point, `innerText`) and open a `<dialog>`. **5 of 14 fail in jsdom; 14 of 14 pass in Chromium.** Use Vitest browser mode.       |
| ESLint config    | Already flat config               | Uses `FlatCompat`. angular-eslint 22 can't load `plugin:@angular-eslint/recommended` that way, so **lint fails until the config is rewritten**. The pre-commit hook runs lint too.  |

Already done here, so not needed: Angular 20 → 21, `@if`/`@for`, `provideZoneChangeDetection()`, the esbuild builder and `skipLibCheck`.

## 2. Prerequisites

- **Node ≥ 24.15** (CLI 22 requires `^22.22.3 || ^24.15.0 || >=26`). The local default is 24.13.0, but 24.24.0 is already installed: `nvm use 24.24.0`. CI's `24.x` is fine.
- **Generate the lockfile with that Node's npm** (11.21.3 in the trial). Older npm 11.6 caused the `npm ci` failure in CI last time.
- **Pull `main` first.** Local `main` is 3 commits behind, including the staff reordering feature.

## 3. Execution steps

One commit per step. Each should pass build, test and lint.

### Step 0: Branch and baseline

```sh
nvm use 24.24.0
git checkout main && git pull --ff-only
git checkout -b chore/angular-22-upgrade
npm ci
```

### Step 1: Angular 22, AngularFire 22, angular-eslint 22

```sh
npx ng update @angular/core@22 @angular/cli@22 @angular/fire@22 @angular-eslint/schematics@22
npm install -D angular-eslint@^22 typescript-eslint@^8
```

They go in one command because their peer ranges only resolve together. It also moves TypeScript to 6.0 and `@types/node` to 26. Then, in the same commit (it doesn't build or lint without these):

1. **`tsconfig.json`:** remove `baseUrl`. TypeScript 6 rejects it (TS5101), and nothing here uses it.
2. **`tsconfig.app.json`, `tsconfig.spec.json`:** change the migration's `"strictTemplates": false` to `true`. Leaving it `false` fails with NG4003. No template changes were needed.
3. **`eslint.config.js`:** rewrite as flat config with `angular.configs.tsRecommended`, `angular.processInlineTemplates` and `angular.configs.templateRecommended`. Keep the two selector rules and `prefer-standalone: off`, and add `'@angular-eslint/prefer-on-push-component-change-detection': 'off'`.
4. **`app.component.ts`:** keep the `ChangeDetectionStrategy.Eager` that the migration adds. It preserves today's behavior.

Don't add rg-foundations' extra ESLint presets here; they weren't trialled and would mix style changes into the upgrade.

### Step 2: Karma → Vitest (browser mode)

```sh
npx ng update @angular/cli@22 --name migrate-karma-to-vitest
npx ng g @schematics/angular:refactor-jasmine-vitest --project web
npm uninstall karma karma-chrome-launcher karma-coverage karma-jasmine \
  karma-jasmine-html-reporter jasmine-core @types/jasmine istanbul-lib-instrument puppeteer
npm install -D @vitest/browser-playwright playwright
```

Then by hand:

1. **`src/test.ts`:** reduce to `import 'zone.js/testing'`. The builder now initializes TestBed.
2. **`tsconfig.json`:** remove `typeRoots`, or `vitest/globals` isn't found.
3. **`app.component.spec.ts`:** cast the generated mock: `as unknown as MockedObject<WebsiteContentService>`.
4. **`package.json`:** `"test": "ng test --watch=false --browsers=chromiumHeadless"`.
5. Delete `karma.conf.js` and the `jasmine-vitest-*.md` report the schematic creates.
6. **`.github/workflows/node.js.yml`:** before the test step, add `npx playwright install --with-deps --only-shell chromium`. Without it CI has no browser. Local machines need `npx playwright install --only-shell chromium` once.

### Step 3: Firebase 13

```sh
npm install firebase@^13.5.1
```

Clears the `@grpc/grpc-js` alerts, which had no fix in November. AngularFire 22 accepts Firebase 12 or 13. No source changes were needed.

### Step 4: Remaining security updates

```sh
npm audit fix      # no --force
npm audit          # expect 0
```

### Step 5: Docs and Dependabot

- **README:** it still says Angular 20. Update the versions, Node ≥ 24.15 and Vitest; remove `deploy:github`, which no longer exists; add the Playwright setup command.
- **`.github/dependabot.yml`:** copy from rg-foundations. It groups the `@angular/*` packages, whose single-package PRs fail `npm ci`, and skips Angular majors.

## 4. Validation

| Check         | Expected                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| Clean install | `rm -rf node_modules && npm ci`, no `--force` or `--legacy-peer-deps`                                            |
| Builds        | `npm run build` and `npm run build:prod` pass; `dist/web/index.html` exists (Firebase Hosting serves `dist/web`) |
| Tests / lint  | 14/14; no lint errors                                                                                            |
| Audit         | 0                                                                                                                |
| Bundle        | No `@grpc` or `protobufjs` code in `dist/web`                                                                    |
| Public site   | All sections load, "Read more" works, no console errors, no edit button outside `/cms`                           |
| **CMS**       | With an editor's Google account: sign in, edit text, upload a photo, reorder staff, save, sign out               |

**The CMS check must be done by a person, before merging.** The unit tests mock Firebase, so nothing automated covers sign-in, Firestore or Storage on Firebase 13. Merging to `main` deploys straight to the live site.

## 5. Risks and rollback

- **Firebase 13 (moderate):** the only part without automated coverage. It has its own commit, so it can be reverted alone; the `@grpc/grpc-js` alerts would then return.
- **Angular 22 (low):** builds and all tests pass with `Eager` preserving current behavior.
- **Vitest (low):** tests only, doesn't affect the deployed site.
- **After merge:** if the live site breaks, roll back to the previous release in the Firebase Hosting console, then revert the PR.

## 6. After merge

- Close Dependabot PRs #138–#142 if they don't close on their own.
- **Separate PR:** convert `AppComponent` to signals and `OnPush`, then re-enable the lint rule.
- **Not included:** TypeScript 7 (Angular 22 needs < 6.1), ESLint 10 and zone.js 0.16.
- npm warns about install scripts not covered by `allowScripts` (`esbuild`, `lmdb`, `@parcel/watcher` and others). It's only a warning today.

## 7. Decisions (by reviewer, 2026-12-30)

1. **Keep `Eager`** in this PR. Signals and `OnPush` go in a separate PR.
2. **Include Firebase 13.**
3. **The reviewer runs the manual CMS check** before merging.
