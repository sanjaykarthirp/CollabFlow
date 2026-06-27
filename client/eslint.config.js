import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // React 17+ JSX transform — explicit React import is not required
      'no-unused-vars': ['warn', {
        varsIgnorePattern: '^React$',
        argsIgnorePattern: '^_',
        ignoreRestSiblings: true,
      }],

      // exhaustive-deps is a best-practice warning, not a blocking error
      'react-hooks/exhaustive-deps': 'warn',

      // Context/provider files legitimately export both hook + provider together
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],

      // Calling setState inside useEffect is standard React — disable the strict plugin rule
      // (react-hooks v5 introduces set-state-in-effect but it has many false positives)
      'react-hooks/set-state-in-effect': 'off',

      // Preserve original error chain (already fixed in WorkspaceContext)
      'react-hooks/rules-of-hooks': 'error',
    },
  },
])
