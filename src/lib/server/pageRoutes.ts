const pageFiles = import.meta.glob('/src/routes/**/+page.svelte');

const pageRouteIds = new Set(
	Object.keys(pageFiles).map((filePath) => {
		const routePath = filePath.replace(/^\/src\/routes/, '').replace(/\/\+page\.svelte$/, '');
		return routePath || '/';
	})
);

export function isPageRoute(routeId: string): boolean {
	return pageRouteIds.has(routeId);
}
