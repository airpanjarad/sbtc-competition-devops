// จุดเริ่มโปรแกรม: แยกจาก app.js เพื่อให้ test เรียก app ได้โดยไม่ต้องเปิดพอร์ตจริง
const app = require('./app');

const PORT = process.env.PORT || 7000;

app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
});
