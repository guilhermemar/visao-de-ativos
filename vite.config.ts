import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const projectDirectory = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(projectDirectory, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const modulePath = id.split('/node_modules/')[1]
          if (!modulePath) return
          const packageName = modulePath.startsWith('@') ? modulePath.split('/').slice(0, 2).join('/') : modulePath.split('/')[0]
          if (packageName.startsWith('@radix-ui/')) return 'radix-ui'
          if (packageName === 'recharts' || packageName.startsWith('d3-') || packageName === 'victory-vendor') return 'charts'
          if (['react', 'react-dom', 'scheduler'].includes(packageName)) return 'react-runtime'
          if (packageName === 'lucide-react') return 'icons'
          if (packageName === 'ajv' || packageName === 'ajv-formats') return 'validation'
          return 'vendor'
        },
      },
    },
  },
})
