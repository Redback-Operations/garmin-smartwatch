# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Shared layout, styles and page states (WEB-19)

Every page uses the same frame, colours and states. Please build on these
instead of adding new colours or one-off styles.

- **Layout:** `src/components/AppLayout.tsx` draws the header, the main
  navigation (the current page is highlighted) and the page width. Add a new
  page to `NAV_ITEMS` in `src/utils/navigation.ts` and to the routes in
  `src/App.tsx`.
- **Colours and sizes:** `src/index.css` defines shared variables such as
  `--color-text`, `--color-muted`, `--color-line`, `--color-surface`,
  `--color-accent`, `--color-danger` and `--radius`. They switch automatically
  for dark mode, so use them instead of fixed colours.
- **Green means "cadence in zone"**, as on the watch. Use `--color-zone` and
  `--color-zone-soft` only for the cadence zone; buttons, links and the
  highlighted navigation use the neutral `--color-accent`.
- **Shared classes:** `.btn`, `.btn-primary`, `.card` and `.muted`.
- **Page states:** `src/components/PageState.tsx` has `LoadingState`,
  `ErrorState`, `EmptyState` and `NotFoundState`. Use them for loading, failed,
  empty and missing data so every page reads the same.
- **Errors and loading:** each route in `src/App.tsx` is wrapped in an error
  boundary (`src/components/ErrorBoundary.tsx`) and loads on demand with the
  shared loading state, so a broken page shows a message, not a blank screen.
- **Checked at:** laptop (1440 px and 1280 px wide) and tablet (1024 px and
  768 px wide), in light and dark mode.

## Upload page

The `/upload` page lets a coach enter a runner ID and select a `.fit` activity
file. It currently confirms the file and runner are ready; file transfer is not
available until an upload service is connected.
