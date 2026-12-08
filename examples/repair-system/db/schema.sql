SET NAMES utf8mb4;

-- ผู้ใช้ทุกระดับ แยกด้วย role
CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  full_name      VARCHAR(100) NOT NULL,
  role           ENUM('admin','technician','user') NOT NULL DEFAULT 'user',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- หมวดหมู่งานซ่อม
CREATE TABLE categories (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- คำขอแจ้งซ่อม (ตารางหลัก)
CREATE TABLE repair_requests (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(150) NOT NULL,
  description    TEXT NULL,
  status         ENUM('pending','in_progress','done') NOT NULL DEFAULT 'pending',
  category_id    INT UNSIGNED NOT NULL,
  requester_id   INT UNSIGNED NOT NULL,
  technician_id  INT UNSIGNED NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_category   FOREIGN KEY (category_id)   REFERENCES categories(id),
  CONSTRAINT fk_requests_requester  FOREIGN KEY (requester_id)  REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_technician FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_requests_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ไฟล์แนบของคำขอ (1 คำขอมีได้หลายไฟล์)
CREATE TABLE attachments (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id     INT UNSIGNED NOT NULL,
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(255) NOT NULL,
  mime_type      VARCHAR(100) NOT NULL,
  size_bytes     INT UNSIGNED NOT NULL,
  uploaded_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attachments_request FOREIGN KEY (request_id) REFERENCES repair_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- (เฉพาะแข่ง IoT) ข้อมูลเซนเซอร์ — ดู 03 §4
CREATE TABLE sensor_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id    VARCHAR(50)   NOT NULL,
  temperature  DECIMAL(5,2)  NOT NULL,
  humidity     DECIMAL(5,2)  NULL,
  pressure     DECIMAL(7,2)  NOT NULL,
  altitude     DECIMAL(7,2)  NULL,
  recorded_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sensor_logs_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ข้อมูลตัวอย่าง: รหัสผ่านทุกบัญชี = 12345678 (hash แบบ scrypt ที่ backend ใช้ — ดู 05 §2.3)
INSERT INTO users (username, password_hash, full_name, role) VALUES
 ('admin', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'ผู้ดูแลระบบ', 'admin'),
 ('tech1', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'ช่างสมชาย', 'technician'),
 ('user1', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'สมหญิง ใจดี', 'user');

INSERT INTO categories (name) VALUES ('ไฟฟ้า'), ('ประปา'), ('คอมพิวเตอร์'), ('อาคารสถานที่');

INSERT INTO repair_requests (title, description, status, category_id, requester_id, technician_id) VALUES
 ('หลอดไฟห้อง 301 ดับ', 'ดับ 2 หลอด', 'pending', 1, 3, NULL),
 ('ก๊อกน้ำห้องน้ำชาย รั่ว', 'น้ำหยดตลอดเวลา', 'in_progress', 2, 3, 2),
 ('คอมพิวเตอร์ห้อง Lab 2 เปิดไม่ติด', 'เครื่องที่ 5', 'done', 3, 3, 2);
