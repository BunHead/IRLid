# Changelog

Release history of the dashboard shell, newest first. It used to live in one very long comment on the `CACHE_VERSION` line in `sw.js`. Copied here unchanged on 10 Nov 2026 (review 5.3) so it can be read on a phone. Each entry starts with its service-worker cache version where the original had one.

## irlid-shell-v232

v6.8.41 MONOCHROME AND KEYBOARD POLISH (main website): the landing page is still just the QR code, now bigger and sharper on a phone, in the same font as the information pages, with the same one-row menu. Pinch-zooming no longer redraws the code at a lower resolution. Full screen (double tap) also works from a keyboard or screen reader, closes with Escape, and fills the screen. Errors are plain words; the technical trace shows in debug mode only. The app pages (scan, accept, check, receipt, account, settings, login, org-login) use black, white and grey instead of blue; green, amber and red stay for results and warnings only. Menus close when you tab out of them, Escape puts you back on the menu button, and each page's menu marks where you are. Every app page has a main heading. Receipts in My Receipts can be opened, and the copy chips on a receipt used, from a keyboard. Unused landing page styles were removed from css/site.css.

## irlid-shell-v231

v6.8.40 PUBLIC INFORMATION PAGES: about.html, features.html, contact.html, forums.html and the blog have clearer content and layout in the original black-and-white style (css/site.css). The landing page keeps its original minimal QR code design, with better contrast for its link. The dashboard image upload and QR data field have accessible labels, and the dashboard export buttons are separate from the disclosure controls.

## irlid-shell-v230

v6.8.39 — Last seen shows the check-in time after the date, in the same format as First seen (for example 16/12/2026, 14:00), on the dashboard and the attendance board, phones included. It is still the latest valid check-in, in London time. The green "linked expected" label now meets WCAG AA contrast in dark mode.

## irlid-shell-v229

v6.8.38 UI REFRESH: a sharper look for the dashboard (`css/org-ui.css`) and the app pages scan, accept, check, receipt, account, settings, login and org-login (`css/app.css`). On phones the dashboard's icon-only side rail is now a labelled bar at the bottom, and the app pages' menu is one row instead of two. The settings chips are real buttons, so they work from a keyboard. On an upright phone the attendance board shows name, First seen, Last seen and status, one block per person (sideways shows every column). Text on the dashboard is larger (14px is the smallest) and meets WCAG AA contrast in light and dark mode, including every Settings tab and the labels on the check-in stage. The attendee check-in page (`org-entry.html`) keeps its green, amber, orange and red, now with near-black text and icons instead of white; the answer and its buttons come before the small print. The landing page (`index.html`, `css/style.css`) is unchanged.

## irlid-shell-v228

v6.8.37 — First seen shows the earliest valid check-in across the person's history, including offline check-ins. People with no valid check-in still show a dash.

## irlid-shell-v226

v6.8.35 — Last seen keeps the latest valid visit after an invalid or conflicting scan and when the dashboard stays open overnight.

## irlid-shell-v225

v6.8.34 — Last seen shows the latest check-in date in London time, including visits before today.

## irlid-shell-v224

v6.8.33 Attendance — Today shows an em dash in First seen and Last seen until an expected attendee checks in.

## irlid-shell-v223

v6.8.32 PROOF OF RECORDS (phase 1): every admin change that used to leave no trace now writes an append-only row in the admin log (who, when, what): Add attendee (the dashboard form), Edit attendee (old -> new name, role and key tag; for private hints and notes only which field changed), New phone (rebind, old and new key tag), an attendee's phone claiming a name, a phone-clash decision, Revoke invite, who was put on or taken off an event (named by key tag when a name is shared, so same-name picks are on record), and each week CSV import (counts, plus every name it did not add and why). The log already could not be edited or deleted. New: the Admin actions log has Export CSV (Lead Admin / Developer only; staff ask their Lead Admin). Formula cells are defused. A failed log write never blocks an action (R5). No D1 change. See docs/proof-of-records.md for the full audit and the later phases.

## irlid-shell-v222

