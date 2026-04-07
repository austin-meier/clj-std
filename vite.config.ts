import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    dts({ include: ['src'], outDir: 'dist', rollupTypes: true }),
  ],
  build: {
    lib: {
      entry: {
        'clj-std': resolve(__dirname, 'src/index.ts'),
        string: resolve(__dirname, 'src/string.ts'),
        set: resolve(__dirname, 'src/set.ts'),
      },
      formats: ['es'],
      name: 'clj',
    },
    rollupOptions: {
      output: {
        globals: {},
      },
    },
    sourcemap: true,
    minify: false,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    globals: true,
  },
})
