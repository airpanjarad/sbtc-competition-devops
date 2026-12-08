const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// ตรวจ JWT จาก header "Authorization: Bearer <token>" แล้วเก็บข้อมูลผู้ใช้ไว้ที่ req.user
function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    return next(new AppError(401, 'กรุณาเข้าสู่ระบบ'));
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError'
      ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'
      : 'Token ไม่ถูกต้อง';
    return next(new AppError(401, message));
  }
}

// อนุญาตเฉพาะ role ที่กำหนด เช่น authorize('admin') หรือ authorize('user', 'admin')
function authorize(...roles) {
  return (req, res, next) => (
    roles.includes(req.user?.role) ? next() : next(new AppError(403, 'ไม่มีสิทธิ์เข้าถึง'))
  );
}

module.exports = { authenticate, authorize };
