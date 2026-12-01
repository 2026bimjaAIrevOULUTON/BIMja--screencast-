import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { launcherIcons } from './scripts/app-icons.mjs';

export default defineConfig({
    base: './',
    plugins: [react(), launcherIcons()],
    build: {
        outDir: 'docs',
        sourcemap: false,
        target: ['chrome87', 'edge88', 'firefox78', 'safari14']
    }
});
