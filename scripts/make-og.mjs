// 生成社交分享图 public/og.png(1200×630):node scripts/make-og.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const logo = readFileSync(new URL('../src/assets/logo.svg', import.meta.url), 'utf8')
	.replace(/<svg[^>]*>/, '<svg x="90" y="150" width="240" height="240" viewBox="0 0 128 128">');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
	<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1535"/><stop offset="1" stop-color="#050816"/></linearGradient>
	<linearGradient id="ac" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="url(#bg)"/>
<rect x="0" y="618" width="1200" height="12" fill="url(#ac)"/>
${logo}
<g font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif">
	<text x="380" y="250" font-size="76" font-weight="700" fill="#ffffff">AI 工程底座</text>
	<text x="380" y="330" font-size="34" fill="#a5b4d4">让 AI 写出稳定、安全、可维护的代码</text>
	<text x="380" y="410" font-size="28" fill="#22d3ee">选模板 · 对比组件优缺点 · 一键生成提示词</text>
	<text x="380" y="520" font-size="26" fill="#7b8bb2">www.cycontent.top</text>
</g>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(new URL('../public/og.png', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
console.log('ok');
