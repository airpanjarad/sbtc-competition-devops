# 07 — ข้อ 4.6 (ต่อ): Testing, Git Branch Strategy, ความสมบูรณ์ของระบบ

| เกณฑ์ | คะแนน (ไม่มี IoT / มี IoT) | หัวข้อ |
|---|---|---|
| Test ขั้นพื้นฐานใน Pipeline: Unit / Integration อย่างละ 1 case | 1 / 1 | §1 |
| E2E Test ทดสอบ workflow ตั้งแต่ต้นจนจบ | 2 / 1 | §2 |
| ใช้ Git + Branch Strategy แยกบทบาท Backend / Frontend / DevOps (merge) | 1 / 1 | §3 |
| ความสมบูรณ์ของระบบทั้งหมด | 3 / 2 | §4 |

---

## 1. Unit + Integration Test (1 คะแนน)

ใช้ **Jest + Supertest** (อยู่ในรายการแพ็กเกจที่กรรมการเตรียม) — ไฟล์จริงอยู่ที่ [`examples/repair-system/backend/test/`](../examples/repair-system/backend/test/)

| ชนิด | ทดสอบอะไร | ต้องใช้ DB ไหม | ไฟล์ |
|---|---|---|---|
| **Unit** | ฟังก์ชันเดี่ยว เช่น hash/verify รหัสผ่าน, paginate | ไม่ | `test/unit/password.test.js` (6 cases) |
| **Integration** | ยิง HTTP เข้า API จริง ผ่าน middleware + validator + DB | ใช่ | `test/integration/api.test.js` (8 cases) |

**Unit test (ตัวอย่าง)**
```js
const { hashPassword, verifyPassword } = require('../../src/utils/password');

test('UT-001: hash แล้วตรวจด้วยรหัสเดิมต้องผ่าน', () => {
  const stored = hashPassword('12345678');
  expect(verifyPassword('12345678', stored)).toBe(true);
});
test('UT-002: รหัสผิดต้องไม่ผ่าน', () => {
  expect(verifyPassword('wrong-pass', hashPassword('12345678'))).toBe(false);
});
```
**Integration test (ตัวอย่าง)** — `supertest` เรียก `app` โดยไม่ต้องเปิดพอร์ตจริง (นี่คือเหตุผลที่แยก `app.js` กับ `server.js`)
```js
const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/db');
afterAll(() => pool.end());                      // ปิด connection ไม่งั้น Jest ค้าง

test('IT-001: login ถูกต้องได้ token', async () => {
  const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: '12345678' });
  expect(res.status).toBe(200);
  expect(res.body.data.token).toBeDefined();
});
test('IT-004: ไม่ส่ง token ได้ 401', async () => {
  expect((await request(app).get('/api/requests')).status).toBe(401);
});
test('IT-005: สร้างคำขอพร้อมไฟล์แนบ', async () => {
  const token = (await request(app).post('/api/auth/login').send({ username: 'user1', password: '12345678' })).body.data.token;
  const res = await request(app).post('/api/requests').set('Authorization', `Bearer ${token}`)
    .field('title', 'แอร์ห้องประชุมไม่เย็น').field('category_id', '4')
    .attach('file', Buffer.from('%PDF-1.4'), { filename: 'test.pdf', contentType: 'application/pdf' });
  expect(res.status).toBe(201);
});
```
**รัน**
```bash
cd backend
npx jest test/unit                 # unit อย่างเดียว ไม่ต้องมี DB
docker compose up -d db            # (ที่ root repo) เปิด MariaDB ก่อนรัน integration
npm test                           # ทั้งหมด: PASS test/unit/... PASS test/integration/...
```
**ใน Pipeline**: stage `test` ใน [02 §10.4](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) สร้าง MariaDB ชั่วคราวที่โหลด `schema.sql` แล้วรัน `npm test` ใน image `backend-test` → กดเข้า job `test` ให้กรรมการดู log `Tests: 14 passed`

> ตั้งชื่อ test เป็นรหัส (UT-001, IT-001) จะได้อ้างอิงตอนนำเสนอง่าย

---

## 2. E2E Test ด้วย Playwright (2 คะแนน, มี IoT = 1)

**E2E** = เปิด browser จริง คลิก/พิมพ์เหมือนผู้ใช้ ตั้งแต่ต้นจนจบ workflow — พิสูจน์ว่า Frontend + Backend + DB ทำงานร่วมกันได้
ไฟล์จริง: [`examples/repair-system/frontend/e2e/`](../examples/repair-system/frontend/e2e/) (ทดสอบผ่านบน Chromium แล้ว)

### 2.1 เทคนิค: ใส่ `data-testid` ใน component
ทำให้ test หา element เจอแน่นอน ไม่พังเมื่อเปลี่ยนข้อความ/สไตล์
```vue
<v-text-field v-model="username" label="ชื่อผู้ใช้" data-testid="username" />
<v-btn type="submit" data-testid="login-btn">เข้าสู่ระบบ</v-btn>
```
> Vuetify วาง `data-testid` ไว้ที่กรอบนอก → ใน test ต้องเจาะเข้าไปที่ `input`: `page.getByTestId('username').locator('input')`

