import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

function inlineEntryCss(): Plugin {
  return {
    name: 'blue-card-inline-entry-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const bundle = context.bundle;
        if (!bundle) return html;

        const entryCss = Object.values(bundle).find(
          (output) =>
            output.type === 'asset' &&
            /^assets\/index-[\w-]+\.css$/.test(output.fileName),
        );
        if (!entryCss || entryCss.type !== 'asset') return html;

        const css = typeof entryCss.source === 'string'
          ? entryCss.source
          : Buffer.from(entryCss.source).toString();
        const escapedCss = css.replace(/<\/style/gi, '<\\/style');
        const escapedFileName = entryCss.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const linkPattern = new RegExp(
          `\\s*<link\\s+rel="stylesheet"[^>]*href="/${escapedFileName}"[^>]*>`,
        );
        const inlineHtml = html.replace(
          linkPattern,
          `\n    <style data-blue-card-entry>${escapedCss}</style>`,
        );

        if (inlineHtml !== html) delete bundle[entryCss.fileName];
        return inlineHtml;
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), inlineEntryCss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
