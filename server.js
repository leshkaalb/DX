const express = require('express');
const session = require('express-session');
const mysql = require('mysql2');
const path = require('path');

const app = express();

// ============================================================
// ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ
// ============================================================
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root123', 
  database: 'korochki'
});

db.connect(function (err) {
  if (err) {
    console.error('ОШИБКА подключения к БД:', err.message);
    process.exit(1);
  }
  console.log('✓ Подключено к MySQL');
});

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'korochki_secret_2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Проверка авторизации
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Необходима авторизация' });
  }
  next();
}

// Проверка прав администратора
function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Нет прав доступа' });
  }
  next();
}

// ============================================================
// API: ОБЩИЕ
// ============================================================

// Получить текущего пользователя
app.get('/api/me', function (req, res) {
  if (req.session.user) {
    res.json(req.session.user);
  } else {
    res.json(null);
  }
});

// Регистрация
app.post('/api/register', function (req, res) {
  let login = req.body.login;
  let password = req.body.password;
  let full_name = req.body.full_name;
  let phone = req.body.phone;
  let email = req.body.email;

  let sql = 'INSERT INTO users (login, password, full_name, phone, email) VALUES (?, ?, ?, ?, ?)';
  db.query(sql, [login, password, full_name, phone, email], function (err) {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.json({ error: 'Этот логин уже занят' });
      }
      return res.json({ error: 'Ошибка сервера: ' + err.message });
    }
    res.json({ success: true });
  });
});

// Авторизация
app.post('/api/login', function (req, res) {
  let login = req.body.login;
  let password = req.body.password;

  db.query('SELECT * FROM users WHERE login = ? AND password = ?', [login, password], function (err, rows) {
    if (err) return res.json({ error: 'Ошибка сервера' });
    if (rows.length === 0) return res.json({ error: 'Неверный логин или пароль' });

    req.session.user = {
      id: rows[0].id,
      login: rows[0].login,
      role: rows[0].role
    };
    res.json({ success: true, role: rows[0].role });
  });
});

// Выход
app.post('/api/logout', function (req, res) {
  req.session.destroy(function () {
    res.json({ success: true });
  });
});

// ============================================================
// API: КУРСЫ
// ============================================================

app.get('/api/courses', function (req, res) {
  db.query('SELECT * FROM courses', function (err, rows) {
    if (err) return res.json({ error: 'Ошибка получения курсов' });
    res.json(rows);
  });
});

// ============================================================
// API: ЗАЯВКИ (пользователь)
// ============================================================

// Создать заявку
app.post('/api/applications', requireAuth, function (req, res) {
  let user_id = req.session.user.id;
  let course_id = req.body.course_id;
  let app_date = req.body.app_date;
  let payment_method = req.body.payment_method;

  let sql = 'INSERT INTO applications (user_id, course_id, app_date, payment_method) VALUES (?, ?, ?, ?)';
  db.query(sql, [user_id, course_id, app_date, payment_method], function (err) {
    if (err) return res.json({ error: 'Ошибка создания заявки' });
    res.json({ success: true });
  });
});

// Мои заявки
app.get('/api/applications', requireAuth, function (req, res) {
  let user_id = req.session.user.id;
  let sql = `
    SELECT a.id, c.name AS course, a.app_date, a.payment_method, a.status, a.review
    FROM applications a
    JOIN courses c ON a.course_id = c.id
    WHERE a.user_id = ?
    ORDER BY a.created_at DESC
  `;
  db.query(sql, [user_id], function (err, rows) {
    if (err) return res.json({ error: 'Ошибка получения заявок' });
    res.json(rows);
  });
});

// Оставить отзыв
app.post('/api/applications/:id/review', requireAuth, function (req, res) {
  let review = req.body.review;
  let id = req.params.id;
  let user_id = req.session.user.id;

  let sql = "UPDATE applications SET review = ? WHERE id = ? AND user_id = ? AND status = 'Обучение завершено'";
  db.query(sql, [review, id, user_id], function (err, result) {
    if (err) return res.json({ error: 'Ошибка сервера' });
    if (result.affectedRows === 0) return res.json({ error: 'Нельзя оставить отзыв: статус не подходит' });
    res.json({ success: true });
  });
});

// ============================================================
// API: АДМИНИСТРАТОР
// ============================================================

// Все заявки с фильтром и пагинацией
app.get('/api/admin/applications', requireAdmin, function (req, res) {
  let status = req.query.status || 'all';
  let page = parseInt(req.query.page) || 1;
  let limit = 5;
  let offset = (page - 1) * limit;

  let where = '';
  let params = [];
  if (status !== 'all') {
    where = 'WHERE a.status = ?';
    params.push(status);
  }

  let countSql = 'SELECT COUNT(*) AS total FROM applications a ' + where;
  db.query(countSql, params, function (err, countRows) {
    if (err) return res.json({ error: 'Ошибка подсчёта' });

    let total = countRows[0].total;
    let pages = Math.ceil(total / limit);

    let sql = `
      SELECT a.id, u.login, u.full_name, c.name AS course,
             a.app_date, a.payment_method, a.status, a.review
      FROM applications a
      JOIN users u ON a.user_id = u.id
      JOIN courses c ON a.course_id = c.id
      ${where}
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `;
    db.query(sql, [...params, limit, offset], function (err, rows) {
      if (err) return res.json({ error: 'Ошибка получения заявок' });
      res.json({ rows: rows, total: total, pages: pages, currentPage: page });
    });
  });
});

// Сменить статус заявки
app.put('/api/admin/applications/:id/status', requireAdmin, function (req, res) {
  let status = req.body.status;
  let validStatuses = ['Новая', 'Идет обучение', 'Обучение завершено'];

  if (!validStatuses.includes(status)) {
    return res.json({ error: 'Недопустимый статус' });
  }

  db.query('UPDATE applications SET status = ? WHERE id = ?', [status, req.params.id], function (err) {
    if (err) return res.json({ error: 'Ошибка обновления статуса' });
    res.json({ success: true });
  });
});

// ============================================================
// ЗАПУСК СЕРВЕРА
// ============================================================
app.listen(3000, function () {
  console.log('✓ Сервер запущен: http://localhost:3000');
});