### 2.2 `playwright.config.js`
```js
import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    ignoreHTTPSErrors: true,             // cert ภายในของ Caddy
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
})
```

### 2.3 E2E-001: ผู้ใช้เข้าสู่ระบบสำเร็จ (ตรงตามตัวอย่างในเกณฑ์)
```js
import { test, expect } from '@playwright/test'

test('E2E-001: ผู้ใช้เข้าสู่ระบบสำเร็จ', async ({ page }) => {
  await page.goto('/login')                                          // 1. เปิดหน้า Login
  await page.getByTestId('username').locator('input').fill('admin')  // 2. กรอก username/password
  await page.getByTestId('password').locator('input').fill('12345678')
  await page.getByTestId('login-btn').click()                        // 3. กดปุ่ม Login
  await expect(page).toHaveURL(/\/dashboard/)                        // 4. ระบบพาไปหน้า Dashboard
  await expect(page.getByTestId('page-title')).toHaveText('Dashboard')   // ผลที่คาดหวัง
})
```

### 2.4 E2E-002: ผู้ใช้ส่งข้อมูลสำเร็จ
```js
test('E2E-002: ผู้ใช้ส่งข้อมูลสำเร็จ', async ({ page }) => {
  await page.goto('/login')                                          // 1. Login เข้าระบบ
  await page.getByTestId('username').locator('input').fill('user1')
  await page.getByTestId('password').locator('input').fill('12345678')
  await page.getByTestId('login-btn').click()
  await page.getByTestId('new-request').click()                      // 2. เปิดหน้าเพิ่มข้อมูล
  const title = `E2E ทดสอบแจ้งซ่อม ${Date.now()}`
  await page.getByTestId('title').locator('input').fill(title)       // 3. กรอกข้อมูลในฟอร์ม
  await page.getByTestId('category').click()
  await page.getByRole('option').first().click()
  await page.getByTestId('file').locator('input[type=file]').setInputFiles({
    name: 'evidence.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex')
  })
  await page.getByTestId('save-btn').click()                         // 4. กดปุ่มบันทึก
  await expect(page.getByTestId('snackbar')).toContainText('บันทึกข้อมูลสำเร็จ')   // 5. ข้อความสำเร็จ
  await expect(page.getByText(title)).toBeVisible()                  // ข้อมูลถูกบันทึกจริง
})
```
(มี E2E-003: รหัสผ่านผิดต้องแสดงข้อความแจ้งเตือน เพิ่มให้ด้วย)

### 2.5 รัน E2E
```bash
cd frontend
npx playwright test                                   # รันกับ http://localhost:3000
E2E_BASE_URL=https://app.team01.lab npx playwright test   # รันกับ Production หลัง deploy
npx playwright show-report                            # เปิดรายงาน HTML ให้กรรมการดู
npx playwright test --headed                          # เห็น browser ทำงานจริง (ใช้ตอนนำเสนอ)
npx playwright codegen https://app.team01.lab         # อัดการคลิกเป็นโค้ด test อัตโนมัติ (ช่วยเขียนเร็ว)
```
ผลที่ต้องได้:
```
  ✓  E2E-001: ผู้ใช้เข้าสู่ระบบสำเร็จ (1.2s)
  ✓  E2E-003: รหัสผ่านผิดแสดงข้อความแจ้งเตือน (0.3s)
  ✓  E2E-002: ผู้ใช้ส่งข้อมูลสำเร็จ (1.7s)
  3 passed
```
> E2E ต้องใช้ browser ที่โหลดมาด้วย `npx playwright install chromium` — **ทำในช่วงมีเน็ต** · เกณฑ์ไม่ได้บังคับให้ E2E อยู่ใน pipeline การรันจากเครื่อง dev กับระบบที่ deploy แล้วจึงเพียงพอ และไม่ทำให้ pipeline 4 stage เสี่ยงล้ม

---

## 3. Git Branch Strategy (1 คะแนน)

**เกณฑ์**: ใช้ Git + Branch Strategy กำหนดบทบาท Backend / Frontend / DevOps (merge)

```
main ─────●──────────────●──────────────●────►   (Production: pipeline deploy อัตโนมัติ, push ตรงไม่ได้)
           \            /  \            /
develop ────●──●──●────●────●──●──●────●─────►   (รวมงาน: pipeline build+test)
             \   /  \     /     \   /
feature/backend-*   feature/frontend-*   devops/*
   (B)                  (C)               (A)
```
| Branch | ใครใช้ | กติกา |
|---|---|---|
| `main` | **A (DevOps) merge เท่านั้น** | Protected: ห้าม push ตรง, merge จาก `develop` ผ่าน Merge Request → pipeline ครบ 4 stage แล้ว deploy |
| `develop` | ทุกคน (ผ่าน MR) | branch รวมงาน ใช้ทดสอบ (pipeline build + test) |
| `feature/backend-<งาน>` | B | เช่น `feature/backend-auth`, `feature/backend-upload` |
| `feature/frontend-<งาน>` | C | เช่น `feature/frontend-login`, `feature/frontend-request-list` |
| `devops/<งาน>` | A | เช่น `devops/ci-pipeline`, `devops/compose-prod` |