v6.8.31 CSV CAN NAME ONE PERSON: in the week CSV's `expected_names`, an admin can now name a specific person among namesakes: `Sam Example (…a3f9)` (or `(...a3f9)`, the last 4 characters of the device key), `Sam Example (no key yet)`, or `id:<record id>`. The Export writes shared names that way (the tag when it is unique, else the record id), so exporting, editing and re-importing with replace keeps the admin's choice. A specific reference that matches nobody active (unknown or archived id, a key tag that no longer matches) is reported as not found and never creates a new person. The import message lists, for each ambiguous name, the exact text that picks each candidate. The offline (local-only) parser in the dashboard does the same matching and now reports every name it skips. Stacked on v6.8.29 / v220 (PR #218); v6.8.30 / v221 is PR #219.

## irlid-shell-v221

v6.8.30 DEVICE LOOKUPS HARDENED (security check of 16/11): `GET /org/active-checkin` and `GET /org/recognize` stay open without a login, because the attendee's phone calls them before it checks in and attendees never sign in (C1, E1). But a device key fingerprint is in every receipt, and on its own it returned the person's name (and check-in id and time). Now `org-entry.html` signs both lookups with the phone's device key (`X-Device-Proof`: `{mode:"device_lookup", kind, org, pub, ts}`, live for 120 s). The full answer goes only to that phone, or to a staff-tier login session for the organisation (not the org key alone). An unsigned call from an old cached page keeps the full answer until `DEVICE_LOOKUP_SIGNING_CUTOFF` (Worker var; default 9 Dec 2026). After that, or straight away for a bad or stale proof (for example a phone clock more than 2 minutes out): recognize says yes/no only, and active-checkin says nothing (`{limited:true}`), so the phone never shows a Check out button it cannot use; it goes on to the normal check-in, which answers "already signed in" with the details (C4). Recognize no longer sends the record id to the phone. Rate limits (429 `rate_limited`, never on the check-in itself; the phone then just goes on to check in, C13): signed lookups have their own 60 a minute per device key, which nobody else can use up; unsigned or failed lookups share 20 a minute per device key and 600 a minute per organisation per network (a scan makes up to 3 lookups, so about 200 old-page scans a minute at one door). Answers are `no-store`.

## irlid-shell-v220

v6.8.29 EVENT CSV IMPORT NEVER GUESSES: since v6.8.27 two people may share a name. An `expected_names` entry in the week CSV now links only when exactly one active person has that name. With two or more, nobody is added for that name, the row comes back as `ambiguous` (with each person's "Name (…a3f9)" tag, never the device key), and the dashboard tells the admin which rows and events need a choice. A name nobody has is still created once. The event itself is always created. Names are compared and stored in Unicode NFC, so the same name typed two ways (for example é as one character or as e plus an accent) is one name; accents are never stripped.

## irlid-shell-v219

v6.8.28 KIOSK LOCK FAILS CLOSED: on the Imbue kiosk the padlock went missing and the X appeared, giving full dashboard access. Cause: choosing an organisation resets every setting to off, and the lock only came back when the settings call succeeded; if it failed, was slow, or the offline copy had no settings, the lock stayed off. Now this device remembers, per organisation, the last kiosk-lock setting (Lock full screen / Kiosk mode) that a real server settings reply gave (`irlid_kiosk_lock_v1:<org id>`, two yes/no flags only). A reset, a failed or slow settings call, an org-list row, or an offline copy with no settings keep the lock ON if it was on; the check-in full screen also checks the memory directly. Only a real Worker settings reply (or the read-back after a save) that says off turns the lock off, and that is remembered as off. A page that has not heard from the server still never sends a lock value back on save. No Worker change; first visit on a new device (nothing remembered yet) behaves as before until the first settings reply.

## irlid-shell-v218

v6.8.27 PEOPLE WITH THE SAME NAME: the Worker no longer refuses a second active person with the same name (add, add at the door, rename, restore). While two or more ACTIVE people share a name, admins see the name with the last 4 characters of that person's device key, e.g. "Sam Example (…a3f9)" ("(no key yet)" for someone not linked yet): expected attendees, the check-in list, Last 7 days and its CSV, the Restore list, the event attendee picker, and the admin log (Delete expected / Restore expected). Display only (`name_label`): stored names are never changed (R1), and only the 4-character tag leaves the Worker. A check-in that matches by name alone now links only when exactly one active person has that name (it never guesses). The attendee "I'm not on the list" picker is unchanged. A database that still has the old unique-name index keeps the old behaviour (409 "already on the list", never a 500) until Spencer decides on removing it (rule R4: see docs/proposal-same-name-index.md).

## irlid-shell-v217

v6.8.26 RECEIPTS ON EVERY DEVICE: My Receipts (`receipt.html`) has a "Back up my receipts to my IRLid account" switch, OFF by default. It shows only when you are signed in with a linked device AND the server offers the backup (new `GET /me/receipts/status`); otherwise it is hidden with no message. When on, your handshake and organisation check-in receipts are copied add-only to your own `personal_receipts` list (no edit or delete route; signing keys never sent), and the list shows your backup from other devices merged with this phone's and de-duplicated (org receipts by receipt id, 1-on-1 by receipt hash). Display only: nothing is written into this phone's store, and "Clear receipts on this device" clears only this device. No organisation route reads the table. If the table is missing the backup routes answer 503 `backup_unavailable` and the switch stays hidden. Needs the D1 migration `irlid-api/d1-migrations/0001_personal_receipt_backup.sql` (applied by Spencer, not by this change): `cd irlid-api && npx wrangler d1 migrations apply irlid-db --remote`.

## irlid-shell-v216

v6.8.25 OFFLINE CACHE GAPS: the offline shell pages now work from the phone's saved copy. Before, `irlid-env.js`, `fetch-timeout.js`, `checkin-reasons.js` (check-in page) and `attendance-week.js` were saved but the service worker let their requests go straight to the network, and `receipt.html` / `check.html` loaded `css/style.css`, `auth.js`, `backend.js`, `nav.js` and `qr.js` that were not saved at all. All are now pre-cached and served by the service worker (scripts and styles stay network-first, so updates still arrive at once). No Worker, check-in logic, receipt or guest-list change. Test `sw-precache-complete.test.mjs` now expects no gaps.

## irlid-shell-v215

v6.8.24 RECEIPT BACKUP (Phase 2, add-only, OFF by default): new Settings option "Sync my receipts" (plus "Sync now") copies the person's receipts to a new personal list on the consumer Worker (`POST/GET /me/receipts`, new table `personal_receipts`, migration `irlid-api/d1-migrations/0001_personal_receipt_backup.sql`, not applied). Add-only: there is no edit or delete route, and the nightly cleanup does not touch it. Needs a linked, non-revoked device. Signing keys are stripped on the phone and again in the Worker. Stored entries are signed receipts with keys removed, not yet the encrypted list from test plan 8.5 (later PR). The receipts page's Clear button is now "Clear receipts on this device", empties both lists on this phone, asks first, and never touches the server. The public `/receipts` routes are unchanged. Check-in is unchanged with sync off, offline or the server down (C1, C8, C13).

## irlid-shell-v214

v6.8.23 RECEIPTS ON THE PHONE (Phase 1): the person's own receipt list (`irlid_receipts` and `irlid_org_receipts`) now lives in IndexedDB on the phone (new `js/receipt-store.js`), so every receipt is kept. The 50-receipt cap in `org-entry.html` is gone. The browser is asked to keep the storage (persistent storage; iPhone behaviour [UNCHECKED] until tested on a real phone). Every receipt row on `receipt.html` has a "Copy link" button. Old localStorage receipts are copied across on first open and the old copy is left untouched (R1, R2). Signing keys are never written to the receipt store. Settings buttons are now "Clear all local data on this device" and "Clear receipts on this device": both empty the receipts on this phone only and never touch a server copy. The receipts page's own Clear button is unchanged. No account, no server route, no sync, no second device: those are later steps. Offline check-in and showing a receipt are unchanged (C1); no check-in path changed (C8).

## irlid-shell-v213

v6.8.22 KIOSK NOT OFFLINE: the Check-in panel picked "the event running now" from the calendar saved in the browser, which was only reloaded from the Worker when an event was saved or a push update arrived. On 16/11/2026 a saved "Test 1" event that had been archived on the server made the Worker refuse every live code ("Event not found", 404), and the kiosk showed "Offline mode · backup QR" with a red dot while the site and Worker were up. Now the panel loads the live calendar once per organisation on start, reloads it (at most once a minute) when the Worker refuses the event, and the badge says "Backup QR · live code refused" when the Worker answered, keeping "Offline mode" for real network failures.

## irlid-shell-v212

v6.8.21 RETIRE OLD TEST SITE: the live org Worker no longer allows origin https://bunhead.github.io. org-login.html no longer accepts Worker irlid-api-test, and no longer allows a return to the retired GitHub Pages test site. Localhost and the staging Workers are unchanged. The old test site was unpublished and its repo archived on 16/11/2026.

## irlid-shell-v211

v6.8.20 SHOW ARCHIVED VISIBLE: the "Show archived" tickbox and Restore list now sit in Expected attendee management, below the Add button, so they stay visible on the live dashboard. In v6.8.19 they sat inside `.expected-list`, which is hidden when the panel is docked (`.dashboard-expected-dock .expected-list { display: none; }`).

## irlid-shell-v210

v6.8.19 RESTORE ARCHIVED EXPECTED: under Expected attendees, a Lead Admin or Developer gets a "Show archived" tickbox listing the people archived by "Delete expected" in their own organisation, with a Restore button per row. Restore clears the archive mark and writes an append-only admin-log row (`expected_restore`) with the real person's name (Developer is fine), the organisation, the target name and the time. Restoring someone already active does nothing and writes no row. Needs a login session for that organisation; never queued offline (S10); one organisation can never see or restore another's people. People removed with "Delete record" are gone and cannot be restored. Builds on v6.8.17 (PR #196).

## irlid-shell-v209

v6.8.18 SETTINGS SLUG: the Organisation tab's masthead and the disabled slug box show the real currentOrg.slug, never the old mockup "imbue-ventures". Leaving an organisation or signing out clears it. The slug stays read-only (changing it would break existing receipts and QRs).

## irlid-shell-v208

v6.8.17 DELETE EXPECTED AUDIT: the dashboard "Delete expected" button (orgExpectedDelete) now writes an append-only admin-log row for every archive of an expected attendee, naming the real person (same as v6.8.15; Developer is fine), the organisation, the target name and the time. The row is only archived, not erased. "Delete record" is unchanged. Best-effort: if the log write fails, the archive still stands. The stale comment saying archive-delete is unreachable from the UI is removed.

## irlid-shell-v207

v6.8.16 LIVE vs TEST (updated 15 Nov 2026 onto v6.8.15): a person added on the old test site ended up on a live organisation's dashboard. New js/irlid-env.js decides LIVE (page open on irlid.co.uk) or TEST (anywhere else). On a test copy, js/orgapi.js, js/backend.js, scan.html and org-entry.html use only the staging Workers and refuse the live ones; org-entry.html's orange staff QR opens the copy's own scan page, not live irlid.co.uk/scan.html; every page shows a striped "TEST COPY - NOT LIVE" bar and "[TEST]" in the tab title. org-login.html, org-action-auth.html and kiosk-code.html (always on irlid.co.uk) accept the staging Workers and show a "TEST SIGN-IN - NOT LIVE" bar for any Worker that is not live. On irlid.co.uk nothing changes for live users.

## irlid-shell-v206

v6.8.15 SMALL FIXES (five): (1) the admin actions log names the real person on every row, never just "staff" (a row with no name falls back to the person's account name, then their roster name, then "Unnamed staff (key ab12cd34)"; Developer shows as Developer); (2) every Worker call has a time limit (15 s dashboard, 8 s door check-in, 20 s queue replay) so a hung request fails cleanly and the offline queue takes over, and a door check-in that times out or has no connection is queued at once instead of retried for seconds; (3) an offline scan says why it was queued ("no internet", "server too slow", "could not be reached") or refused (outside event times, signature, held for staff, too many tries, server problem); (4) "Attendance - Today" is today in UK time (Europe/London), not the last 24 hours, so it resets at UK midnight in summer and winter and a phone in another time zone cannot move the boundary; (5) new "Last 7 days" list (staff and above) with CSV export, UK times, grouped by day. New files: js/fetch-timeout.js, js/checkin-reasons.js, js/attendance-week.js.

## irlid-shell-v205

v6.8.14 TWO-ORG BLEED FIX: a person added from a staff scan could land in the wrong organisation. The dashboard added to whichever organisation that browser was in and ignored the organisation named in the scanned QR; after sign-out and a same-device sign-in it opened the first organisation in the list without asking (the oldest of every organisation, for a Developer); and the Worker let one sign-in write to any organisation the user could reach. Now: sign-out and switching organisation clear every saved setting, person, theme and Organisation-tab field of the last organisation; a reloaded page opens the organisation the server has on record for that sign-in, or asks, and never guesses; a scan whose QR names another organisation is refused with both names shown; the add-person dialog shows the organisation name; a theme that cannot load falls back to the plain look, not the last organisation's; each sign-in is tied to one organisation on the Worker (POST /user/session/org) and calls for any other are refused (403 session_org_mismatch), switching organisation gets a new session token so queued check-ins still reach the organisation they were made for; add / link at the door is refused if the scanned QR names a different organisation (409 scan_org_mismatch).

## irlid-shell-v203

v6.8.13 FIRST-SCAN HOLD (option C, Spencer 9 Nov 2026): a phone the org has never seen signs a hold on the live code as soon as it shows the orange 'Get a member of staff' screen; after staff approve it, its check-in is fresh if signed by the same key within 10 minutes (single use). The held code reads as used so the screen moves on; a phone scanning the same frame still gets its own fresh check-in. Late, queued or offline check-ins still land as offline / unverified.

## irlid-shell-v202

v6.8.12 KIOSK OFFLINE CODES HARDENED: a screen gets offline unlock keys only after a Lead Admin or Developer approves that screen in person (v5 signature bound to org, screen id, the screen's secret, a single-use nonce and a 30-day expiry); keys stop working after 72 h offline and are dropped on revoke, sign-out, role loss or lock off; Settings lists approved screens with Revoke; offline unlock audit rows are honestly kiosk-reported (no actor) and say whether the code matched; the unlock log never drops a real unlock (lock-outs past 100 are counted) and syncs in batches; the service worker keeps the old offline copy if an update can't be cached in full; kiosk-code.html shows whether the phone is ready offline.

## irlid-shell-v201

v6.8.11 KIOSK AUDIT ONCE: an offline unlock showed twice in the audit log. The kiosk now syncs its offline-unlock log one sync at a time, the Worker writes each entry with one atomic insert-if-new, and the kiosk checks one code at a time per challenge (a double submit could check the same challenge twice).

## irlid-shell-v200

v6.8.10 KIOSK CONTROLS ON SCREEN: the full screen stage CSS made every child position:relative, so the padlock, refresh button and online dot sat under the QR and the unlock panel was laid out inside the stage with its offline-code button cut off the bottom (a tap did nothing). They now sit at the top right (dot, refresh, padlock) and the unlock panel covers the screen. With no internet the padlock goes straight to the offline code (a Staff phone scan button tries the scan); Stay locked re-enters full screen. Org.html loads kiosk-lock.js?v=6.8.10.

## irlid-shell-v199

v6.8.9 DEVELOPER REACHES EVERY SETTING (rule A1): settings that sat in Org.html's hidden legacy settings shell (display:none), unreachable for every role, now live in visible Settings tabs: Kiosk mode, Lock full screen, Require live screen code and a new Check-in rules block (minimum trust score, privacy mode, anonymous mode, return allowed, let attendees pick their name, say staff will confirm) in 5. Sign-in & Auth; Website and Org terms in 1. Organisation are now the real server fields (were a localStorage-only copy). Settings that do nothing yet (Device unlock required, Check-out required, Website theme import) are shown in 6. Tools & Diagnostics labelled 'not active yet', with the outcome-page test tools, Org code and Event code under Test tools. Kiosk texts say Lead Admin or Developer. Tests prove a Developer session can change every Lead Admin setting and is audited.

## irlid-shell-v198

v6.8.8 OFFLINE SCAN PAGE: org-entry.html now registers this service worker (it never did, so a phone that had only ever scanned had nothing cached and showed a blank page with data off); offline navigation and assets match the cached copy whatever the query string (?type=checkin&org=..&n=.., sign.js?v=3.1) and extensionless URLs (/Org, /org-entry); the QR library is pre-cached for the doorman QR.

## irlid-shell-v197

v6.8.7 LOGIN STALE-CACHE FIX: the QR login said 'This page did not start this login' within seconds because the service worker served an old cached js/orgapi.js (cache-first) that dropped the poll secret. Org.html now polls through js/login-poll.js; the SW pre-caches with cache:'reload' (never copies a stale HTTP-cached file into a new cache) and serves same-origin JS network-first, falling back to the cache offline.

## irlid-shell-v196

v6.8.6 KIOSK MODE + LOCK + OFFLINE UNLOCK CODE (PR D, opt-in): org setting "Kiosk mode" opens Check-in straight into the locked full screen; "Lock full screen" shows a padlock + refresh-QR button and needs a staff v5 scan to leave full screen, with an online dot; with no internet a Lead Admin/Developer phone makes a one-time 8-digit code; kiosk-code.html and kiosk-lock.js served from the offline shell; kiosk-code.html reloads when a second kiosk QR is scanned in the same tab.

## irlid-shell-v195

v6.8.5 QR LOGIN RECOVERY (PR B): the computer showing the login QR now finishes the login even if a reply is lost (the Worker hands the session back to that page's poll secret for 2 min, max 3 times, each time with a new token); the poll secret is never in the QR, so the phone or a photo of the QR can no longer collect the session (the phone used to, which made the computer say 'QR expired'); polls back off on a flaky network; clear states waiting / signed on phone / logging in / failed (new js/login-poll.js).

## irlid-shell-v194

v6.8.4 NO ORG KEY IN THE BROWSER (PR A): the Org portal signs in only by a v5 QR scan; the service-account key login, 'Continue with this organisation', DEV auto-login and ?orgKey= URL sign-in are removed; /user/orgs and create-org no longer return the api_key, dashboard calls use the login session (Bearer + X-Org-Id, staff-tier role); Sign out ends the session on the server (/user/logout) and wipes the saved session and org.

## irlid-shell-v193

v6.8.3 FULL SCREEN QR FOLLOWS ROTATION: Org.html redraws the full screen kiosk QR on every new live code (it was drawn once on open, so after the first scan or 90 s every scan landed as offline / unverified while online); backup-QR badge shows in full screen.

## irlid-shell-v192

v6.8.2 REQUIRE LIVE SCREEN CODE (C2 opt-in, off by default; otherwise C14 accepts it as offline / unverified): Org Settings toggle; when on, a photographed / stale / code-less check-in is held for staff review and not counted; org-entry says 'Scan the live screen'.

## irlid-shell-v191

v6.8.1 SETUP CLARITY (PR #154): settings.html merges the two hardware panels into one Hardware-Backed Signing panel; sign.js shows the real passkey error on Bind/Add instead of 'Hardware-backed signing required'; offline queue retries by itself (15 s up to 5 min) when a sync halts while online (from #147).

## irlid-shell-v189

v6.8.0 PUSH UPDATES: the Org dashboard gets check-in / QR-rotation / expected / calendar changes pushed over a WebSocket from a per-org Cloudflare Durable Object (new js/orghub-client.js), instead of polling every 2 s / 4 s; if the socket is down it falls back to a 15 s visible-tab poll and reconnects with backoff; offline check-in and the backup QR are unchanged; push has a kill switch (PUSH_UPDATES_ENABLED / localStorage irlid_push_updates=off) and the Worker no longer accepts the org key in a URL (?key=).

## irlid-shell-v188

v6.7.2 DELETE-RECORD NEVER QUEUED: Delete record / Clear attendance are no longer offline-queueable (S10); a queued one from an older page is removed unsent with a 'redo it' notice; page only says Deleted when the Worker confirms; cached-snapshot fallback logs the real reason.

## irlid-shell-v187

v6.7.1 CHECK-IN HARDENING: org-entry shows "checked in" only when the server returns a check-in id or the check-in is really queued offline (anything else gets the normal failed message); Worker never lets an unsigned check-in's unsigned time route it to quarantine, so an old page with a slow clock is refused, not shown a false success; quarantine capped per org per day; offline replays of one visit not double-counted; phone/server clock gaps flagged; signing cutoff 2 Nov 2026 (no grace).

## irlid-shell-v186

v6.7.0 SIGNED CHECK-IN (rules v3.1): the phone signs its check-in hello with its device key and the Worker always verifies it (bad signature = refused live, quarantined with a notice when queued); only a live unused code makes a check-in fresh, and a missing / stale / used code (static QR, crowd mode too) is accepted as offline / unverified, never refused; a live code outside event times is refused unless staff-tier with a signed staff session (flagged); unsigned check-ins from old cached pages land as offline until a server cutoff; no GPS hash kept; second scan offers check-out.

## irlid-shell-v185

v6.7.0 first cut.

## irlid-shell-v184

v6.6.1 SIMPLIFY (merged after venue GPS): removed placeholder settings (additional proof, proof recording, ID photo capture), requireFreshCheckin and unused Org.html helpers.

## irlid-shell-v183

v6.6.0 VENUE GPS: Org Settings 'Find on map' (Nominatim + Leaflet, draggable pin, manual lat/lon, radius); receipts carry payload.venue.lat/lon; org-entry sends best-effort phone GPS (4 s, optional); server flags near / far / no phone GPS (band only, never refuses); shown on dashboard, receipt.html and check.html.

## irlid-shell-v182

v6.5.2 OFFLINE-FIRST CHECK-IN: venue QR rotates right after each scan (2 s used-nonce poll, 45 s refresh kept); laptop offline falls back to the static backup QR; live-QR scans during an outage queue as offline check-ins; nonce-less check-ins always accepted and labelled offline / unverified on receipts, dashboard and check.html.

## irlid-shell-v181

v6.5.1 NONCE DDL HOT-PATH GATE.

## irlid-shell-v180

v6.5.0 ROTATING VENUE CHECK-IN NONCE.

## irlid-shell-v179

v6.4.26 DEMO-READINESS FIXES (manual hardware findings 6 Jul): (2) date locale — displayLocale() always en-GB + all no-locale toLocale* calls pinned to en-GB across receipt/check/account/widget/scan/Org (no more US MM/DD on en-US-default phones); (3) tablet fullscreen — removed vestigial @media(max-width:1180px) .qr-info{display:none} that hid the Fullscreen button on every tablet/phone + added touch two-tap handler + touch-action:manipulation + webkitRequestFullscreen fallback; (4) receipts — org check-ins now merge+date-sort with 1-to-1 P2P receipts instead of a pinned block above them. (#1 check-in replay flaw = separate, awaiting design decision.)

## irlid-shell-v178

v6.4.25 PRE-HN-LAUNCH SCRUB (cont.): meta CSP (object-src/base-uri) + referrer-policy (strict-origin-when-cross-origin) now swept to ALL 23 HTML pages (was 9/23) — uniform coverage so a curl|grep-CSP-across-pages sweep comes back clean.

## (entry without its own cache number)

v177 same release: meta CSP added to receipt.html + scan.html (the two attacker-influenced-data pages the v6.4.24 sweep missed); /.well-known/security.txt published; Org.html mockup roster names de-personalised (family names -> fictional); seed/first-org.sql example api_key replaced with an obvious placeholder.

## irlid-shell-v176

v6.4.24 PRE-HN-LAUNCH SECURITY HARDENING: scanner open-redirect guards (scan.html same-origin on ORG_ENTRY/ORG_LOGIN); org-entry redirect scheme-guard (blocks javascript:/data:); SRI + pinned versions on all CDN scripts (html5-qrcode/jsQR/qrcodejs/iro@5.5.2); nav.js escapes display_name; orgapi.js validates IRLID_ORG_API_BASE_URL against host allowlist; widget.html drops GPS from postMessage + rel=noopener; demo-login.html validates event.origin; consumer Worker generic 500 (no exception leak) + rejects silent device reassignment (409); org Worker rate-limits /org/register + removes isDebugOrg clear-attendance bypass + rejects script/data redirect schemes; safe CSP (object-src/base-uri) on main pages; overclaim copy pass.

## irlid-shell-v175

v6.4.23 receipt identity visuals: venue logo on org receipts (receipt.html + check.html, public /org/entry-info branding) + same-device attendee avatar (renders only when this device's key fp matches the receipt's attendee fp AND viewer is signed in — public artefact, no viewer-face-on-attendee-slot; cross-device = §14.18 linkage, v6.5).

## irlid-shell-v174

v6.4.22 Dashboard Receipts collapsible lists today's minted org receipts from the existing attendance payload, with verify links and CSV export (frontend-only).

## (entry without its own cache number)

v6.4.21b check.html mirrors the receipt.html venue block (org-attested address/contact on the verifier page, text-nodes-only, asserted-not-measured labelling).

## irlid-shell-v172

v6.4.21a Org-tab Save now ALSO fires the real saveSettings() POST — it was localStorage-mockup only (T4.3.47), so v6.4.21's venue-contact fields never reached D1 and receipts minted without them. v5.5.10 rule reasserted: every visible Save saves everything.

## (entry without its own cache number)

v171 (v6.4.21) org-attested venue details on receipts: Settings gains live Contact email / Contact phone / Venue address fields (three-layer landing: v511 inputs -> saveSettings domPayload -> Worker whitelist+validation -> settings_json); receipt mint embeds payload.venue {address,email,phone} into the SIGNED payload when set (old receipts untouched); receipt.html renders "Venue address (provided by organisation)" + maps-search link when GPS absent, and venue contact under the verify hint — asserted-not-measured labelling throughout.

## (entry without its own cache number)

v170 (v6.4.20) offline-queue silent-drop fix: signed-action endpoints (create-and-bind, bind-additional-key, rebind, PATCH expected) are no longer queue-eligible in orgapi.js — their WebAuthn nonce/freshness envelopes can never replay, so queueing guaranteed a terminal 400 + silent drop (22 Jun finding); they now fail loudly at click time. offline-queue.js quarantine() dispatches irlid:queue-dropped; Org.html toasts the user "could not sync ... please redo it" instead of the drop looking like a successful sync.

## (entry without its own cache number)

v169 (v6.4.19) audit-board ROLE column fix: `.role-mini.inverted.attendee` set the letter to var(--muted) — the same colour as the inverted fill — so the "A" was invisible on every checked-IN attendee (the whole audit board showed blank role circles). Letter is now dark var(--bg), matching the other inverted roles. (v6.4.18 was a Worker-only fix — Delete-expected gate — no pill/cache bump.)

## (entry without its own cache number)

v168 (v6.4.17) dead-button sweep: disabled the 3 design-in Records & ID placeholder buttons (Connect storage / Add custom field / Open RTBF helper) to match the IN-DESIGN disabled pattern; WIRED the Sign-in & Auth sign-out buttons (this device -> signOutOrg; all devices -> IRLidOrgApi.signOutAllDevices then signOutOrg) which were previously dead. Also unified Patreon URL to patreon.com/c/IRLid (login.html + contact.html).

## (entry without its own cache number)

v167 (v6.4.16) session-expiry bounce: a lapsed login session (24h TTL) now signs out cleanly + prompts re-login (orgapi.js + liveCalendarApi dispatch irlid:session-expired on 401 session_*; Org.html handleSessionExpired + 30s heartbeat) instead of throwing session_invalid on every action.

## (entry without its own cache number)

v166 (v6.4.15) audit log: the Tools & Diagnostics "Open log" button now opens a real append-only authorization log (who authorised what, when, allowed/denied). Worker: new immutable org_audit_log table + GET /org/audit-log (lead_admin+/developer) + best-effort recordAudit hooks on signed actions (allowed + insufficient_role denials), lead-admin appoint (batched), invite create/accept/redeem, member remove, settings save. Frontend: lazily-resolved dialog reusing X-Org-Key + Bearer auth.

## (entry without its own cache number)

v165 (v6.4.14) re-hire/re-invite on an already-enrolled device; v163 (v6.4.13) QR-off-screen-after-celebration root cause (stage logo impersonating the QR via the :scope>img fallback).
