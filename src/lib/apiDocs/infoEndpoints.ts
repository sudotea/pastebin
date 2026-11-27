import { errorSample, json, type Endpoint } from './shared.ts';

export function buildInfoEndpoints(origin: string): Endpoint[] {
	return [
		{
			id: 'get-me',
			group: 'Info',
			apiKey: 'required',
			method: 'GET',
			path: '/api/me',
			title: 'Your account',
			description: 'Shows who an API key belongs to and their usage. A quick way to check that a key works.',
			pathParameters: [],
			bodyFields: [],
			requestSamples: [
				{ label: 'cURL', language: 'bash', code: `curl -H "Authorization: Bearer $THEBIN_API_KEY" ${origin}/api/me` }
			],
			responses: [
				{
					status: 200,
					description: 'The account and its stats.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({
							id: '665f1c2e9b1d4a0012345678',
							name: 'Alex',
							email: 'alex@example.com',
							role: 'user',
							stats: {
								binCount: 42,
								textCount: 37,
								imageCount: 5,
								totalBytes: 1843200,
								imageBytes: 1720320,
								recentCount: 6,
								firstCreatedAt: '2026-01-04T09:30:00.000Z',
								lastCreatedAt: '2026-11-27T12:00:00.000Z',
								languages: [{ language: 'js', count: 14 }]
							}
						})
					}
				},
				{ status: 401, description: 'The API key is missing, invalid or revoked.', sample: errorSample('Send a valid API key in the Authorization header') }
			]
		},
		{
			id: 'get-languages',
			group: 'Info',
			apiKey: 'none',
			method: 'GET',
			path: '/api/languages',
			title: 'List languages',
			description: 'Every language id you can use for a text bin, with its display name.',
			pathParameters: [],
			bodyFields: [],
			requestSamples: [{ label: 'cURL', language: 'bash', code: `curl ${origin}/api/languages` }],
			responses: [
				{
					status: 200,
					description: 'The supported languages.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({ languages: [{ id: 'txt', label: 'Text' }, { id: 'js', label: 'JavaScript' }] })
					}
				}
			]
		},
		{
			id: 'get-limits',
			group: 'Info',
			apiKey: 'none',
			method: 'GET',
			path: '/api/limits',
			title: 'Get limits',
			description: 'The current size limits, rate limit and expiry choices, so tools can check before uploading.',
			pathParameters: [],
			bodyFields: [],
			requestSamples: [{ label: 'cURL', language: 'bash', code: `curl ${origin}/api/limits` }],
			responses: [
				{
					status: 200,
					description: 'The limits. Sizes are in bytes and times in seconds.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({
							maxContentBytes: 524288,
							maxImageBytes: 2097152,
							maxNameLength: 100,
							minBinPasswordLength: 4,
							allowedImageTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
							createRequestsPerMinute: 20,
							anonymousBinLifetimeSeconds: 604800,
							expiryChoices: [{ id: '1h', label: '1 hour', seconds: 3600 }]
						})
					}
				}
			]
		}
	];
}
