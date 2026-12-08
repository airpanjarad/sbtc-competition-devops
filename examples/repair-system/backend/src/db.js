// Connection pool ของ MariaDB/MySQL — ใช้ร่วมกันทั้งแอป
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'repair_db',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true, // DECIMAL → number (ไม่งั้นได้ string)
  charset: 'utf8mb4'
});

module.exports = pool;
