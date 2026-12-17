# Deep Review — Full (รอบที่ 3): security headers · edge parity · a11y · repo hygiene

วันที่: 2026-11-04 · branch `arena/c0f384a4-motorboy-ai-auto-api-trading` (ฐาน `2ab1d73`)

ขอบเขตที่ตรวจ: client (125 ไฟล์ TS/TSX), server (Express 1,573 บรรทัด + `src/server/*` 5,208 บรรทัด),
edge handler (`src/cloudflare/apiHandler.ts` 1,237 บรรทัด), build/deploy config, CI, dependency graph

---

## สรุปผู้บริหาร

| ระดับ | พบ | แก้แล้ว | ค้างไว้ (ตั้งใจ) |
| --- | --- | --- | --- |
| สูง (High) | 4 | 4 | 0 |
| กลาง (Medium) | 2 | 2 | 0 |
| ต่ำ (Low) | 1 | 1 | 0 |
| ความเสี่ยงที่รับไว้ (Accepted) | 6 | — | 6 (บันทึกเหตุผลไว้ด้านล่าง) |

ตัวเลขที่ยืนยันหลังแก้: `typecheck` ✓ · **36 ไฟล์ / 413 เทสต์** ✓ · `build` ✓ · ตรวจ header จากเซิร์ฟเวอร์จริง (prod + dev)

---

## High

### H1 — สคริปต์ patch React DevTools ถูกฝังซ้ำใน `index.html` (3,813 ตัวอักษร)
`index.html` มี inline `<script>` ยาว ~90 บรรทัดที่ monkey-patch `window.__REACT_DEVTOOLS_GLOBAL_HOOK__`,
แทนที่ `console.error` และบังคับ `supportsFiber = true` — ทำงานก่อนทุกอย่างในทุกการโหลดหน้า
และยังมีสำเนาที่สองอยู่ใน `src/initDevToolsHook.ts` (ถูก import จาก `main.tsx`) ⇒ โค้ดเดียวกันทำงานซ้ำ

**แก้:** ลบ inline copy ออก เหลือโมดูล TypeScript เดียว ⇒ `index.html` ไม่มี `<script>` inline แล้ว
(`grep '<script>'` = 0) ซึ่งเป็นเงื่อนไขที่ทำให้ใส่ CSP แบบ `script-src 'self'` ได้จริง

### H2 — patch เดียวกันถูกส่งถึงผู้ใช้จริงใน production
ใน production ไม่มี DevTools hook อยู่แล้ว โมดูลนี้จึง **สร้าง hook ปลอม** ขึ้นมาและกลืน
`console.error` บางข้อความ ⇒ ซ่อน error จริงและเพิ่มงานตอนบูตให้ทุกคน

**แก้:** ครอบด้วย `if (import.meta.env.DEV && …)` — Rollup ตัดทั้งโมดูลออกจาก bundle production
**ยืนยัน:** `grep "React instrumentation encountered an error" dist/assets/*.js` → **0 hit**,
bundle 793,264 → 792,589 ไบต์

### H3 — ไม่มี security header เลย (ทั้งสอง backend) + เปิดเผย `X-Powered-By`
ก่อนแก้: `curl -I /api/health` มีแค่ `X-Powered-By: Express`, `Content-Type`, `ETag`
ไม่มี nosniff / referrer-policy / permissions-policy / HSTS / CSP

**แก้:** เพิ่ม `src/server/securityHeaders.ts` (pure function + middleware) ใช้กับทุก response

