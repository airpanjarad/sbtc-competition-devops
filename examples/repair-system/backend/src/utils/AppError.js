// Error ที่รู้ HTTP status — โยน (throw) ได้จากทุกที่ แล้ว errorHandler จะแปลงเป็น JSON ให้
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = AppError;
