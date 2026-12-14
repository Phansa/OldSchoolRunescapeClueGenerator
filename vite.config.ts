/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from https://phansa.github.io/OldSchoolRunescapeClueGenerator/
export default defineConfig({
  base: '/OldSchoolRunescapeClueGenerator/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.{js,mjs,ts}'],
  },
});
