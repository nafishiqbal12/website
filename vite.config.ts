import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import rehypeHighlight from 'rehype-highlight';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import { remarkReadingTime } from './scripts/remark-reading-time.mjs';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    mdx({
      // Without these, the front matter is printed at the top of each article.
      remarkPlugins: [remarkFrontmatter, remarkReadingTime, remarkMdxFrontmatter],
      rehypePlugins: [rehypeHighlight],
    }),
  ],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
