import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const page = readFileSync(new URL('../Org.html', import.meta.url), 'utf8');

test('Last seen includes prior visits while today’s count and first scan stay empty', () => {
  const rows = [{ expected_id: 3, name: 'Sam', first_seen: 1700000000, last_seen: 1700003600, scan_count: 2 }];
  const expectedAttendees = [
    { id: 1, name: 'Alex', created_at: 1600000000 },
    { id: 2, name: 'Jo', created_at: 1600000000, last_seen: Date.parse('2026-12-16T14:00Z') / 1000, linked_at: 1650000000, status: 'linked' },
    { id: 3, name: 'Sam', created_at: 1600000000 }
  ];
  // Exercise the dashboard's inline row construction and timestamp formatter.
  const timestamps = page.slice(page.indexOf('function dateFromStoredTimestamp('), page.indexOf('function timestampMs('));
  const buildRows = page.slice(page.indexOf('const expectedById = new Map(', page.indexOf('function formatTimestamp(')),
    page.indexOf('if (!displayRows.length)'));
  const result = runInNewContext(`${timestamps}
    ${buildRows}
    displayRows.map(r => [formatTimestamp(r.first_seen), formatLastSeen(r.last_seen), r.scan_count]);
  `, { rows, expectedAttendees, expectedDisplayName: row => row.name,
    renderReceiptsHistory() {}, displayLocale: () => 'en-GB' });
  const formatted = seconds => new Date(seconds * 1000).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  assert.deepEqual(structuredClone(result), [
    [formatted(1700000000), '14/11/2023', 2],
    ['—', '—', 0],
    ['—', '16/12/2026', 0]
  ]);
});

test('Last seen follows the latest London check-in even if checkout is later', () => {
  const source = page.slice(page.indexOf('function aggregateAttendees('), page.indexOf('function timestampMs('));
  const checkins = [
    { name: 'Jo', checkin_at: Date.parse('2026-06-15T23:30Z') / 1000 },
    { name: 'Jo', checkin_at: Date.parse('2026-06-14T12:00Z') / 1000, checkout_at: Date.parse('2026-06-17T08:00Z') / 1000 }
  ];
  assert.equal(runInNewContext(source + 'formatLastSeen(aggregateAttendees(checkins)[0].last_seen)', { checkins }), '16/06/2026');
});
