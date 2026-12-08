// รวมผลตรวจของ express-validator ถ้าไม่ผ่านตอบ 400 พร้อมรายการ field ที่ผิด
const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(new AppError(400, 'ข้อมูลไม่ถูกต้อง', errors));
};