### 3.1 ตั้งค่าใน GitLab
- **Settings → Repository → Protected branches**: `main` → Allowed to merge: **Maintainers** · Allowed to push and merge: **No one**
- `develop` → Allowed to merge: Developers + Maintainers · Allowed to push: No one (บังคับใช้ MR)
- **Settings → Merge requests** → ✅ Pipelines must succeed (merge ได้เมื่อ test ผ่านเท่านั้น)

### 3.2 คำสั่งที่ใช้จริง
```bash
# A: สร้างโครง repo ครั้งแรก
git clone https://gitlab.team01.lab/team01/repair-system.git
cd repair-system
git switch -c develop
git push -u origin develop

# B: ทำงาน backend
git switch develop && git pull
git switch -c feature/backend-auth
# ... เขียนโค้ด ...
git add backend/
git commit -m "feat(backend): add JWT login and auth middleware"
git push -u origin feature/backend-auth
#   → GitLab: Create merge request → target: develop

# C: ทำงาน frontend แบบเดียวกัน
git switch -c feature/frontend-login
git commit -m "feat(frontend): add login page with role redirect"
git push -u origin feature/frontend-login

# A: รวมงานขึ้น Production
#   GitLab: New merge request → source: develop → target: main → Merge
#   (หรือคำสั่ง)
git switch main && git pull
git merge --no-ff develop -m "release: v1.0"
git push origin main            # ถ้า main ถูก protect ให้ใช้ MR แทน
```
รูปแบบ commit message (Conventional Commits): `feat:` ฟีเจอร์ใหม่ · `fix:` แก้บั๊ก · `docs:` เอกสาร · `ci:` pipeline · `test:` test

**หลักฐานให้กรรมการดู**: `git log --oneline --graph --all` · GitLab → **Code → Repository graph** · **Merge requests** (เห็นใครเปิด ใคร merge) · **Code → Branches**

### 3.3 ลด conflict
- แยกโฟลเดอร์ตามคน (B แก้ `backend/`, C แก้ `frontend/`, A แก้ `.gitlab-ci.yml`, `deploy/`)
- `git pull --rebase` ก่อน push · commit เล็ก ๆ บ่อย ๆ
- แก้ conflict: เปิดไฟล์ใน VSCode → เลือก Accept Current/Incoming/Both → `git add` → `git commit`

---

## 4. ความสมบูรณ์ของระบบ (3 คะแนน, มี IoT = 2)

กรรมการจะดูภาพรวมว่า "ใช้งานได้จริงครบวงจร" → ซ้อมเล่น **สถานการณ์จริง** ต่อหน้ากรรมการบน `https://app.team01.lab` (Production ที่ deploy ด้วย pipeline)

**สคริปต์สาธิต 5 นาที**
1. `user1` login → แจ้งซ่อม "หลอดไฟห้อง 305 ดับ" + แนบรูป → ขึ้น "บันทึกข้อมูลสำเร็จ"
2. `admin` login → Dashboard ตัวเลข "รอดำเนินการ" เพิ่มขึ้น → หน้า คำขอ → มอบหมายให้ `ช่างสมชาย`
3. `tech1` login → เห็นเฉพาะงานของตัวเอง → เปลี่ยนสถานะเป็น "เสร็จแล้ว" + แนบรูปหลังซ่อม
4. `user1` login อีกครั้ง → สถานะเปลี่ยนเป็น "เสร็จแล้ว" แก้ไข/ลบไม่ได้แล้ว
5. **IoT**: เอามือจับ BME280 ให้อุณหภูมิขึ้น → กราฟใน `/iot/line` และ Node-RED Dashboard ขยับ · กดสวิตช์ LED → ไฟที่ ESP32 ติด + แจ้งเตือน "ESP32 ตอบสนองแล้ว"
6. แก้ข้อความเล็ก ๆ ใน frontend → `git push` → pipeline วิ่ง 4 stage → รีเฟรชหน้าเว็บเห็นการเปลี่ยนแปลง (**จุดเด่น DevOps**)

**Checklist ความสมบูรณ์ (ไล่ก่อน 15:30)**
- [ ] ทุกหน้าใช้ผ่านโดเมน HTTPS ไม่มีคำเตือน · ไม่มีหน้าขาว/หน้าที่ error ใน Console (F12)
- [ ] ข้อมูลตัวอย่างพร้อม (หมวดหมู่, ผู้ใช้ 3 role, คำขอหลายสถานะ) — ตารางไม่ว่าง
- [ ] ข้อความทุกจุดเป็นภาษาไทยสม่ำเสมอ · ปุ่มมี loading ตอนกด
- [ ] รีบูต Proxmox แล้วระบบกลับมาเองทั้งหมด (VM onboot + `restart: unless-stopped`)
- [ ] pipeline ล่าสุดบน `main` เขียวทั้ง 4 stage
- [ ] README (API Design) + ไฟล์ออกแบบอยู่ใน repo
