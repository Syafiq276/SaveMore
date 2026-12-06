import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base path so the built dist/ folder works at root OR any cPanel subfolder
  base: './',
  plugins: [react(), tailwindcss()],
});
