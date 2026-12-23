import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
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
