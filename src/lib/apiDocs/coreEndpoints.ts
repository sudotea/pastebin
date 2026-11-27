import {
	createBinSamples,
	downloadImageSamples,
	rawBinSamples,
	readBinSamples,
	uploadImageSamples
} from './coreSamples.ts';
import {
	binIdParameter,
	binUrls,
	errorSample,
	exampleBinId,
	json,
	sharingFields,
	type Endpoint
} from './shared.ts';

export function buildCoreEndpoints(origin: string): Endpoint[] {
	const exampleUrls = binUrls(origin);

	return [
		{
			id: 'create-bin',
			group: 'Bins',
			apiKey: 'optional',
			method: 'POST',
			path: '/api/bins',
			title: 'Create a bin',
			description:
				'Creates a new text bin and returns its share link. Without an API key the bin is anonymous. To share an image, use the upload image endpoint.',
			pathParameters: [],
			bodyFields: [
				{
					name: 'content',
					type: 'string',
					required: true,
					description: 'The text or code to save. Up to 512 KB.'
				},
				{
					name: 'name',
					type: 'string',
					required: false,
					description: 'A title for the bin. Defaults to "Untitled".'
				},
				{
					name: 'language',
					type: 'string',
					required: false,
					description: 'A language id from the list below. Defaults to "txt".'
				},
				...sharingFields,
				{
					name: 'burnAfterReading',
					type: 'boolean',
					required: false,
					description: 'Delete the bin the first time someone else opens it.'
				}
			],
			requestSamples: createBinSamples(origin),
			responses: [
				{
					status: 201,
					description: 'The bin was created.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({ id: exampleBinId, ...exampleUrls })
					}
				},
				{
					status: 400,
					description: 'The content is empty, too large, or the language is unknown.',
					sample: errorSample('The bin is empty.')
				},
				{
					status: 401,
					description: 'The API key is invalid or has been revoked.',
					sample: errorSample('The API key is invalid or has been revoked')
				},
				{
					status: 415,
					description: 'The request body is not JSON.',
					sample: errorSample('Content-Type must be application/json')
				}
			]
		},
		{
			id: 'get-bin',
			group: 'Bins',
			apiKey: 'optional',
			method: 'GET',
			path: '/api/bins/:id',
			title: 'Get a bin',
			description:
				'Returns a bin and its details as JSON. For image bins, content is null. Send X-Bin-Password for password protected bins, and your API key to read your own private bins.',
			pathParameters: [binIdParameter],
			bodyFields: [],
			requestSamples: readBinSamples(origin),
			responses: [
				{
					status: 200,
					description: 'The bin was found.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({
							id: exampleBinId,
							name: 'hello',
							language: 'js',
							sizeBytes: 21,
							visibility: 'link',
							expiresAt: null,
							burnAfterReading: false,
							createdAt: '2026-11-27T12:00:00.000Z',
							updatedAt: '2026-11-27T12:00:00.000Z',
							content: "console.log('Hello!')",
							...exampleUrls
						})
					}
				},
				{
					status: 401,
					description: 'The bin is password protected and the password is missing or wrong.',
					sample: errorSample('Send the bin password in the X-Bin-Password header')
				},
				{ status: 404, description: 'No bin has this id, or it is private.', sample: errorSample('Bin not found') }
			]
		},
		{
			id: 'upload-image',
			group: 'Images',
			apiKey: 'optional',
			method: 'POST',
			path: '/api/images',
			title: 'Upload an image',
			description:
				'Creates a new image bin. Send the image file as the request body with its image Content-Type. PNG, JPEG, GIF and WebP are accepted.',
			pathParameters: [],
			bodyFields: [
				{
					name: 'body',
					type: 'binary',
					required: true,
					description: 'The raw image file, up to the size limit set by the site admin.'
				},
				{
					name: 'name',
					type: 'query string',
					required: false,
					description: 'A title for the image, passed as ?name=. Defaults to "Untitled".'
				},
				{
					name: 'visibility, expiry',
					type: 'query string',
					required: false,
					description: 'The same sharing options as for text bins, passed as ?visibility= and ?expiry=. Send a password in the X-Bin-Password header.'
				}
			],
			requestSamples: uploadImageSamples(origin),
			responses: [
				{
					status: 201,
					description: 'The image was uploaded.',
					sample: {
						label: 'Response',
						language: 'json',
						code: json({ id: exampleBinId, mimeType: 'image/png', sizeBytes: 48213, ...exampleUrls })
					}
				},
				{
					status: 400,
					description: 'The file is empty or is not a PNG, JPEG, GIF or WebP image.',
					sample: errorSample('Only PNG, JPEG, GIF and WebP images are allowed.')
				},
				{
					status: 413,
					description: 'The image is larger than the size limit.',
					sample: errorSample('The image is too large. The limit is 2.0 MB.')
				}
			]
		},
		{
			id: 'get-image',
			group: 'Images',
			apiKey: 'optional',
			method: 'GET',
			path: '/api/images/:id',
			title: 'Download an image',
			description: 'Returns the image file of an image bin with its original content type.',
			pathParameters: [binIdParameter],
			bodyFields: [],
			requestSamples: downloadImageSamples(origin),
			responses: [
				{ status: 200, description: 'The image file.', sample: null },
				{
					status: 404,
					description: 'No image bin has this id. Text bins return 404 here.',
					sample: errorSample('Image not found')
				}
			]
		},
		{
			id: 'get-raw',
			group: 'Bins',
			apiKey: 'none',
			method: 'GET',
			path: '/:id/raw',
			title: 'Get raw content',
			description:
				'Returns the plain text of a bin, or the image file for image bins. Handy for piping into other tools.',
			pathParameters: [binIdParameter],
			bodyFields: [],
			requestSamples: rawBinSamples(origin),
			responses: [
				{
					status: 200,
					description: 'The content as text/plain, or the image with its own content type.',
					sample: null
				},
				{ status: 404, description: 'No bin has this id.', sample: null }
			]
		}
	];
}
