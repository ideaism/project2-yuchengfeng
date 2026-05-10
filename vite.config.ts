import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// If deploying to GitHub Pages under https://<user>.github.io/<repo>/, set
// VITE_BASE=/<repo>/ at build time (e.g. `VITE_BASE=/the-glitching-archive/ npm run build`).
// For a user/org page (https://<user>.github.io/) leave VITE_BASE unset.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    // Expose the dev server on the LAN so phones can reach it. Camera APIs
    // require a secure context, so phone testing via plain http://<lan-ip>
    // will NOT get camera permission — for that, deploy to GitHub Pages
    // (HTTPS) and test there, or run a local HTTPS proxy.
    host: true,
  },
});
