// Hash รหัสผ่านด้วย scrypt (มีใน Node อยู่แล้ว ไม่ต้องลงแพ็กเกจเพิ่ม)
// รูปแบบที่เก็บ: scrypt$<salt>$<hash>
const crypto = require('crypto');

const KEY_LENGTH = 64;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const [algorithm, salt, hash] = String(stored || '').split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  // timingSafeEqual: เวลาเปรียบเทียบคงที่ กันการเดารหัสจากเวลาตอบสนอง
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

module.exports = { hashPassword, verifyPassword };
