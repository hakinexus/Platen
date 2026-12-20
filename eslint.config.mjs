import { defineConfig, globalIgnores } from 'eslint/config';
import next from 'eslint-config-next';

export default defineConfig([
  ...next,
  {
    rules: {
      // Allow standard React hydration/async effect patterns with eslint-plugin-react-hooks v7
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'public/**',
    'node_modules/**',
    'next-env.d.ts',
  ]),
]);