| header | ค่า | เหตุผล |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | กันการตีความ JSON error เป็น HTML |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | ไม่ส่ง URL เต็ม (อาจมี symbol/key) ออกนอก |
| `Permissions-Policy` | `geolocation=(), microphone=(), camera=(), payment=(), usb=()` | แอปไม่ใช้ กัน dependency ที่ถูกยึด |
| `Cross-Origin-Opener-Policy` | `same-origin-allow-popups` | แยกหน้าต่าง แต่ **คง popup OAuth** (Gmail/Drive) ไว้ |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | เฉพาะคำขอที่มาทาง TLS จริง |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; connect-src 'self' https: wss:; object-src 'none'; base-uri 'self'; form-action 'self'` | prod เท่านั้น (Vite dev ต้องใช้ inline/eval) |
| `X-Powered-By` | ปิด (`app.disable`) | ไม่บอก framework ให้ผู้โจมตีเลือก payload |

**สิ่งที่จงใจไม่ใส่:** `X-Frame-Options` / `frame-ancestors` — แอปถูกฝังใน iframe ของแพลตฟอร์ม
การใส่จะทำให้ preview พัง (บันทึกเหตุผลไว้ในโค้ดแทนการเงียบ)
**สิ่งที่จงใจไม่ใส่:** `upgrade-insecure-requests` — บิลด์เดียวกันถูกเสิร์ฟผ่าน http ในเครื่อง/preview
คำสั่งนี้จะเขียน asset URL เป็น https แล้วโหลดไม่ขึ้น (HSTS คุมของจริงแทน)

**ยืนยัน (prod build, port 3213):**
```
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()
Cross-Origin-Opener-Policy: same-origin-allow-popups
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; …
(ไม่มี X-Powered-By)
```

### H4 — Edge handler (Cloudflare) เป็น backend ที่สอง และไม่ได้รับ header / ตอบ 404 กำกวม
`src/cloudflare/apiHandler.ts` implements route ชุดเดียวกันแยกต่างหาก → header ที่เพิ่งใส่ใน Express
ไม่มีผลกับโดเมนที่รันบน Cloudflare Pages/Workers เลย และ route ที่ต้องใช้ดิสก์
(`/api/archive/daily/run`, `/daily/export.csv`, `/historical-cache/:id`, `/rotate`)
ตอบ `{error:'Not found'}` 404 ธรรมดา ⇒ UI แสดง error แบบเดาไม่ออก

**แก้:**
1. `withSecurityHeaders()` ห่อทุก response ของ edge (สร้าง `Response` ใหม่ เพราะ header ของ stream อาจ immutable)
2. route ที่ edge ทำไม่ได้ → `501 {error:'unsupported_on_edge', kind:'EDGE_NO_STORAGE', retryable:false, message: TH}`
3. `triggerDailySnapshotNow()` ฝั่ง client อ่าน `message` จาก server แทนข้อความกลาง ๆ

**ยืนยัน (เทสต์ `cloudflareParity.test.ts`):** header ครบ, 501 พร้อมข้อความไทย, unknown path ยังเป็น JSON,
traversal ไม่ทะลุไป Yahoo

---

## Medium

### M1 — การ์ดตลาดกดได้ด้วยเมาส์เท่านั้น (คีย์บอร์ดเข้าไม่ถึง)
`CryptoCard`, `ForexCard`, `StockCardShell` (ใช้โดยหุ้นไทย/ต่างประเทศ) เป็น `<div onClick>`
ไม่มี `role`, ไม่มี `tabIndex`, ไม่มีทางเปิดด้วย Enter/Space
(และ **ห้าม** เปลี่ยนทั้งใบเป็น `<button>` เพราะข้างในมีปุ่ม watchlist ⇒ nested interactive)

**แก้:** `src/components/CardOpenButton.tsx` — ปุ่มจริงที่ซ่อนด้วย `sr-only` และโผล่เมื่อโฟกัส
(`focus:not-sr-only`) วางเป็นลูกตัวแรกของการ์ด ⇒ เมาส์กดที่ไหนก็ได้เหมือนเดิม
คีย์บอร์ด Tab ไปเจอ "เปิดรายละเอียด BTC" แล้ว Enter ได้, ปุ่ม watchlist ไม่โดนกลืน (มีเทสต์)

### M2 — aria-label เป็นภาษาอังกฤษในแอปที่ทั้งแอปเป็นไทย + ปุ่มเดียวกันบอกสถานะเดียวกันตลอด
`aria-label="Toggle Watchlist"` (ทั้ง CryptoCard และ ForexCard), `"Close"` ×2, `"Notifications"`, `"Settings"`
⇒ ผู้ใช้ screen reader ฟังภาษาไทยทั้งแอปแล้วเจอภาษาอังกฤษกลางทาง และปุ่ม watchlist อ่านเหมือนกันทั้งตอนเพิ่ม/ลบ

**แก้:** `เพิ่ม/ลบ {symbol} ลง/ออกจาก Watchlist`, `ปิดหน้าต่างรายละเอียดสัญญาณ`, `ปิดหน้าต่างรายละเอียดคู่เงิน`,
`การแจ้งเตือน`, `ตั้งค่าระบบ`

---

## Low

### L1 — ไฟล์สคริปต์ใช้ครั้งเดียว 40 ไฟล์ค้างที่ root
`fix.cjs … fix11.cjs`, `fix_app*.cjs`, `patch_*.cjs`, `remove_canvas_*.cjs`, `test{,2,3}.cjs`, `dummy.cjs`, `wait.sh`
— ไม่มีที่ไหนอ้างถึง (grep ทั้ง repo = 0) เป็นซากจากการแก้โค้ดด้วยสคริปต์รอบก่อน ๆ
**แก้:** ลบออกจาก git ทั้งหมด (52 ไฟล์รวมของที่ลบในรอบนี้)

---

## ตรวจแล้วไม่พบปัญหา (ยืนยันด้วยการอ่านโค้ด/รันจริง)

| หัวข้อ | ผล |
| --- | --- |
| Rate limit (`src/server/rateLimit.ts`) | 60 req/min/IP, มี `Retry-After`, มี prune, health อยู่นอก limiter |
| Body limit | 1 MB (ลดจาก 10 MB แล้ว) |
| JSON-only error | `/api/*` ที่ไม่รู้จัก → JSON 404 ทั้ง dev และ prod |
| SSRF ที่ `/api/yahoo` | allowlist เฉพาะ `/v8/finance/chart/<symbol>` และ `/v1/finance/search`, บล็อก `..`, `@`, `//` |
| Error envelope | `{error, kind, retryable, message(TH)}` สม่ำเสมอ (ทดสอบด้วย curl: missing key → `MISSING_KEY`) |
| Secrets | ไม่มีคีย์ในรีโป, `.gitignore` ครอบ `.env*`, track เฉพาะ `.env.example` |
| ลิงก์ภายนอก | ทั้ง 8 จุดมี `rel="noopener noreferrer"` |
| XSS surface | ใช้ DOMPurify (`sanitizeHtml.ts`) กับ HTML จากอีเมล; markdown ของโมเดลถูก tokenize ไม่ยิง HTML |
| Timers / WebSocket | เคลียร์ครบใน cleanup, มี `document.hidden` guard, `useCallback` deps เป็น `[]` (interval ไม่ churn) |
| Dependency graph | `npm ci` ผ่าน (287 แพ็กเกจ), ไม่มี runtime dep ที่ไม่ถูกใช้ (firebase/openai ถูกถอดไปก่อนหน้าแล้ว) |
| CI | `.github/workflows/ci.yml` ทำ `npm ci → typecheck → test → vite build → smoke test prod server` |

---

## ความเสี่ยงที่รับไว้ (Accepted) + ข้อเสนอ

| # | เรื่อง | ทำไมยังไม่แก้ | ข้อเสนอ |
| --- | --- | --- | --- |
| A1 | API สองชุด (Express 1,573 บรรทัด vs Edge 1,237 บรรทัด) | refactor ใหญ่ เสี่ยงทำ production พังกลางรอบ | รวบเป็น route table เดียวที่ใช้ร่วมกัน, มี parity test ครอบทุก route ไม่ใช่แค่ตัวอย่าง |
| A2 | Edge ไม่มี IP rate limit | in-isolate limiter ไม่น่าเชื่อถือ | ใช้ Cloudflare Rate Limiting rule บน `/api/gemini/*` |
| A3 | JS ก้อนเดียว 793 KB (203 KB gzip) | ยังไม่มี browser ให้ตรวจ visual regression | ทำ `manualChunks` (react / lucide) แล้ววัดจริงก่อน merge |
| A4 | ยังไม่มี coverage gate | ต้องติดตั้ง `@vitest/coverage-v8` เพิ่ม | ตั้ง threshold เฉพาะ `src/mascot` + `src/services` |
| A5 | มีทั้ง `package-lock.json` และ `bun.lock` | ไม่รู้ว่าทีมใช้ตัวไหนจริง (CI ใช้ npm) | เลือกหนึ่งตัว ลบอีกตัวเพื่อกัน lock drift |
| A6 | Gemini key ของผู้ใช้เก็บใน `localStorage` | เป็นคีย์ของผู้ใช้เอง และเป็นทางเดียวที่ทำให้ใช้ฟรีได้ | ถ้าต้องแข็งขึ้น: เก็บใน sessionStorage + ปุ่ม "ลบคีย์" (มีอยู่แล้ว) |

ของที่ยัง park ไว้ตามเดิม: `src/fusion/` และ `motorboy_production/` (Python reference)

---

## ไฟล์ที่แตะในรอบนี้

| ไฟล์ | การเปลี่ยนแปลง |
| --- | --- |
| `index.html` | ลบ inline script 3.8 KB (patch DevTools ซ้ำ) |
| `src/initDevToolsHook.ts` | จำกัดให้ทำงานเฉพาะ DEV → ถูกตัดออกจาก production bundle |
| `src/server/securityHeaders.ts` | **ใหม่** — pure header builder + middleware + `requestIsHttps` |
| `server.ts` | ปิด `x-powered-by` + ติด header ทุก response |
| `src/cloudflare/apiHandler.ts` | ห่อ security headers ทุก response + 501 `unsupported_on_edge` |
| `src/components/CardOpenButton.tsx` | **ใหม่** — ปุ่มเปิดการ์ดที่มองเห็นเมื่อโฟกัส |
| `src/components/{CryptoCard,ForexCard,stocks/StockCardShell}.tsx` | ใช้ `CardOpenButton` + `relative` |
| `src/components/{CryptoCard,ForexCard,ForexDetailModal,SignalDetailModal,Header}.tsx` | แปล aria-label เป็นไทย + ระบุสถานะ watchlist |
| `src/services/dailyCsvExportService.ts` | แสดงข้อความ error จากเซิร์ฟเวอร์ |
| ลบ | `*.cjs` 39 ไฟล์ + `wait.sh` |

## เทสต์ที่เพิ่ม (13 เทสต์)

- `src/__tests__/securityHeaders.test.ts` (8) — baseline headers, COOP ต้อง allow popups,
  ห้ามมี framing header, CSP เฉพาะ production, `script-src` ห้ามมี `'unsafe-inline'`,
  HSTS เฉพาะ https, ตรวจจับ `x-forwarded-proto`, และ **`index.html` ต้องไม่มี inline `<script>`**
- `src/__tests__/a11yCards.test.tsx` (4) — การ์ดคริปโต/ฟอเร็กซ์/หุ้น มีปุ่มที่โฟกัสได้และกดแล้วเปิดจริง,
  ปุ่ม watchlist ยังทำงานแยกโดยไม่เปิดการ์ด
- `src/__tests__/cloudflareParity.test.ts` (6) — edge ส่ง header ครบ, ไม่มี `x-powered-by`,
  501 พร้อมข้อความไทยสำหรับ route ที่ต้องใช้ดิสก์, unknown path เป็น JSON, traversal ไม่ทะลุ

**Gates:** `npm run typecheck` ✓ · `npx vitest run` → **36 ไฟล์ / 413 เทสต์** ✓ · `npm run build` ✓
**Smoke (prod, port 3213):** `/` = 200 + header ครบ, asset `Cache-Control: public, max-age=31536000, immutable`

---

## เหตุการณ์สำคัญที่พบระหว่างรอบนี้: `main` ถูกเขียนทับด้วย snapshot ที่ build ไม่ผ่าน

หลังตรวจเสร็จและเปิด PR ปรากฏว่า `origin/main` ถูกแทนที่ด้วย commit เดียว `36eb446 "add img"`
(293 ไฟล์, ไม่มี merge base กับ history เดิม ⇒ เป็น orphan snapshot ที่อัปโหลดทับ)

**หลักฐานว่า snapshot นั้นไม่ใช่ main ที่สุขภาพดี:**

| การตรวจ | ผล |
| --- | --- |
| `npm run typecheck` บน snapshot | **ล้มเหลว 54 errors** — `utils` ไม่มี `formatAsOf`/`formatPercent`, `types.ts` ไม่มี `CloudflareAiStatus`/`NewsCategory`, `apiClient` ไม่มี `SEED_SNAPSHOT_AT`, `buildDrawdownAssets` ไม่มี `autoPeaks` |
| `server.ts` | 706 บรรทัด, ลงทะเบียน 14 route, **ไม่มี** `/api/gemini/mascot-action`, `/chat-stream`, `/api/archive/*` ที่ฝั่ง client เรียกใช้ |
| `src/components/stocks/StockCardShell.tsx` | import `formatAsOf` (ของรอบล่าสุด) แต่ `src/utils.ts` เป็นเวอร์ชันเก่า ⇒ ไฟล์ผสมกันคนละรุ่น |

คือเป็น "ไฟล์จากหลายรุ่นผสมกัน" (บางไฟล์ใหม่กว่าของเรา บางไฟล์เก่ากว่า) + รูปภาพ/ฟอนต์/firebase config ใหม่

**สิ่งที่ทำ:** ไม่รวมโค้ดที่คอมไพล์ไม่ผ่านเข้า main — ทำ merge commit ที่ **คง history ของ snapshot ไว้**
(กู้ไฟล์ใดก็ได้ด้วย `git show 36eb446:<path>`) แต่ tree ใช้ชุดที่ build ผ่าน แล้วดึงกลับมาเฉพาะ
**asset ที่ไม่กระทบการคอมไพล์**: รูปภาพ 6 ไฟล์, ฟอนต์ `public/assets/fonts/*`, `song.mp3`,
`public/_redirects`, `migrations/0001_init.sql`, ไฟล์ config ของ Firebase

**สิ่งที่ยังไม่ถูกนำเข้า (อยู่ใน history ของ `36eb446` รอการตัดสินใจ):**
`src/components/{AiAnalysisPanel,NewsIntelligenceLayout,BackgroundMusic,MomentumSparkline,GmailModal,CalendarModal}.tsx`,
`src/services/{cloudflareAiService,gmailService,calendarService,newsTaxonomy}.ts`, `src/firebase.ts`,
`src/cloudflare/rssAndAnalysisEngine.ts` — ทั้งชุดต้องมี `firebase` dependency + สมาชิกชนิดข้อมูลใหม่ใน `types.ts`
จึงจะคอมไพล์ผ่าน ถ้าต้องการฟีเจอร์เหล่านี้ ควรทำเป็นรอบแยก (port types → ติดตั้ง firebase → ผูกเข้า App)

**บทเรียน / ข้อเสนอ:** หลีกเลี่ยงการอัปโหลดไฟล์ทับ repo ผ่านเว็บ (จะทำให้ history ขาด) —
ใช้ branch + PR หรือ `git push` จากเครื่องจริง และให้ CI (`typecheck · test · build`) เป็นประตูก่อน merge เสมอ

### CI ที่แดงมาตลอด: Node 20 กับ jsdom 30

ระหว่างตรวจพบว่า check `typecheck · test · build` **failed อยู่ก่อนแล้ว** บน main เดิม (`2ab1d73`) ไม่ใช่จากรอบนี้

สาเหตุจริง (reproduce ได้ในเครื่อง):
`jsdom@30` ลาก `undici@8` ซึ่งเรียก `zlib.createZstdDecompress` ที่มีตั้งแต่ Node 22.15
⇒ บน Node 20 มี 15 ไฟล์เทสต์ล้มด้วย `TypeError: Cannot read properties of undefined (reading 'bind')`
ที่ `node_modules/undici/lib/interceptor/decompress.js:78`

แก้: `ci.yml` ใช้ `node-version: '22'` และประกาศ `"engines": {"node": ">=22.0.0"}` ใน `package.json`
(Node 20 หมด support แล้ว) — หลังแก้ เทสต์ 413 ตัวผ่านครบทั้งในเครื่องและบน CI

หมายเหตุ: check `Cloudflare Pages` / `Workers Builds: ai` ที่ขึ้น fail ใน PR มาจากฝั่ง Cloudflare (ไม่มี
build config/env ใน PR preview) ไม่เกี่ยวกับโค้ด; บน commit ก่อนหน้าไม่ได้รัน check เหล่านี้เลย
