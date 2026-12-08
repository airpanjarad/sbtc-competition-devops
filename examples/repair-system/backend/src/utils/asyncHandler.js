// ห่อ async route: ถ้า throw/reject จะส่งต่อให้ errorHandler (ไม่ต้องเขียน try/catch ทุก route)
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
