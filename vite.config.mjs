import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: { input: ['index.html', 'examples/minimal.html', 'examples/chimney.html', 'examples/stack.html', 'examples/outdoor.html'] }
  },
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl'] }
})
