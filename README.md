# Maven in Behavior Website

Welcome to the Maven in Behavior website repository. This project contains the public-facing website built with Angular and deployed with Firebase Hosting.

## Table of Contents

- [Project Overview](#project-overview)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Available Commands](#available-commands)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [CI/CD Pipeline](#cicd-pipeline)
- [Deployment](#deployment)
- [Updating Angular](#updating-angular)
- [Troubleshooting](#troubleshooting)

## Project Overview

This is a single-page Angular application for Maven in Behavior. The site presents:

- Services and programs
- Insurance information
- Team profiles
- Contact and location details

## Technology Stack

- Framework: Angular 22
- Language: TypeScript 6
- Styling: SCSS + UIKit classes
- Hosting: Firebase Hosting
- Build Tool: Angular CLI 22
- Testing: Vitest in headless Chromium (Playwright)
- Linting: ESLint with Angular ESLint
- Formatting/Hooks: Prettier + Husky pre-commit hook

## Prerequisites

Before starting, install:

- Node.js 24.15 or later (CI uses the latest 24.x)
- npm 11+
- Git

Check versions:

```bash
node --version
npm --version
git --version
```

## Getting Started

### 1) Install dependencies

```bash
npm ci
npx playwright install --only-shell chromium # browser for the unit tests
```

### 2) Start development server

```bash
npm start
```

App runs at `http://localhost:4200`.

## Available Commands

### Development

| Command        | Description                                 |
| -------------- | ------------------------------------------- |
| `npm start`    | Start dev server on `http://localhost:4200` |
| `npm run lint` | Run ESLint checks                           |

### Build

| Command              | Description                        |
| -------------------- | ---------------------------------- |
| `npm run build`      | Build app output to `dist/web`     |
| `npm run build:prod` | Production build with optimization |

### Test

| Command    | Description                         |
| ---------- | ----------------------------------- |
| `npm test` | Run unit tests in headless Chromium |

### Formatting

| Command                 | Description                                   |
| ----------------------- | --------------------------------------------- |
| `npm run pretty:staged` | Format staged files (used by pre-commit hook) |

## Project Structure

```text
maven-in-behavior-web/
├── src/
│   ├── app/
│   │   ├── app.component.ts
│   │   ├── app.component.html
│   │   ├── app.component.scss
│   │   ├── app.module.ts
│   │   └── app-routing.module.ts
│   ├── assets/
│   │   ├── css/
│   │   ├── img/
│   │   └── favicon/
│   ├── environments/
│   │   ├── environment.ts
│   │   └── environment.prod.ts
│   ├── index.html
│   ├── main.ts
│   ├── styles.scss
│   └── polyfills.ts
├── angular.json
├── package.json
├── tsconfig.json
├── firebase.json
└── README.md
```

## Development Workflow

1. Create a feature branch.
2. Run `npm start` and make your changes.
3. Run `npm run lint` and `npm test` before opening a PR.
4. Commit normally; Husky runs formatting + lint checks on pre-commit.

## CI/CD Pipeline

GitHub Actions workflow is defined in `.github/workflows/node.js.yml`.

- Triggered on pushes and pull requests to `main`
- Uses Node.js 24.x
- Runs clean install (`npm ci`), build, and tests
- Deploys to Firebase Hosting on `main` after successful build/test job

## Deployment

- Firebase Hosting config is in `firebase.json`
- Production artifacts are generated at `dist/web`
- Live deployment is handled by GitHub Actions using `FirebaseExtended/action-hosting-deploy`

## Updating Angular

Angular packages must be updated together. For a major version, use `ng update` so its migrations run. Dependabot groups the smaller updates and skips Angular majors.

## Troubleshooting

- If dependencies fail to install, check the Node.js version, then remove `node_modules` and run `npm ci`.
- If the tests can't find a browser, run `npx playwright install --only-shell chromium`.
- If lint fails unexpectedly after dependency upgrades, run `npm install` and re-run `npm run lint`.

## Brand refresh and owner editor

The `feature/maven-brand-refresh` branch brings the latest Maven website design into native Angular templates and forms. It includes the brand-guide colors, logo and embedded font subsets, a website content snapshot and the staff profiles/photos already present in this public repository, and individual staff/service/insurance editing. Staff photos display in a fixed 5:7 portrait frame (3 columns on desktop, 2 on tablet, 1 on phones) with live previews and face-position controls. **Staff photo guideline:** portrait, 5:7 shape, at least 618 × 864 px (the size of the current photos), head and shoulders on a plain background. Photos in other shapes are cropped around the face position. The two decorative circles, the “Small steps” section, “Thoughtful support,” and the “Discover how we can help” link remain removed.

### Firebase setup before enabling production editing

The public site displays `src/assets/website-content.json` immediately and checks Firestore for newer content. Owner edits use the `website/content` document and uploaded images use Storage under `staff-photos/`. Transactions preserve unrelated items when saving.

1. In the existing Firebase project `maveninbehavior-6c5a6`, enable **Authentication → Google** and add the production/preview domains to authorized domains.
2. Enable Firestore and Storage. Review `firestore.rules` and `storage.rules` alongside any existing project rules before deploying. These rule files grant access only to the website document and staff photos; do not overwrite unrelated project rules without merging them.
3. Deploy the reviewed rules with `firebase deploy --only firestore:rules,storage`. The Hosting workflow does not automatically deploy these rules. The Storage rules read the Firestore editors list, so on the first deploy the CLI asks to let Storage read Firestore; accept it (or grant it in the Firebase console under Storage → Rules).
4. Build with `npm run build:prod`. Add each editor in the Firebase console, without scripts: open **Firestore Database → Start collection / `editors` → Add document**, set the **Document ID** to the editor's Google email in lowercase (for example `owner@example.com`), and save it with no fields. Delete the document to remove access; it takes effect on the next save. Open `/cms`, click **Edit website**, and sign in with that verified Google account. The public homepage does not display editor controls. Both the interface and the Firebase rules check the list. Signed-in users can read only their own entry, the website cannot change the list, and account email addresses are not embedded in source. Accounts with the older `{ websiteEditor: true }` custom claim keep working.
5. The first saved edit creates the Firestore document from the bundled snapshot. Later visits use saved Firestore content when available.

Removing a photo removes it from its profile. Uploaded Storage objects remain available for recovery and may be cleaned up separately in Firebase. Font assets are the subsets embedded in the supplied brand guide; use properly licensed full webfonts if broader character coverage is required.

This branch does not merge or deploy the Firebase production site automatically. Run `npm ci` and `npm start` to preview locally. Merging to `main` uses the existing Firebase Hosting deployment workflow. Firebase configuration and deployed-rule verification remain required before production editing can be accepted.

Private-site staff profiles and photos have not been copied into this public branch. Migrating those additional profiles requires explicit approval to publish them in the public repository.
