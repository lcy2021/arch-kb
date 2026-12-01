import type { APIRoute } from 'astro';
import { llmsFull } from './_llms';

// llms-full.txt:全站内容的纯文本版,AI 一次读取即可。英文版见 /en/llms-full.txt
export const GET: APIRoute = ({ site }) => llmsFull('zh', site);
