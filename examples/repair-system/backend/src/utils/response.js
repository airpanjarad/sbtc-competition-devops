// รูปแบบ response มาตรฐาน: { status, message, data }
function success(res, data = null, message = 'ดำเนินการสำเร็จ', statusCode = 200) {
  return res.status(statusCode).json({ status: 'success', message, data });
}

// อ่าน page/limit จาก query แล้วคำนวณ offset สำหรับแบ่งหน้า
function paginate(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { success, paginate };
