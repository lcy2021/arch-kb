// English overlay for src/data/builder.ts (keyed by layer.key / preset.key).
export const layers: Record<string, { name: string; desc: string }> = {
	stack: { name: 'Framework', desc: 'Backend language and framework, and how the UI is built (server-side rendering / separate frontend)' },
	api: { name: 'API', desc: 'The "window" that exposes functionality to the outside' },
	security: { name: 'Security', desc: 'Who can get in and what they can do' },
	app: { name: 'App structure', desc: 'How the code is organized' },
	middleware: { name: 'Supporting services', desc: 'Standalone components that share the load with the app' },
	data: { name: 'Data', desc: 'Where data lives and how to keep it from being lost or corrupted' },
	ops: { name: 'Release & operations', desc: 'Throughout the lifecycle: you can observe, test, and auto-check' },
};

export const presets: Record<string, { name: string; desc: string }> = {
	blog: { name: 'Personal site / portfolio', desc: 'Display only' },
	webapp: { name: 'Web app with login', desc: 'Auth + storage' },
	api: { name: 'Mini program / app backend', desc: 'Mobile APIs' },
	admin: { name: 'Internal admin system', desc: 'RBAC + audit' },
	shop: { name: 'E-commerce / orders', desc: 'Orders & payments' },
};
