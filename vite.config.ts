import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const isVercel = process.env.VERCEL === '1';

async function loadAdapter() {
	if (isVercel) {
		const { default: adapterVercel } = await import('@sveltejs/adapter-vercel');
		return adapterVercel({ runtime: 'nodejs22.x' });
	}
	const { default: adapterNode } = await import('@sveltejs/adapter-node');
	return adapterNode({ out: 'build', precompress: false, environment: 'node' });
}

export default defineConfig(async () => ({
	resolve: {
		alias: {
			$lib: path.resolve('src/lib'),
			$components: path.resolve('src/lib/components'),
			$server: path.resolve('src/lib/server'),
			$schemas: path.resolve('src/lib/schemas'),
			$utils: path.resolve('src/lib/utils')
		}
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: await loadAdapter()
		})
	],
	server: {
		port: 5173,
		host: true
	}
}));
