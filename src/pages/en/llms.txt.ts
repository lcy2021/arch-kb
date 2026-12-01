import type { APIRoute } from 'astro';
import { llmsIndex } from '../_llms';

export const GET: APIRoute = ({ site }) => llmsIndex('en', site);
