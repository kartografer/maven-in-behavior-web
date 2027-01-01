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
- [Documentation](#documentation)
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

## Getting Started 🚀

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
├── docs/
│   ├── README.md
│   └── cms.md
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

## Documentation

Detailed guides are in the `docs/` directory, so this README stays short. The [documentation index](docs/README.md) lists every document with its description, audience, and created and last updated dates.

To add a document:

1. Create a Markdown file in `docs/` with a short lowercase name, using hyphens between words (for example `release-process.md`).
2. Add a row for it to the table in `docs/README.md`. Write dates as `YYYY-MM-DD`.

To update a document, edit its file and change its **Last updated** date in the index.

To rename or remove a document, update or delete its row in the index and fix any links to it.

Commit the index change together with the document. When a code change affects something a document describes, update the document in the same pull request.

## CI/CD Pipeline

GitHub Actions workflow is defined in `.github/workflows/node.js.yml`.

- Triggered on pushes and pull requests to `main`
- Uses Node.js 24.x
- Runs clean install (`npm ci`), build, and tests
- Deploys to Firebase Hosting on `main` after successful build/test job

## Deployment 🚀

- Firebase Hosting config is in `firebase.json`
- Production artifacts are generated at `dist/web`
- Live deployment is handled by GitHub Actions using `FirebaseExtended/action-hosting-deploy`

## Updating Angular

Angular packages must be updated together. For a major version, use `ng update` so its migrations run. Dependabot groups the smaller updates and skips Angular majors.

## Troubleshooting

- If dependencies fail to install, check the Node.js version, then remove `node_modules` and run `npm ci`.
- If the tests can't find a browser, run `npx playwright install --only-shell chromium`.
- If lint fails unexpectedly after dependency upgrades, run `npm install` and re-run `npm run lint`.

## Support

For questions or issues related to this repository, please contact the development team or open an issue in the repository.
