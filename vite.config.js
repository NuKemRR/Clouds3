import { defineConfig } from 'vite';
import {glsl} from "three/tsl";

export default defineConfig({
    plugins: [glsl()],
    optimizeDeps: {
        // This forces Vite to pre-bundle Three.js into a single file
        // so the browser doesn't fetch 1000 individual modules.
        include: ['three'],
    },
    server: {
        // This can help if you are on a slow hard drive/Windows filesystem
        watch: {
            usePolling: true,
        },
    },
});