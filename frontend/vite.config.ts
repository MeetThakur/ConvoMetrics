import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const pyodideVersion: string = JSON.parse(readFileSync(new URL('./node_modules/pyodide/package.json', import.meta.url), 'utf8')).version;

/** Writes sw.js with this build's file list, so the app can open offline (see scripts/sw-template.js). */
function serviceWorker(): Plugin {
  return {
    name: 'convometrics-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle)
        .filter((name) => name.startsWith('assets/'))
        .sort()
        .map((name) => `/${name}`);
      const precache = ['/', ...files];
      const build = createHash('sha256').update(precache.join('\n')).digest('hex').slice(0, 12);
      const source = readFileSync(new URL('./scripts/sw-template.js', import.meta.url), 'utf8')
        .replace('__BUILD__', build)
        .replace('__RUNTIME__', `pyodide-${pyodideVersion}`)
        .replace('__PRECACHE__', JSON.stringify(precache, null, 2));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  server: {
    port: 5173,
  },
  build: {
    // The chart sections are imported lazily (see App.tsx), so the chart library gets its own chunk
    // without the start page loading it. A large chunk is expected there.
    chunkSizeWarningLimit: 600,
  },
});
