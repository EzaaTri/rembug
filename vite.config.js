import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import os from 'os';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

function getLanIp() {
    const interfaces = os.networkInterfaces();
    for (const nets of Object.values(interfaces)) {
        for (const net of nets ?? []) {
            if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
                return net.address;
            }
        }
    }
    return 'localhost';
}

const lanIp = getLanIp();

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            ssr: 'resources/js/ssr.jsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    server: {
        host: '0.0.0.0',
        cors: true,
        hmr: {
            host: lanIp,
        },
    },
    esbuild: {
        jsx: 'automatic',
    },
});