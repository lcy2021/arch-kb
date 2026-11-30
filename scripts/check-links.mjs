// 检查 src/data/docs-links.ts 里的链接是否可访问:node scripts/check-links.mjs
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/data/docs-links.ts', import.meta.url), 'utf8');
const items = [...src.matchAll(/^\t'([^']+)': '([^']+)'/gm)].map((m) => [m[1], m[2]]);
let bad = 0;
await Promise.all(
	items.map(async ([name, url]) => {
		try {
			const r = await fetch(url, {
				redirect: 'follow',
				signal: AbortSignal.timeout(20000),
				headers: { 'user-agent': 'Mozilla/5.0 link-check' },
			});
			if (r.status >= 400) {
				bad++;
				console.log(r.status, name, url);
			}
		} catch (e) {
			bad++;
			console.log('ERR', name, url, e.cause?.code ?? e.message);
		}
	}),
);
console.log(`${items.length} 条,失败 ${bad}`);
process.exit(bad ? 1 : 0);
