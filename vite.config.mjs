import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: { input: ['index.html', 'examples/minimal.html', 'examples/chimney.html'] }
  },
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl'] }
})
