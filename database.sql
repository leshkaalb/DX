-- ============================================================
-- БАЗА ДАННЫХ: korochki
-- Портал "Корочки.есть" — запись на онлайн-курсы
-- ============================================================

CREATE DATABASE IF NOT EXISTS korochki
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE korochki;

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  login       VARCHAR(50)  UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  full_name   VARCHAR(100) NOT NULL,
  phone       VARCHAR(20)  NOT NULL,
  email       VARCHAR(100) NOT NULL,
  role        ENUM('user', 'admin') DEFAULT 'user',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Таблица курсов
CREATE TABLE IF NOT EXISTS courses (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Таблица заявок
CREATE TABLE IF NOT EXISTS applications (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  course_id       INT NOT NULL,
  app_date        VARCHAR(10) NOT NULL,
  payment_method  VARCHAR(20) NOT NULL,
  status          VARCHAR(30) DEFAULT 'Новая',
  review          TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)   REFERENCES users(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Начальные данные
-- ============================================================

-- Курсы
INSERT INTO courses (name) VALUES
  ('Основы алгоритмизации и программирования'),
  ('Основы веб-дизайна'),
  ('Основы проектирования баз данных');

-- Администратор (логин: Admin, пароль: albakova)
INSERT INTO users (login, password, full_name, phone, email, role) VALUES
  ('Admin', 'albakova', 'Администратор Системы', '8(000)000-00-00', 'admin@korochki.ru', 'admin');
