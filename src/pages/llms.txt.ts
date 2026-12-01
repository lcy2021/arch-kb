import type { APIRoute } from 'astro';
import { llmsIndex } from './_llms';

// llms.txt:给 AI 的站点目录(约定格式)。英文版见 /en/llms.txt
export const GET: APIRoute = ({ site }) => llmsIndex('zh', site);
