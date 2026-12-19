# Kanban Board

![CI](https://github.com/avexxrage/kanban-board/actions/workflows/ci.yml/badge.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-f7df1e)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-brightgreen)
![License](https://img.shields.io/badge/license-MIT-green)

A Kanban board built with **vanilla JavaScript ES modules**, no framework and no build step. Each module has one job, which keeps the logic testable without a browser.

**Live demo:** https://avexxrage.github.io/kanban-board/

## Features

- Three columns (To do, In progress, Done) with drag and drop between and within columns
- Keyboard support: focus a card and press ← / → to move it between columns
- Priorities (low, medium, high) with color coding
- Live search and priority filter
- Progress bar with the share of cards that are done
- Saved in `localStorage`, with defensive loading that ignores corrupt data
- Safe rendering: user input is written with `textContent`, so it can never inject HTML
- Responsive layout and visible focus styles
- 22 tests with Vitest + jsdom, ESLint, and CI that deploys to GitHub Pages

## Architecture

```text
src/
├── index.html
├── css/styles.css
└── js/
    ├── store.js     # pure state: add, update, move, remove, filter, stats, subscribe
    ├── storage.js   # localStorage adapter with validation
    ├── render.js    # turns state into DOM nodes
    └── app.js       # entry point: wires store, storage, rendering and events
tests/
├── store.test.js    # state transitions and validation
├── storage.test.js  # persistence and corrupt-data handling
└── app.test.js      # end-to-end DOM tests on the real index.html
```

Data flows one way: user events call the store, the store notifies its subscribers, and the subscriber saves to storage and re-renders. Because `store.js` has no DOM code, the business rules can be unit tested on their own.

## Getting started

```bash
git clone https://github.com/avexxrage/kanban-board.git
cd kanban-board
npm install
npm start        # serves src/ on http://localhost:3000
```

Any static server works, since there is no build step. ES modules need to be served over HTTP, so opening `index.html` directly from disk will not work.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm start` | Serve the app locally |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Lint with ESLint |

## Roadmap

- Editable cards (double click to edit)
- Custom columns
- Export and import the board as JSON

## License

MIT
