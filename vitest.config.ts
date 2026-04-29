import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '@editor': fileURLToPath(new URL('./src/editor', import.meta.url)),
            '@components': fileURLToPath(new URL('./src/editor/components', import.meta.url)),
            '@stores': fileURLToPath(new URL('./src/editor/stores', import.meta.url)),
            '@utils': fileURLToPath(new URL('./src/editor/utils', import.meta.url)),
        },
    },
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: ['./tests/frontend/setup.ts'],
        include: ['tests/frontend/**/*.test.{ts,tsx}'],
        restoreMocks: true,
    },
});