import { defineConfig } from 'vite';

// Relative base so the build works from any folder or host.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
