import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Reads ports from the shared root .env so everything is env-driven.
export default defineConfig(({ mode }) => {
  // Load env from the project root (one level up).
  const env = loadEnv(mode, process.cwd() + '/..', '');
  return {
    plugins: [react()],
    envDir: '../',
    server: {
      port: parseInt(env.FRONTEND_PORT || '5173', 10),
      host: true,
    },
  };
});
