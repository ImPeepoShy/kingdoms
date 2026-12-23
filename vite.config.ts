import { defineConfig } from 'vite';
import { eldholmApiPlugin } from './server/vite-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [eldholmApiPlugin()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/*.sqlite', '**/*.sqlite-*'] } },
  build: {
    // Keep the game engine separately cached when the game code changes.
    rolldownOptions: {
      input: ['index.html', 'farm.html'],
      output: {
        codeSplitting: {
          groups: [{ name: 'phaser', test: /[\\/]node_modules[\\/]phaser[\\/]/ }],
        },
      },
    },
  },
});
