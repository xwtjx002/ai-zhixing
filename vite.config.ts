import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 相对 base：同一份构建产物既能挂在 https://<user>.github.io/<repo>/，
// 也能挂在自定义域名或用户主页根路径，无需为仓库名重新构建。
// 如需强制绝对路径，构建时设置 VITE_BASE=/<repo>/ 即可覆盖。
export default defineConfig({
  base: process.env.VITE_BASE || './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
  },
});