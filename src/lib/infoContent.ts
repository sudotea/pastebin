import type { IconName } from '#lib/components/Icon.svelte';
import { codeLanguages } from '#lib/languages.ts';

export const steps = [
	{ title: 'Paste', text: 'Drop in some code or text, or upload an image.' },
	{ title: 'Pick a language', text: `Choose from ${codeLanguages.length} languages for syntax highlighting.` },
	{ title: 'Save and share', text: 'You get a short link you can send to anyone.' }
];

export const features: { icon: IconName; title: string; text: string }[] = [
	{
		icon: 'code',
		title: `${codeLanguages.length} languages`,
		text: 'Syntax highlighting for JavaScript, Python, Go, Rust, SQL and more, plus a Markdown preview.'
	},
	{
		icon: 'image',
		title: 'Image sharing',
		text: 'Upload PNG, JPEG, GIF or WebP images, or paste one straight into the editor.'
	},
	{
		icon: 'copy',
		title: 'Copy and raw view',
		text: 'Copy the link or the code in one click, or open the plain text.'
	},
	{
		icon: 'list',
		title: 'Your own dashboard',
		text: 'Search, sort and clean up your bins, see view counts and manage API keys.'
	},
	{
		icon: 'shield',
		title: 'Account control',
		text: 'Reset a forgotten password, change your email and sign out devices you do not use.'
	},
	{
		icon: 'link',
		title: 'Line links',
		text: 'Click a line number to share a link that jumps straight to that line.'
	},
	{
		icon: 'lock',
		title: 'Private and password bins',
		text: 'Share by link, encrypt a bin with a password, or keep it just for yourself.'
	},
	{
		icon: 'flame',
		title: 'Expiring bins',
		text: 'Delete a bin after a set time, or the first time someone opens it.'
	},
	{
		icon: 'qr',
		title: 'Embeds and QR codes',
		text: 'Embed bins on other sites, or scan a QR code to open one on your phone.'
	},
	{
		icon: 'terminal',
		title: 'Simple API',
		text: 'Create and read bins from scripts with a small JSON API.'
	},
	{
		icon: 'user',
		title: 'Sign in your way',
		text: 'Use an email and password, or your company login if available.'
	},
	{
		icon: 'sun',
		title: 'Light and dark',
		text: 'Follows your system theme, or switch it yourself at any time.'
	}
];

export function buildFaq(maxImageSize: string) {
	return [
		{
			question: 'Who can see my bin?',
			answer:
				'By default, anyone who has the link. You can also protect a bin with a password or make it visible only to you. Password protected bins are encrypted, so not even site admins can read them without the password. Bins are never listed publicly and search engines are asked not to index them.'
		},
		{
			question: 'Do I need an account?',
			answer:
				'No. Anyone can create a bin, but bins made without an account cannot be changed and are deleted after one week. With an account you can keep, find, edit and delete your bins.'
		},
		{
			question: 'How long are bins kept?',
			answer:
				'Bins made without an account are deleted after one week. Bins made while signed in stay until you or a site admin delete them, unless you choose an expiry time or burn after reading.'
		},
		{
			question: 'I forgot my password. What now?',
			answer:
				'Use "Forgot password?" on the sign in page. If the site cannot send emails, ask a site admin for a one-time reset link.'
		},
		{
			question: 'What images can I upload?',
			answer: `PNG, JPEG, GIF and WebP images up to ${maxImageSize}. Other file types are refused.`
		},
		{
			question: 'Can I use it from my own scripts?',
			answer:
				'Yes. The API lets you create and read bins with a single request, and an API key from your dashboard makes the bins yours. See the API page for examples in cURL, JavaScript and Python.'
		}
	];
}
