// Integration Test: ยิง HTTP เข้า Express จริง + ฐานข้อมูลจริง (ใน pipeline ใช้ MariaDB ชั่วคราว)
// ต้องมีข้อมูลตัวอย่างจาก db/schema.sql (admin / user1 / tech1 รหัส 12345678)
const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/db');

async function login(username, password = '12345678') {
  const res = await request(app).post('/api/auth/login').send({ username, password });
  return res.body.data?.token;
}

afterAll(async () => {
  await pool.end(); // ปิด connection ไม่งั้น Jest ไม่จบ
});

describe('Auth API', () => {
  test('IT-001: login ถูกต้องได้ token และข้อมูลผู้ใช้', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: '12345678' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('admin');
  });

  test('IT-002: รหัสผ่านผิดได้ 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.status).toBe('error');
  });

  test('IT-003: กรอกไม่ครบได้ 400 พร้อมรายการ field', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: '' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['username', 'password']));
  });
});

describe('Repair Request API', () => {
  test('IT-004: ไม่ส่ง token ได้ 401', async () => {
    const res = await request(app).get('/api/requests');
    expect(res.status).toBe(401);
  });

  test('IT-005: user สร้างคำขอพร้อมไฟล์แนบ แล้วเห็นในรายการของตัวเอง', async () => {
    const token = await login('user1');
    const created = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'แอร์ห้องประชุมไม่เย็น')
      .field('category_id', '4')
      .field('description', 'ทดสอบจาก integration test')
      .attach('file', Buffer.from('%PDF-1.4 test'), { filename: 'test.pdf', contentType: 'application/pdf' });
    expect(created.status).toBe(201);

    const detail = await request(app)
      .get(`/api/requests/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.attachments).toHaveLength(1);

    const list = await request(app)
      .get('/api/requests?search=แอร์&page=1&limit=5')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.items.some((r) => r.id === created.body.data.id)).toBe(true);
  });

  test('IT-006: หัวข้อสั้นเกินได้ 400', async () => {
    const token = await login('user1');
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${token}`)
      .field('title', 'abc')
      .field('category_id', '1');
    expect(res.status).toBe(400);
  });

  test('IT-007: user เรียก API ของ admin ได้ 403', async () => {
    const token = await login('user1');
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('IT-008: id ที่ไม่มีอยู่ได้ 404', async () => {
    const token = await login('admin');
    const res = await request(app).get('/api/requests/999999').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
