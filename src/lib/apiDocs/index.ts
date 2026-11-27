import { buildCoreEndpoints } from './coreEndpoints.ts';
import { buildInfoEndpoints } from './infoEndpoints.ts';
import { buildManageEndpoints } from './manageEndpoints.ts';
import type { Endpoint } from './shared.ts';

export {
	endpointGroups,
	type Endpoint,
	type EndpointField,
	type EndpointGroup,
	type HttpMethod
} from './shared.ts';

export function buildEndpoints(origin: string): Endpoint[] {
	return [...buildCoreEndpoints(origin), ...buildManageEndpoints(origin), ...buildInfoEndpoints(origin)];
}

export const errorStatuses = [
	{ status: 400, meaning: 'The request is missing something or has an invalid value.' },
	{ status: 401, meaning: 'The API key or bin password is missing or wrong.' },
	{ status: 404, meaning: 'The bin does not exist, has expired, or is private.' },
	{ status: 413, meaning: 'The uploaded image is larger than the size limit.' },
	{
		status: 415,
		meaning: 'The Content-Type is wrong. Bins need application/json, images need an image type.'
	},
	{
		status: 429,
		meaning: 'Too many requests. You can create, copy or change up to 20 bins and images per minute.'
	},
	{ status: 507, meaning: 'The site has run out of storage space.' }
];
