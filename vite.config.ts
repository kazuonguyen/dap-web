import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['9d1e-14-186-3-66.ngrok-free.app'],
  },
  test: {
    environment: 'node',
  },
});
