import { expiryChoices } from '../binOptions.ts';
import type { CodeSample } from '../highlight.ts';

export const exampleBinId = 'a1b2c3d4e5';

export function binUrls(origin: string, binId = exampleBinId) {
	return { url: `${origin}/${binId}`, rawUrl: `${origin}/${binId}/raw` };
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type ApiKeyUse = 'required' | 'optional' | 'none';

export const endpointGroups = ['Bins', 'Images', 'Your bins', 'Info'] as const;

export type EndpointGroup = (typeof endpointGroups)[number];

export interface EndpointField {
	name: string;
	type: string;
	required: boolean;
	description: string;
}

export interface EndpointResponse {
	status: number;
	description: string;
	sample: CodeSample | null;
}

export interface Endpoint {
	id: string;
	group: EndpointGroup;
	apiKey: ApiKeyUse;
	method: HttpMethod;
	path: string;
	title: string;
	description: string;
	pathParameters: EndpointField[];
	bodyFields: EndpointField[];
	requestSamples: CodeSample[];
	responses: EndpointResponse[];
}

export const binIdParameter: EndpointField = {
	name: 'id',
	type: 'string',
	required: true,
	description: 'The 10 character bin id from the share link.'
};

export function json(value: unknown): string {
	return JSON.stringify(value, null, 2);
}

export function errorSample(message: string): CodeSample {
	return { label: 'Response', language: 'json', code: json({ message }) };
}

export const sharingFields: EndpointField[] = [
	{
		name: 'visibility',
		type: 'string',
		required: false,
		description:
			'"link" (default, anyone with the link), "password", or "private" (only you, needs an API key).'
	},
	{
		name: 'password',
		type: 'string',
		required: false,
		description: 'Required when visibility is "password". At least 4 characters.'
	},
	{
		name: 'expiry',
		type: 'string',
		required: false,
		description: `When to delete the bin: ${expiryChoices.map((choice) => `"${choice.id}"`).join(', ')}. Defaults to "never". Bins created without an API key are always deleted within 1 week.`
	}
];
