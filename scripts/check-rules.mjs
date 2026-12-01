// 校验 src/data/rules.ts 的 key 与 builder.ts 的 layers 一一对应(缺失或多余都报错)。
import { readFileSync } from 'node:fs';
const slugs = (f, re) => new Set([...readFileSync(f, 'utf8').matchAll(re)].map((m) => m[1]));
const layerSlugs = slugs('src/data/builder.ts', /'((?:api|architecture|blueprints|data|frontend|middleware|ops|performance|security)\/[a-z0-9-]+)'/g);
const ruleSlugs = slugs('src/data/rules.ts', /^\t'([a-z]+\/[a-z0-9-]+)':/gm);
const missing = [...layerSlugs].filter((s) => !ruleSlugs.has(s));
const extra = [...ruleSlugs].filter((s) => !layerSlugs.has(s));
if (missing.length || extra.length) { console.error('缺少规则:', missing, '\n多余规则:', extra); process.exit(1); }
console.log(`rules OK: ${ruleSlugs.size} 个模块`);
