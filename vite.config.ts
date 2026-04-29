import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const projectRoot = fileURLToPath(new URL('./', import.meta.url));
const editorRoot = fileURLToPath(new URL('./src/editor', import.meta.url));
const outputDir = fileURLToPath(new URL('./build/editor', import.meta.url));

export default defineConfig(({ command }) => ({
    root: command === 'serve' ? editorRoot : projectRoot,
    plugins: [react()],
    resolve: {
        alias: {
            '@editor': fileURLToPath(new URL('./src/editor', import.meta.url)),
            '@components': fileURLToPath(new URL('./src/editor/components', import.meta.url)),
            '@stores': fileURLToPath(new URL('./src/editor/stores', import.meta.url)),
            '@utils': fileURLToPath(new URL('./src/editor/utils', import.meta.url)),
        },
    },
    server: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
        open: false,
    },
    preview: {
        host: '127.0.0.1',
        port: 4173,
        strictPort: true,
    },
    build: {
        outDir: outputDir,
        emptyOutDir: true,
        sourcemap: true,
        cssCodeSplit: false,
        lib: {
            entry: fileURLToPath(new URL('./src/editor/main.tsx', import.meta.url)),
            name: 'PageMeisterEditor',
            formats: ['iife'],
            fileName: () => 'index.js',
        },
        rollupOptions: {
            output: {
                assetFileNames: (assetInfo) => {
                    if (assetInfo.name?.endsWith('.css')) {
                        return 'index.css';
                    }

                    return 'assets/[name]-[hash][extname]';
                },
            },
        },
    },
}));