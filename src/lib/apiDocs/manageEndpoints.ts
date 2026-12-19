import { binIdParameter, binUrls, errorSample, exampleBinId, json, sharingFields, type Endpoint } from './shared.ts';

const authHeader = '-H "Authorization: Bearer $THEBIN_API_KEY"';

const keyRequiredResponse = {
	status: 401,
	description: 'The API key is missing, invalid or revoked.',
	sample: errorSample('Send a valid API key in the Authorization header')
};

const notYoursResponse = {
	status: 404,
	description: 'No bin with this id belongs to you.',
	sample: errorSample('Bin not found')
};

export function buildManageEndpoints(origin: string): Endpoint[] {
	const exampleUrls = binUrls(origin);
	const exampleSummary = {
		id: exampleBinId,
		name: 'hello',
		language: 'js',
		sizeBytes: 21,
		visibility: 'link',
		expiresAt: null,
		burnAfterReading: false,
		viewCount: 12,
		lastViewedAt: '2026-11-27T13:00:00.000Z',
		createdAt: '2026-11-27T12:00:00.000Z',
		updatedAt: '2026-11-27T12:00:00.000Z',
		...exampleUrls
	};

	return [
		{
			id: 'list-bins',
			group: 'Your bins',
			apiKey: 'required',
			method: 'GET',
			path: '/api/bins',
			title: 'List your bins',
			description: 'Returns the bins that belong to your API key, newest first by default. Expired bins are left out.',
			pathParameters: [],
			bodyFields: [
				{ name: 'q', type: 'query string', required: false, description: 'Only bins whose name contains this text.' },
				{ name: 'language', type: 'query string', required: false, description: 'Only bins with this language id, or "img" for images.' },
				{ name: 'sort', type: 'query string', required: false, description: '"newest", "oldest", "name", "largest" or "views".' },
				{ name: 'limit', type: 'query string', required: false, description: 'How many bins to return, up to 100. Defaults to 50.' },
				{ name: 'offset', type: 'query string', required: false, description: 'How many bins to skip, for paging.' }
			],
			requestSamples: [
				{ label: 'cURL', language: 'bash', code: `curl ${authHeader} \\\n  "${origin}/api/bins?sort=views&limit=10"` },
				{
					label: 'JavaScript',
					language: 'javascript',
					code: `const response = await fetch('${origin}/api/bins?language=py', {
  headers: { Authorization: \`Bearer \${process.env.THEBIN_API_KEY}\` }
});
const { bins, hasMore } = await response.json();`
				}
			],
			responses: [
				{
					status: 200,
					description: 'Your bins. hasMore is true when another page may follow.',
					sample: { label: 'Response', language: 'json', code: json({ bins: [exampleSummary], limit: 10, offset: 0, hasMore: false }) }
				},
				keyRequiredResponse
			]
		},
		{
			id: 'update-bin',
			group: 'Your bins',
			apiKey: 'required',
			method: 'PATCH',
			path: '/api/bins/:id',
			title: 'Update a bin',
			description:
				'Changes one of your bins. Send only the fields you want to change. Image bins can change their name and sharing options. Password protected bins are encrypted, so also send the current password in the X-Bin-Password header.',
			pathParameters: [binIdParameter],
			bodyFields: [
				{ name: 'name', type: 'string', required: false, description: 'A new title.' },
				{ name: 'content', type: 'string', required: false, description: 'New text content. Text bins only.' },
				{ name: 'language', type: 'string', required: false, description: 'A new language id. Text bins only.' },
				...sharingFields.map((field) =>
					field.name === 'expiry'
						? { ...field, description: 'A new expiry, counted from now. Leave it out to keep the current one.' }
						: field.name === 'password'
							? { ...field, description: 'A new password. Leave it out to keep the current one.' }
							: field
				)
			],
			requestSamples: [
				{
					label: 'cURL',
					language: 'bash',
					code: `curl -X PATCH ${origin}/api/bins/${exampleBinId} \\
  ${authHeader} \\
  -H "Content-Type: application/json" \\
  -d '{"name": "hello v2", "expiry": "1w"}'`
				}
			],
			responses: [
				{ status: 200, description: 'The updated bin.', sample: { label: 'Response', language: 'json', code: json({ ...exampleSummary, name: 'hello v2', content: "console.log('Hello!')" }) } },
				{ status: 400, description: 'A value is invalid.', sample: errorSample('Unknown or unsupported language') },
				keyRequiredResponse,
				notYoursResponse
			]
		},
		{
			id: 'delete-bin',
			group: 'Your bins',
			apiKey: 'required',
			method: 'DELETE',
			path: '/api/bins/:id',
			title: 'Delete a bin',
			description: 'Deletes one of your bins for good, including its image.',
			pathParameters: [binIdParameter],
			bodyFields: [],
			requestSamples: [{ label: 'cURL', language: 'bash', code: `curl -X DELETE ${authHeader} \\\n  ${origin}/api/bins/${exampleBinId}` }],
			responses: [
				{ status: 204, description: 'The bin was deleted. There is no body.', sample: null },
				keyRequiredResponse,
				notYoursResponse
			]
		},
		{
			id: 'replace-image',
			group: 'Your bins',
			apiKey: 'required',
			method: 'PUT',
			path: '/api/images/:id',
			title: 'Replace an image',
			description: 'Swaps the image in one of your image bins. The link stays the same. Send the file the same way as when uploading. For password protected bins, also send the current password in the X-Bin-Password header.',
			pathParameters: [binIdParameter],
			bodyFields: [{ name: 'body', type: 'binary', required: true, description: 'The new image file with its image Content-Type.' }],
			requestSamples: [
				{
					label: 'cURL',
					language: 'bash',
					code: `curl -X PUT ${origin}/api/images/${exampleBinId} \\
  ${authHeader} \\
  -H "Content-Type: image/png" \\
  --data-binary @new-screenshot.png`
				}
			],
			responses: [
				{ status: 200, description: 'The image was replaced.', sample: { label: 'Response', language: 'json', code: json({ id: exampleBinId, mimeType: 'image/png', sizeBytes: 51022, ...exampleUrls }) } },
				{ status: 400, description: 'The file is not a supported image, or the bin is a text bin.', sample: errorSample('Only PNG, JPEG, GIF and WebP images are allowed.') },
				keyRequiredResponse,
				notYoursResponse
			]
		},
		{
			id: 'copy-bin',
			group: 'Your bins',
			apiKey: 'optional',
			method: 'POST',
			path: '/api/bins/:id/copy',
			title: 'Copy a bin',
			description:
				'Makes a new text bin with the same content as any bin you can open. With an API key the copy belongs to you. The body is optional.',
			pathParameters: [binIdParameter],
			bodyFields: [{ name: 'name', type: 'string', required: false, description: 'A title for the copy. Defaults to "Copy of ...".' }, ...sharingFields],
			requestSamples: [{ label: 'cURL', language: 'bash', code: `curl -X POST ${authHeader} \\\n  ${origin}/api/bins/${exampleBinId}/copy` }],
			responses: [
				{ status: 201, description: 'The copy was created.', sample: { label: 'Response', language: 'json', code: json({ id: 'f6g7h8i9j0', ...binUrls(origin, 'f6g7h8i9j0') }) } },
				{ status: 400, description: 'Image bins and bins that burn after reading cannot be copied.', sample: errorSample('Image bins cannot be copied') },
				{ status: 404, description: 'No bin has this id, or you cannot open it.', sample: errorSample('Bin not found') }
			]
		}
	];
}
