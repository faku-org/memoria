import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { annotate } from '@wefaber/annotate'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import { memoryGraph } from './scripts/vite-plugin-memory-graph.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [annotate(), tailwindcss(), react(), memoryGraph()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
  },
})
