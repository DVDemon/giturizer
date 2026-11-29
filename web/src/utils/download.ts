export function reportDownloadUrl(runId: string): string {
    return `/api/runs/${runId}/report?download=true`;
}

export function downloadJson(filename: string, data: unknown): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
    });
    downloadBlob(filename, blob);
}

export function downloadCsv(filename: string, rows: string[][]): void {
    const content = rows
        .map((row) =>
            row
                .map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`)
                .join(','),
        )
        .join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    downloadBlob(filename, blob);
}

function downloadBlob(filename: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}
