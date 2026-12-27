import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const page = readFileSync(new URL('../Org.html', import.meta.url), 'utf8');

function displayAttendance(rows, expectedAttendees) {
  // Exercise the dashboard's inline row construction and timestamp formatter.
  const timestamps = page.slice(page.indexOf('function dateFromStoredTimestamp('), page.indexOf('function timestampMs('));
  const buildRows = page.slice(page.indexOf('const expectedById = new Map(', page.indexOf('function formatTimestamp(')),
    page.indexOf('if (!displayRows.length)'));
  return runInNewContext(`${timestamps}
    ${buildRows}
    displayRows.map(r => [formatTimestamp(r.first_seen_display), formatLastSeen(r.last_seen), r.scan_count]);
  `, { rows, expectedAttendees, expectedDisplayName: row => row.name,
    renderReceiptsHistory() {}, displayLocale: () => 'en-GB' });
}

test('Last seen includes prior visits while today’s count stays empty and people without visits show dashes', () => {
  const rows = [{ expected_id: 3, name: 'Sam', first_seen: 1700000000, last_seen: 1700003600, scan_count: 2 }];
  const expectedAttendees = [
    { id: 1, name: 'Alex', created_at: 1600000000 },
    { id: 2, name: 'Jo', created_at: 1600000000, last_seen: Date.parse('2026-12-16T14:00Z') / 1000, linked_at: 1650000000, status: 'linked' },
    { id: 3, name: 'Sam', created_at: 1600000000 }
  ];
  const result = displayAttendance(rows, expectedAttendees);
  const formatted = seconds => new Date(seconds * 1000).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  assert.deepEqual(structuredClone(result), [
    [formatted(1700000000), '14/11/2023, 23:13', 2],
    ['—', '—', 0],
    ['—', '16/12/2026, 14:00', 0]
  ]);
});

test('Last seen follows the latest London check-in even if checkout is later', () => {
  const source = page.slice(page.indexOf('function aggregateAttendees('), page.indexOf('function timestampMs('));
  const checkins = [
    { name: 'Jo', checkin_at: Date.parse('2026-06-15T23:30Z') / 1000 },
    { name: 'Jo', checkin_at: Date.parse('2026-06-14T12:00Z') / 1000, checkout_at: Date.parse('2026-06-17T08:00Z') / 1000 }
  ];
  assert.equal(runInNewContext(source + 'formatLastSeen(aggregateAttendees(checkins)[0].last_seen)', { checkins, displayLocale: () => 'en-GB' }), '16/06/2026, 00:30');
});

function todayRows(checkins) {
  const source = page.slice(page.indexOf('function aggregateAttendees('), page.indexOf('function dateFromStoredTimestamp('));
  return runInNewContext(source + 'aggregateAttendees(checkins)', { checkins });
}

test('invalid and conflicting scans keep the matching person’s earlier valid visit', () => {
  for (const status of ['invalid', 'conflict']) {
    const staff = [{ id: 7, name: 'Jo', last_seen: Date.parse('2026-06-14T12:00Z') / 1000 }];
    const rows = todayRows([{ id: 'scan', expected_id: '7', name: 'Jo', status,
      checkin_at: Date.parse('2026-06-15T12:00Z') / 1000 }]);
    if (status === 'conflict') rows[0].prototype_role = 'staff';
    const result = displayAttendance(rows, staff);
    assert.equal(result.length, 1);
    assert.equal(result[0][1], '14/06/2026, 13:00', status);
  }
});

test('the first empty Today refresh after London midnight retains the visit without reloading staff', () => {
  const staff = [
    { id: 7, name: 'Jo', last_seen: null },
    { id: 8, name: 'Sam', last_seen: Date.parse('2026-06-10T12:00Z') / 1000 }
  ];
  const rows = todayRows(staff.map(person => ({
    id: 'scan-' + person.id, expected_id: person.id, name: person.name,
    checkin_at: Date.parse('2026-06-15T22:59Z') / 1000
  })));
  const before = displayAttendance(rows, staff);
  assert.deepEqual(Array.from(before, row => row[1]), ['15/06/2026, 23:59', '15/06/2026, 23:59']);
  const formatted = new Date(Date.parse('2026-06-15T22:59Z')).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  assert.deepEqual(structuredClone(displayAttendance(todayRows([]), staff)), [
    [formatted, '15/06/2026, 23:59', 0],
    [formatted, '15/06/2026, 23:59', 0]
  ]);
});

test('First seen displays the earliest valid check-in before and after today’s visit', () => {
  const at = value => Date.parse(value) / 1000;
  const first = at('2026-11-01T10:00Z');
  const today = at('2026-12-26T10:00Z');
  const formatted = seconds => new Date(seconds * 1000).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  const staff = [
    { id: 1, name: 'Jo', first_seen: first, last_seen: at('2026-12-16T10:00Z') },
    { id: 2, name: 'Jo', name_label: 'Jo (other)', created_at: first, linked_at: first },
    { id: 3, name: 'Sam', created_at: first, linked_at: first }
  ];
  assert.deepEqual(structuredClone(displayAttendance([], staff)), [
    [formatted(first), '16/12/2026, 10:00', 0],
    ['—', '—', 0],
    ['—', '—', 0]
  ]);
  const rows = todayRows([
    { id: 'bad', expected_id: 1, attendee_key_id: 'one', name: 'Jo', status: 'invalid', checkin_at: first - 100 },
    { id: 'good', expected_id: 1, attendee_key_id: 'one', name: 'Jo', assurance: 'offline', checkin_at: today },
    { id: 'conflict', expected_id: 2, name: 'Jo', status: 'conflict', conflict_id: 'c2', checkin_at: today },
    { id: 'invalid', expected_id: 3, name: 'Sam', status: 'invalid', checkin_at: today }
  ]);
  const result = displayAttendance(rows, staff);
  assert.deepEqual(Array.from(result, row => row[0]), [formatted(first), '—', '—']);
  assert.equal(rows[0].active_checkin_at, today);
  assert.equal(rows[0].first_seen, first - 100);
  assert.equal(staff[1].first_seen, undefined);
  assert.equal(staff[2].first_seen, undefined);
  const earlierOffline = first - 86400;
  const synced = todayRows([{ id: 'offline', expected_id: 1, name: 'Jo', assurance: 'offline', checkin_at: earlierOffline }]);
  assert.equal(displayAttendance(synced, staff)[0][0], formatted(earlierOffline));
  assert.equal(displayAttendance([], staff)[0][0], formatted(earlierOffline));
});

test('First seen keeps pending offline check-ins and older cached attendance visible', () => {
  const at = Date.parse('2026-12-26T10:00Z') / 1000;
  const formatted = new Date(at * 1000).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
  const pending = { id: 'pending', name: 'Jo', pending_sync: true, first_seen: new Date(at * 1000).toISOString(), scan_count: 1 };
  const cached = { id: 'cached', expected_id: 1, name: 'Jo', first_seen: at, last_seen: at, scan_count: 1 };
  // Preserve the existing display of a queued row until the server records it.
  assert.equal(displayAttendance([pending], [])[0][0], '—');
  const earlier = at - 30 * 86400;
  const staff = [{ id: 1, name: 'Jo', first_seen: earlier }];
  displayAttendance([{ ...pending, expected_id: 1 }], staff);
  assert.equal(staff[0].first_seen, earlier);
  assert.equal(displayAttendance([cached], [{ id: 1, name: 'Jo' }])[0][0], formatted);
});
