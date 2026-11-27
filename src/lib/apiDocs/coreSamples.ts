import type { CodeSample } from '../highlight.ts';
import { exampleBinId } from './shared.ts';

export function createBinSamples(origin: string): CodeSample[] {
	const body = { name: 'hello', language: 'js', content: "console.log('Hello!')" };
	return [
		{
			label: 'cURL',
			language: 'bash',
			code: `curl -X POST ${origin}/api/bins \\
  -H "Authorization: Bearer $THEBIN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(body)}'`
		},
		{
			label: 'JavaScript',
			language: 'javascript',
			code: `const response = await fetch('${origin}/api/bins', {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.THEBIN_API_KEY}\`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'hello',
    language: 'js',
    content: "console.log('Hello!')",
    expiry: '1w'
  })
});

const bin = await response.json();
console.log(bin.url);`
		},
		{
			label: 'Python',
			language: 'python',
			code: `import os
import requests

response = requests.post(
    "${origin}/api/bins",
    headers={"Authorization": f"Bearer {os.environ['THEBIN_API_KEY']}"},
    json={"name": "hello", "language": "js", "content": "console.log('Hello!')"},
)
response.raise_for_status()
print(response.json()["url"])`
		}
	];
}

export function readBinSamples(origin: string): CodeSample[] {
	return [
		{ label: 'cURL', language: 'bash', code: `curl ${origin}/api/bins/${exampleBinId}` },
		{
			label: 'With password',
			language: 'bash',
			code: `curl -H "X-Bin-Password: hunter22" ${origin}/api/bins/${exampleBinId}`
		},
		{
			label: 'JavaScript',
			language: 'javascript',
			code: `const response = await fetch('${origin}/api/bins/${exampleBinId}');
const bin = await response.json();
console.log(bin.content);`
		},
		{
			label: 'Python',
			language: 'python',
			code: `import requests

bin = requests.get("${origin}/api/bins/${exampleBinId}").json()
print(bin["content"])`
		}
	];
}

export function rawBinSamples(origin: string): CodeSample[] {
	return [
		{ label: 'cURL', language: 'bash', code: `curl ${origin}/${exampleBinId}/raw` },
		{
			label: 'Save to file',
			language: 'bash',
			code: `curl -o snippet.txt ${origin}/${exampleBinId}/raw`
		}
	];
}

export function uploadImageSamples(origin: string): CodeSample[] {
	return [
		{
			label: 'cURL',
			language: 'bash',
			code: `curl -X POST "${origin}/api/images?name=screenshot" \\
  -H "Content-Type: image/png" \\
  --data-binary @screenshot.png`
		},
		{
			label: 'JavaScript',
			language: 'javascript',
			code: `const file = document.querySelector('input[type=file]').files[0];

const response = await fetch('${origin}/api/images?name=screenshot', {
  method: 'POST',
  headers: { 'Content-Type': file.type },
  body: file
});

const image = await response.json();
console.log(image.url);`
		},
		{
			label: 'Python',
			language: 'python',
			code: `import requests

with open("screenshot.png", "rb") as image_file:
    response = requests.post(
        "${origin}/api/images",
        params={"name": "screenshot"},
        headers={"Content-Type": "image/png"},
        data=image_file,
    )
response.raise_for_status()
print(response.json()["url"])`
		}
	];
}

export function downloadImageSamples(origin: string): CodeSample[] {
	return [
		{ label: 'cURL', language: 'bash', code: `curl -o image.png ${origin}/api/images/${exampleBinId}` },
		{
			label: 'Python',
			language: 'python',
			code: `import requests

response = requests.get("${origin}/api/images/${exampleBinId}")
response.raise_for_status()
with open("image.png", "wb") as image_file:
    image_file.write(response.content)`
		}
	];
}
