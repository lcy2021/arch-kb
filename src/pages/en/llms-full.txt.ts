import type { APIRoute } from 'astro';
import { llmsFull } from '../_llms';

export const GET: APIRoute = ({ site }) => llmsFull('en', site);
