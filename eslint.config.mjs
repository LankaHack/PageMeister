import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sharedGlobals = {
    ...globals.browser,
    ...globals.node,
};

const testGlobals = {
    afterEach: 'readonly',
    beforeEach: 'readonly',
    describe: 'readonly',
    expect: 'readonly',
    it: 'readonly',
    test: 'readonly',
    vi: 'readonly',
};

export default tseslint.config(
    {
        ignores: ['build/**', 'node_modules/**', 'vendor/**'],
    },
    js.configs.recommended,
    {
        files: ['**/*.{js,mjs,cjs}'],
        languageOptions: {
            globals: sharedGlobals,
        },
    },
    ...tseslint.configs.recommended,
    {
        files: ['**/*.{ts,tsx,mts,cts}'],
        languageOptions: {
            globals: sharedGlobals,
        },
        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
        },
    },
    {
        files: ['tests/**/*.{ts,tsx}'],
        languageOptions: {
            globals: {
                ...sharedGlobals,
                ...testGlobals,
            },
        },
    }
);