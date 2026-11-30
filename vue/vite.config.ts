/* §vue0 (2026-11-30) · Booking v2 → Vue, Phase 0 (plan: "Booking v2 → Vue Migration Plan" doc)
   Builds vue/src/main.ts into ONE classic script, allotment_v2/js/vue/booking-vue.js (IIFE, global `laVue`).
   Classic on purpose: the page is ~1,000 classic <script> tags sharing one global scope; a module script would
   run after them all and break the load order (allotment_v2/js/README.md).
   The output is not committed (.gitignore): Railway's `npm run build:deploy` runs this build, then
   tools/build-assets.mjs, which stamps ?v= on the tag and minifies it with the rest. */
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: here('.'),
  plugins: [vue()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    __VUE_OPTIONS_API__: 'false',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  build: {
    outDir: here('../allotment_v2/js/vue'),
    emptyOutDir: true,
    target: 'es2019',
    sourcemap: false,
    // one file, no CSS file: components reuse allotment_v2/css (01-base.css + skins) and carry no <style> of their own
    cssCodeSplit: false,
    lib: {
      entry: here('src/main.ts'),
      name: 'laVue',
      formats: ['iife'],
      fileName: () => 'booking-vue.js',
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
  },
});
