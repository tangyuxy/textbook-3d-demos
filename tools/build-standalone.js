/* 把多文件页面打包成单文件（内联 css / three / core / modules），便于在线发布 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
const page = args[0];
if (!page) { console.error('usage: node build-standalone.js grade5.html'); process.exit(1); }

let html = fs.readFileSync(path.join(root, page), 'utf8');

html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, href) => {
  const css = fs.readFileSync(path.join(root, href), 'utf8');
  return '<style>\n' + css + '\n</style>';
});

// 去掉 CDN 兜底那段（单文件里 three 已内联）
html = html.replace(/\s*<script>if\(!window\.THREE\)[\s\S]*?<\/script>/, '');

html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  const js = fs.readFileSync(path.join(root, src), 'utf8');
  return '<script>\n' + js + '\n</script>';
});

// 顶栏「换年级」链接在单文件版里没有意义，隐去
html = html.replace(/<a class="back-link"[^>]*>[^<]*<\/a>/, '');

const out = page.replace(/\.html$/, '') + '_单文件版.html';
fs.writeFileSync(path.join(root, out), html, 'utf8');
console.log(out + '  ' + Buffer.byteLength(html) + ' bytes');
