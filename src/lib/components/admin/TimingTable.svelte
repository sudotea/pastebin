<script lang="ts" generics="Row extends { route: string }">
	interface Column {
		label: string;
		read: (row: Row) => number | null;
		isDuration?: boolean;
	}

	let { rows, columns, emptyText }: { rows: Row[]; columns: Column[]; emptyText: string } = $props();

	function formatCell(value: number | null, isDuration = false): string {
		if (value === null) return '-';
		return isDuration ? `${value.toFixed(1)} ms` : String(value);
	}
</script>

{#if rows.length === 0}
	<p class="text-sm text-ink-muted">{emptyText}</p>
{:else}
	<div class="overflow-x-auto">
		<table class="w-full text-left text-sm">
			<thead class="text-xs text-ink-muted uppercase">
				<tr>
					<th class="py-2 pr-4 font-medium">Route</th>
					{#each columns as column (column.label)}
						<th class="py-2 pr-4 text-right font-medium">{column.label}</th>
					{/each}
				</tr>
			</thead>
			<tbody class="divide-y divide-line">
				{#each rows as row (row.route)}
					<tr>
						<td class="py-2 pr-4 font-mono text-xs">{row.route}</td>
						{#each columns as column (column.label)}
							<td class="py-2 pr-4 text-right tabular-nums">{formatCell(column.read(row), column.isDuration)}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
