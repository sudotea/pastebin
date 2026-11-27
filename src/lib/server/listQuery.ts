export function readListQuery(url: URL) {
	const search = (url.searchParams.get('search') ?? '').trim().slice(0, 100);
	const requestedPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	const currentPage = Number.isFinite(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 10_000) : 1;
	return { search, currentPage };
}
