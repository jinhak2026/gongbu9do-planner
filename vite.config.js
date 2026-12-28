import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ base: './', define: { __BUILD__: JSON.stringify(Date.now().toString(36)) }, plugins: [react()] });
