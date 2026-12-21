import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const page = readFileSync(new URL('../Org.html', import.meta.url), 'utf8');

test('Today shows dashes for roster entries and preserves actual scan times', () => {
  const rows = [{ expected_id: 3, name: 'Sam', first_seen: 1700000000, last_seen: 1700003600, scan_count: 2 }];
  const expectedAttendees = [
    { id: 1, name: 'Alex', created_at: 1600000000 },
    { id: 2, name: 'Jo', created_at: 1600000000, linked_at: 1650000000, status: 'linked' },
    { id: 3, name: 'Sam', created_at: 1600000000 }
  ];
  // Exercise the dashboard's inline row construction and timestamp formatter.
  const timestamps = page.slice(page.indexOf('function dateFromStoredTimestamp('), page.indexOf('function timestampMs('));
  const buildRows = page.slice(page.indexOf('const expectedById = new Map(', page.indexOf('function formatTimestamp(')),
    page.indexOf('if (!displayRows.length)'));
  const result = runInNewContext(`${timestamps}
    ${buildRows}
    displayRows.map(r => [formatTimestamp(r.first_seen), formatTimestamp(r.last_seen), r.scan_count]);
  `, { rows, expectedAttendees, expectedDisplayName: row => row.name,
    renderReceiptsHistory() {}, displayLocale: () => 'en-GB' });
  const formatted = seconds => new Date(seconds * 1000).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  assert.deepEqual(structuredClone(result), [
    [formatted(1700000000), formatted(1700003600), 2],
    ['—', '—', 0],
    ['—', '—', 0]
  ]);
});
