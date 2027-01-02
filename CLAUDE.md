# Order form — handover (order.maproductsindia.com)

Owner: Adeel (M A Products INDIA). This site is the **public order form**. Customers and sales staff use it to place orders, and it also has order tracking and a document check at `/verify`.
It is a single `index.html`. Its build id is `const FORM_BUILD = "2026-12-23-round134"`. Bump it on every change and add a short `// ROUND x` note.
**The current build is round134** (live; the repo's `index.html` is the source of truth). GitHub `adeel1030/order`, branch **`firebase`**.
Pushing makes it live, so **ask "push kar doon?" and wait for a yes before every push.**
**Keep this file current (owner's standing rule):** after every big change, update `CLAUDE.md` in BOTH repos (`op` and `order`) in the same push: build id, what changed (section 3), open ideas (section 4).
This repo is served as the website. `_config.yml` keeps `CLAUDE.md` and `reference-functions-form.js` off the site (Jekyll `exclude`). Keep it, and add any new non-site file to its list.

## 1. Working with the owner
The same rules as the staff app (`op` repo CLAUDE.md):
- Reply in Hinglish, short.
- Write "M A Products INDIA" in full.
- Plan first and show screenshots.
- Nothing may break.
- Keep reads low.
- Never type passwords or tokens.
- Never commit secrets.
- Keep his email private.

## 2. How it talks to Firebase
The form does **not** read Firestore directly. It calls HTTPS Cloud Functions in project `oms-m-a-products-india`, region `asia-south2` (`https://asia-south2-oms-m-a-products-india.cloudfunctions.net/<name>`).
- **New endpoints** (code in `oms-verify/functions/form.js` on the owner's PC; a read-only copy is in this repo as `reference-functions-form.js`; the live code is on the PC, edit there):
  - `formCatalog`: catalog + stock. ROUND 134: leaves out items marked `webHide` in OMS ("Don't show on the order website"); `formLastOrder` skips them too.
  - `formParty`: party search.
  - `formTrack`: order tracking, including OMS's estimated dispatch day `etaDay`, the planned day and (ROUND 170 in `form.js`) `gstBill` {no, at} = `billDone.gst` once the office software has made the GST bill (never the challan).
  - `formLastOrder`.
  - `verifyPublic`: document check.

  These functions cache data in memory (catalog 2 min, customers 5 min, stock 1 min), so many visitors cost about as much as one.
- **Old endpoints** (the source is not on the owner's PC; do not try to change them):
  - The form falls back to `publicGetCatalog` and `publicTrackOrder` if the new ones fail.
  - Order **submit**, party verify and visit logs still use `publicSubmitOrder`, `publicVerifyCustomer` and `publicLogVisit`.
- Functions and rules are deployed by the owner from `D:\OMS\OMS User Files\oms-verify\` (was `Desktop\OMS` until 21/12/2026; every file for the owner goes in `D:\OMS\OMS User Files\`). If a change needs the functions changed, write the exact code and tell him. He runs `firebase deploy --only functions` himself.

## 3. Recent changes
- **ROUND 130:** tracking shows OMS's expected dispatch day (`etaDay`, written by the admin's phone in the staff app; it is ignored when older than 36 h).
- **ROUND 131:** the planned dispatch day shows under the expected one.
- **ROUND 132 (19/12/2026):** "Share this tracking page" sent the link twice on WhatsApp (`shareTrackLink` passed it in `text` AND as `url`; WhatsApp joins them). Now only in `text`.
- **ROUND 133 (19/12/2026):** once the GST bill is made (Tally bills, `billPull` "billed" type gst), the tracking page shows "🧾 GST Bill: <no> · DD/MM/YYYY (Ddd)" under the status (`gstBillHtml`, `.bill-box`, also small on the phone-number list; hidden for rejected orders; the challan is never shown). Data from `formTrack` `gstBill` (`form.js` `gstOf`, 0 extra reads); the owner deploys it with `oms-verify\TRACK-DEPLOY.bat` (backup in `_purani-files\oms-verify-backup-2026-12-19-before-gstTrack`). Until then nothing extra shows.
- **17/12/2026:** handover files added to the repo (`CLAUDE.md`, `reference-functions-form.js`, `_config.yml`). The form itself is unchanged (round131). Staff app went to preview179 the same day.
- **18/12/2026:** staff app preview180 (What's new shows versions and every change since the last update). Order form unchanged.
- **18/12/2026:** staff app preview181 (production plan: bulk batches for low stock, fast / slow sellers from 30-day sales, crews and machine days, changeover). Order form unchanged. Its tracking `etaDay` still comes from the staff app's plan, so the dates it shows follow the new plan.
- **18/12/2026:** staff app preview182 (plan edit + approval of the next day's plan by 7 PM; approved days stay fixed, new orders fill the time left). Order form unchanged.
- **18/12/2026:** staff app preview183 (plan: filling in pieces, packing in cases + pieces, packing waits for filling; raw oil in cans). Order form unchanged; tracking `etaDay` is calculated the same way.
- **18/12/2026:** staff app preview184 (TV only: whole order on one card, plan in Filling / Packing boxes from the top, new tiles). Order form unchanged.
- **18/12/2026:** staff app preview185 (opens on older Android TV browsers: ES2018 only, polyfills, a message instead of a white screen). Order form unchanged.
- **18/12/2026:** staff app preview186 (old TV browser layout fixed; one TV login on 3 screens, admin can change it; TV login skips "Tap to Continue"). Order form unchanged.
- **18/12/2026:** staff app preview187 (TV: light motion on a slow / old TV with an admin Auto / Smooth / Light setting; the message is a card near the top; time + buttons at the top right). Order form unchanged.
- **18/12/2026:** staff app preview188 (production plan follows today's attendance: fewer people = slower today, a machine with no operator stops for the day). Order form unchanged; its tracking `etaDay` follows the new plan.
- **19/12/2026:** staff app preview189 (plan: an approved day never runs past the shift, the rest moves to the next day; oil Buy only for accepted orders; steadier learned speeds). Order form unchanged; its tracking `etaDay` follows the plan.
- **19/12/2026:** staff app preview190 (plan: work factor learned from plan vs done; changeover 10 min size / 30 min oil, one oil together). Order form unchanged; tracking `etaDay` follows the plan.
- **19/12/2026:** staff app preview191 (plan: transport time, default 7 PM: today's dispatch not packed by then moves to the next working day; "May be late" list; a new order shows its day if accepted now). Order form unchanged; tracking `etaDay` follows the plan (an order that misses today's transport shows the next working day).
- **19/12/2026:** staff app preview192 (plan: "Why?" on every row, Min stock suggestions from 30-day sales, Weekly scorecard). Order form unchanged.
- **19/12/2026:** staff app preview193 (Tally bills: "Send for bill" on an accepted order and an automatic send at Ready to dispatch; new Cloud Function `billPull` on the owner's PC, deployed with `BILL-DEPLOY.bat`; orders rule allows `billWant`, `billSent`, `billPay`). Order form unchanged.
- **19/12/2026:** staff app preview194 (Tally bills: the auto send at Ready to dispatch goes in the same write as the packing, fewer reads). Order form unchanged.
- **19/12/2026:** staff app preview195 (orders book in one click in Daily Work, no billing checklist; the factory TV checks for a new version every 2 min). Order form unchanged (round133).
- **19/12/2026:** staff app preview196 (a booked order that is edited is unbooked and its changes are highlighted until it is booked again; the order card shows an approximate value until the bill is made, then the bill total; `billPull` `billed` takes `total`, rules: `bookWas`, deployed by the owner with `BILL-TOTAL-DEPLOY.bat`). Order form unchanged (round133).
- **19/12/2026:** staff app preview197 (production plan: one item on one line a day, never twice on the same day). Order form unchanged; its tracking `etaDay` follows the plan.
- **20/12/2026:** staff app preview198 (batch numbers "045 / Dec 2026" go on every packing entry by themselves; orders show each item's batch once Ready to dispatch; the bill data for the office software carries the batch). Order form unchanged (round133).
- **20/12/2026:** staff app preview199 (batch month picked by hand: packing this / last / next month; Ready to dispatch item by item this month + the 4 before, 1-2 item orders too). Order form unchanged (round133).
- **20/12/2026:** staff app preview200 (Challan first, GST bill only after Ready to Dispatch: at Ready to Dispatch the office software is told it can make the GST bill; `billPull` on the owner's PC sends `status` / `gstReady`, refuses an early GST bill and books the order on the Challan; deployed by the owner 21/12/2026 with `BATCH-GST-DEPLOY.bat`). Order form unchanged (round133); tracking still shows the GST bill number once it is made.
- **21/12/2026:** staff app preview201 ("Send for bill" again is for the admin only; the first send stays for everyone who may move the order). Order form unchanged (round133).
- **21/12/2026:** staff app preview202 (TV: new "Balanced" animations for a PC without a graphics card; Auto picks it by itself). Order form unchanged (round133).
- **21/12/2026:** staff app preview203 (TV message in the middle with the big moving line; emojis show as small pictures on the Windows 7 TV PC). Order form unchanged (round133).
- **21/12/2026:** staff app preview204 (Filling / Packing entries close at once on a slow network and say "saved on this phone, do not enter it again"; Save buttons show "Saving…"; no double entries). Order form unchanged (round133).
- **21/12/2026:** staff app preview205 (Office Pro copy: the office software can keep a read-only copy of orders, parties and products and check stock; new Cloud Functions `officeMirror` / `mirrorNewKey` + triggers, rules add `mirrorLog`, deployed by the owner with `MIRROR-DEPLOY.bat`). Order form unchanged (round133).
- **21/12/2026:** staff app preview206 (pressing Enter in an entry never reloads the page; the update window waits until the entry is saved). Order form unchanged (round133).
- **21/12/2026:** staff app preview207 (Tally: Filling / Packing: with the new switch on, Book in Daily Work sends filling / packing entries to Office Pro, which makes the Tally Stock Journal after the owner's approval; new Cloud Function `workPull` + activityLog rules, deployed by the owner with `WORK-DEPLOY.bat`). Order form unchanged (round133).
- **21/12/2026:** `workPull` deployed by the owner (`WORK-DEPLOY.bat`); staff app unchanged (preview207). Order form unchanged (round133).
- **23/12/2026:** staff app preview208 (an order deleted on another device leaves the screen with a short note instead of a red "Save failed (orders)"). Order form unchanged (round133).
- **23/12/2026:** staff app preview209 (an order sent for bill counts as booked in Daily Work; after an edit "Send for bill again" is enough, no Rebook). Order form unchanged (round133).
- **23/12/2026:** staff app preview210 (factory TV: an order whose GST invoice is made shows "GST Invoice: <no>" in green under the order). Order form unchanged (round133).
- **ROUND 134 (23/12/2026) + staff app preview211:** items the admin ticks "Don't show on the order website" in OMS (`catalogItems.webHide`) are never listed here: `formCatalog` leaves them out, `formLastOrder` skips them (`form.js` on the owner's PC, reference copy `reference-functions-form.js`, deployed by the owner with `oms-verify\FORM-HIDE-DEPLOY.bat`), and the form drops them itself too (`groupFlatCatalogItems`, so the old `publicGetCatalog` fallback cannot show them). Tracking still shows them on the customer's own order. Staff app preview211 also: the TV update window counts down 10 s.
- **23/12/2026:** staff app preview212 (production plan: an item filled before its approved day leaves the plan; stock planned ahead only for regular items, 3+ orders in 60 days; "Plan updated" note on the plan and the TV). Order form unchanged (round134); its tracking `etaDay` follows the plan.
- **23/12/2026:** staff app preview213 (Catalog window: Close and ✕ work again after typing in its search). Order form unchanged (round134).
- **23/12/2026:** staff app preview214 (order edit: its stock change and the order save together in one transaction, and a stock change can never be sent twice — the Stock Log's "unexplained" rows; Stock Log shows the minus sign). Order form unchanged (round134).
- **23/12/2026:** staff app preview215 (production plan: orders first; stock is made only in the time the open orders leave). Order form unchanged (round134); its tracking `etaDay` follows the plan, so days can come sooner.
- **23/12/2026:** staff app preview216 (production plan: the admin can edit the packing list too: pieces, order, take off, add). Order form unchanged (round134); its tracking `etaDay` follows the plan.
- **24/12/2026:** staff app preview217 (factory TV: frosted glass on both designs, a second design "Rangoli", background logo button, standing screens fixed). Order form unchanged (round134).
- **24/12/2026:** staff app preview218 (an order's items by state: To fill, To pack, Packed, on phone, computer and TV; the TV card in three big colour blocks). Order form unchanged (round134).
- **24/12/2026:** staff app preview219 (goods and the production plan go by dispatch day, the earliest first; a team without order work makes fast-moving stock; clearer TV words). Order form unchanged (round134); its tracking `etaDay` follows the plan.
- **24/12/2026:** staff app preview220 (factory TV, Classic design: clock and date at the far right, then LIVE, then the buttons). Order form unchanged (round134).
- **24/12/2026:** staff app preview221 (order cards: one thin, even line between the items). Order form unchanged (round134).
- **25/12/2026:** staff app preview222 (order cards: a dispatched order shows its transport once, the one the goods went by). Order form unchanged (round134).
- **25/12/2026:** staff app preview223 (factory TV: a third design "Zaitoon Bagh", an additional one; the default stays; the TV is lighter on an old PC). Order form unchanged (round134).
- **25/12/2026:** staff app preview224 (Short / Low stock windows: buttons for Packing / Filling / Raw oil; short and low items as small tiles there and on the stock pages). Order form unchanged (round134).
- **25/12/2026:** staff app preview225 (factory TV: product names and quantities never overlap, on any screen size). Order form unchanged (round134).
- **25/12/2026:** staff app preview226 (Home: "Batch & Labels"; labels are ordered from the printer on WhatsApp with the list of lab.maproductsindia.com; a window opened from another one no longer sends the page back when it is closed). Order form unchanged (round134).
- **28/12/2026:** Office Pro bell deployed by the owner (`BELL-DEPLOY.bat`: Cloud Functions `officeBell`, `bellOrders`, `bellWork`, `bellCopy` + a locked Realtime Database with three times only). Staff app unchanged (preview226). Order form unchanged (round134).
- **28/12/2026:** staff app preview227 (Nigrani: once one admin has seen a line it is seen for all admins; no pop-up messages when the app opens). Order form unchanged (round134).
- **28/12/2026:** staff app preview228 (the admin chooses the work of the day, the plan and the TV show it first; the plan is as big as the work really done). Order form unchanged (round134); its tracking `etaDay` follows the plan, so an expected day can come later than before.
- **29/12/2026:** staff app preview229 (Home: the work of the day and the plan in one card that opens and closes; every dropdown is the app's own). Order form unchanged (round134).
- **29/12/2026:** staff app preview230 (attendance only on the factory Wi-Fi, a switch for the admin, off by default; new Cloud Functions `attMark` / `attWifi` + attendance rules, deployed by the owner with `ATTENDANCE-WIFI-DEPLOY.bat`). Order form unchanged (round134).
- **29/12/2026:** staff app preview231 (factory TV, Classic design: Today and then Tomorrow in one column, Later as a list, a moving line of all pending orders, larger letters, a long order goes on in the next card). Order form unchanged (round134).
- **29/12/2026:** staff app preview232 (factory TV: a fourth design "Door se", one thing at a time in very large letters, for a small TV or a far seat; Classic stays the default). Order form unchanged (round134).
- **29/12/2026:** staff app preview233 (factory TV, Classic design: the orders are one slowly gliding list, no separate cards; no name is cut). Order form unchanged (round134).
- **30/12/2026:** staff app preview234 (attendance by face at the webcam of the factory TV + live camera for the admin, both switches off by default; new Cloud Function `attFace` + rules, deployed by the owner with `FACE-DEPLOY.bat`). Order form unchanged (round134).
- **30/12/2026:** staff app preview235 (a small photo with each mark by face for the admin, all deleted every night at 11:55 PM; scheduled function `attPhotoClean`, in the same `FACE-DEPLOY.bat`). Order form unchanged (round134).
- **30/12/2026:** attendance by face deployed by the owner (`FACE-DEPLOY.bat`). Staff app unchanged (preview235). Order form unchanged (round134).
- **30/12/2026:** staff app preview236 (attendance by face: the head may move to any side; a waved photo is refused). Order form unchanged (round134).
- **30/12/2026:** staff app preview237 ("Not coming today": staff mark their own absence from anywhere, with a reason; two big attendance buttons at the start; the admin sees who a manager marked; `attMark` / `attFace` / attendance rules changed, deployed by the owner with `ABSENT-DEPLOY.bat`). Order form unchanged (round134).
- **30/12/2026:** staff app preview238 (admin: the Attendance list is one short line a day that opens, for 7, 15 or 30 days). Order form unchanged (round134).
- **30/12/2026:** staff app preview239 (live camera for the admin with sound; the TV shows that the admin is listening). Order form unchanged (round134).
- **30/12/2026:** staff app preview240 (no red sign on the factory TV while the admin uses Live camera). Order form unchanged (round134).
- **31/12/2026:** staff app preview241 (face attendance works on the slow TV PC: "Hold your head there"). Order form unchanged (round134).
- **31/12/2026:** staff app preview242 (test faces with a name for the face attendance; `attFace` changed, deployed by the owner the same day with `FACE-TEST-DEPLOY.bat`). Order form unchanged (round134).
- **01/01/2027:** staff app preview243 (face attendance easier for the people who got stuck; a face can be saved at the TV; the admin sees today's tries without a mark; `attFace` changed, deployed by the owner the same day with `FACE-TV-DEPLOY.bat`). Order form unchanged (round134).
- **01/01/2027:** staff app preview244 (face attendance: the TV marks at the first clear look and checks for a blink; faces are saved only with the TV's camera; `attFace` changed, deployed by the owner the same day with `FACE-BLINK-DEPLOY.bat`). Order form unchanged (round134).
- **01/01/2027:** staff app preview245 (the factory TV was slow to show changes: the face camera's engines now free their memory a minute after the camera goes off). Order form unchanged (round134).
- **02/01/2027:** staff app preview246 (faster camera scanning on every phone, also through shiny plastic; carton stock: a label on every case at packing, the item comes from the label at Ready to Dispatch, every box scanned before Processed & Dispatched, godown check for admin and manager; Firestore rules changed, deployed by the owner with `CARTON-DEPLOY.bat`). Order form unchanged (round134).
- **02/01/2027:** staff app preview247 (carton scan at Ready to Dispatch takes another item of the order and says so; the number of cases at dispatch comes from the scan; the order shows what is left to scan; Firestore rules changed, `CARTON2-DEPLOY.bat`). Order form unchanged (round134).
- **02/01/2027:** staff app preview248 (Home shows whose packed cases have no label yet; a new label at Ready to Dispatch goes on that packing entry; open a case in the godown with a reason; loose pieces shelf; the admin can correct labels, also many cases of one item together; the Cartons tab reads nothing until an Excel is downloaded; the camera comes to the top of every scan window; rules in the same `CARTON2-DEPLOY.bat`). Order form unchanged (round134).
- **02/01/2027:** staff app preview249 (Cartons tab for the manager and the packers; the manager can correct a label's item / batch, not delete or print labels; rules in the same `CARTON2-DEPLOY.bat`). Order form unchanged (round134).
- **02/01/2027:** staff app preview250 (carton process simpler: the loose box says its next step, the first 7 days packers may label old cases themselves, carton buttons only on the Cartons tab). Order form unchanged (round134).
- **02/01/2027:** staff app preview251 (Cartons tab: today's work, carton stock against the app stock with the difference and its reason, one count per item; loose box pieces not typed). Order form unchanged (round134).
- **02/01/2027:** staff app preview252 (label window: the rest loose on the shelf; admin: "Only loose" items). Order form unchanged (round134).
- **02/01/2027:** staff app preview253 (carton stock: one tap puts the loose pieces of the app stock on the shelf; the item window counts its old cases without a label, sets its loose count and labels its old cases). Order form unchanged (round134).

## 4. Open idea
- **Staff app Tally bills (built in preview193, ROUND 168):** OMS sends party + items to the office (PDF) software (by hand from acceptance, automatically at Ready to dispatch) through Cloud Function `billPull` with the verification sync key. Details in the `op` CLAUDE.md. The order form is not affected.
- Date format to match the staff app: `DD/MM/YYYY (Ddd)` and time `hh:mm AM/PM` (offered, not done).

## 5. Testing
There is no test kit for the form yet. For any change:
- Open the file with Playwright.
- Stub the Cloud Function URLs (`page.route('**/cloudfunctions.net/**', …)`) with sample JSON.
- Check the order, track and verify screens on phone width (390 px) and desktop.
- Confirm there are no page errors.
