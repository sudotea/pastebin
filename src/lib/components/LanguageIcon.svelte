<script lang="ts" module>
	import type { LanguageId } from '#lib/languages.ts';

	const languageIcons: Record<LanguageId, string> = {
		txt: 'vscode-icons:file-type-text',
		img: 'vscode-icons:file-type-image',
		html: 'vscode-icons:file-type-html',
		css: 'vscode-icons:file-type-css',
		js: 'vscode-icons:file-type-js-official',
		ts: 'vscode-icons:file-type-typescript-official',
		jsx: 'vscode-icons:file-type-reactjs',
		tsx: 'vscode-icons:file-type-reactts',
		java: 'vscode-icons:file-type-java',
		kt: 'vscode-icons:file-type-kotlin',
		groovy: 'vscode-icons:file-type-groovy',
		scala: 'vscode-icons:file-type-scala',
		cs: 'vscode-icons:file-type-csharp',
		php: 'vscode-icons:file-type-php',
		py: 'vscode-icons:file-type-python',
		rb: 'vscode-icons:file-type-ruby',
		perl: 'vscode-icons:file-type-perl',
		lua: 'vscode-icons:file-type-lua',
		r: 'vscode-icons:file-type-r',
		julia: 'vscode-icons:file-type-julia',
		c: 'vscode-icons:file-type-c',
		cpp: 'vscode-icons:file-type-cpp',
		objc: 'vscode-icons:file-type-objectivec',
		go: 'vscode-icons:file-type-go',
		rust: 'vscode-icons:file-type-rust',
		swift: 'vscode-icons:file-type-swift',
		dart: 'vscode-icons:file-type-dartlang',
		hs: 'vscode-icons:file-type-haskell',
		clj: 'vscode-icons:file-type-clojure',
		sh: 'vscode-icons:file-type-shell',
		ps1: 'vscode-icons:file-type-powershell',
		sass: 'vscode-icons:file-type-sass',
		less: 'vscode-icons:file-type-less',
		md: 'vscode-icons:file-type-markdown',
		tex: 'vscode-icons:file-type-tex',
		typ: 'vscode-icons:file-type-typst',
		json: 'vscode-icons:file-type-json',
		yaml: 'vscode-icons:file-type-yaml',
		toml: 'vscode-icons:file-type-toml',
		ini: 'vscode-icons:file-type-ini',
		xml: 'vscode-icons:file-type-xml',
		sql: 'vscode-icons:file-type-sql',
		graphql: 'vscode-icons:file-type-graphql',
		proto: 'vscode-icons:file-type-protobuf',
		docker: 'vscode-icons:file-type-docker',
		nginx: 'vscode-icons:file-type-nginx',
		cmake: 'vscode-icons:file-type-cmake',
		diff: 'vscode-icons:file-type-diff',
		vue: 'vscode-icons:file-type-vue',
		svelte: 'vscode-icons:file-type-svelte',
		ang: 'vscode-icons:file-type-angular'
	};
</script>

<script lang="ts">
	import Iconify from '@iconify/svelte';

	let { languageId, size = 16 }: { languageId: LanguageId; size?: number } = $props();
</script>

<span
	class="inline-flex shrink-0 items-center justify-center"
	style:width="{size}px"
	style:height="{size}px"
	aria-hidden="true"
>
	<Iconify icon={languageIcons[languageId]} width={size} height={size} />
</span>
