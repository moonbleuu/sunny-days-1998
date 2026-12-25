import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const dream = process.argv.includes('--dream');
const filename = dream ? '云朵来信-梦幻版-双击打开.html' : '晴时有你-双击打开.html';
// GitHub Pages 入口：主页面 index.html，梦幻版 dream.html
const pageName = dream ? 'dream.html' : 'index.html';
const output = await build({
  absWorkingDir: root,
  entryPoints: [dream ? 'dream-preview.tsx' : 'preview.tsx'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  alias: { 'qoder/canvas': fileURLToPath(new URL('canvas-bridge.ts', import.meta.url)) },
  define: { 'process.env.NODE_ENV': '"production"' },
  target: ['chrome100', 'edge100', 'firefox100', 'safari15.4'],
  legalComments: 'none',
});
const javascript = output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="${dream ? '#29263e' : '#f8f3e8'}">
<meta name="description" content="${dream ? '云朵来信。漂浮在云端的梦幻立体小家：玫瑰暮光、薄雾听雨、星河夜色，柔光、樱花与不急着醒来的梦。' : '晴时有你 · 1998。一个可旋转参观的温馨复古小家：晴天、听雨、夜晚，泡茶、唱片与阳台上的猫。'}">
<link rel="icon" href="data:,">
<title>${dream ? '云朵来信 | 云上的梦幻小家' : '晴时有你 · 1998 | 一间温馨的小家'}</title>
<style>html,body{margin:0;background:${dream ? '#29263e' : '#f6f0e4'}}body{min-width:320px}button,input{font:inherit}#root{min-height:100vh}</style>
</head>
<body><div id="root"></div><script>${javascript}</script></body>
</html>`;
await writeFile(new URL(filename, import.meta.url), html, 'utf8');
await writeFile(new URL(pageName, import.meta.url), html, 'utf8');
console.log(`已生成：${filename}、${pageName}（无需联网，可直接打开）`);
