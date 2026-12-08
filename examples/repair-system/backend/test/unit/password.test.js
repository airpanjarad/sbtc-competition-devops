// Unit Test: ทดสอบฟังก์ชันเดี่ยว ๆ ไม่ต้องใช้ฐานข้อมูล
const { hashPassword, verifyPassword } = require('../../src/utils/password');
const { paginate } = require('../../src/utils/response');

describe('password utils', () => {
  test('UT-001: hash แล้วตรวจด้วยรหัสเดิมต้องผ่าน', () => {
    const stored = hashPassword('12345678');
    expect(stored.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword('12345678', stored)).toBe(true);
  });

  test('UT-002: รหัสผิดต้องไม่ผ่าน', () => {
    const stored = hashPassword('12345678');
    expect(verifyPassword('wrong-pass', stored)).toBe(false);
  });

  test('UT-003: hash รหัสเดียวกัน 2 ครั้งต้องได้ค่าไม่เหมือนกัน (มี salt)', () => {
    expect(hashPassword('12345678')).not.toBe(hashPassword('12345678'));
  });

  test('UT-004: ค่า hash เสียรูปแบบต้องไม่ผ่านและไม่ error', () => {
    expect(verifyPassword('12345678', 'not-a-hash')).toBe(false);
    expect(verifyPassword('12345678', null)).toBe(false);
  });
});

describe('paginate', () => {
  test('UT-005: ค่าเริ่มต้น page=1 limit=10', () => {
    expect(paginate({})).toEqual({ page: 1, limit: 10, offset: 0 });
  });

  test('UT-006: คำนวณ offset และจำกัด limit ไม่เกิน 100', () => {
    expect(paginate({ page: '3', limit: '20' })).toEqual({ page: 3, limit: 20, offset: 40 });
    expect(paginate({ page: '-5', limit: '999' })).toEqual({ page: 1, limit: 100, offset: 0 });
  });
});
