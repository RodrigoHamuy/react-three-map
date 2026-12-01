import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: './vitest.global.setup.ts',
    // R3F's CommonJS build would load three's CommonJS build next to the ES build the tests use
    alias: [{ find: /^@react-three\/fiber$/, replacement: '@react-three/fiber/dist/react-three-fiber.esm.js' }],
    deps: {
      inline: [/@react-three\/fiber/],
    },
  },
})
