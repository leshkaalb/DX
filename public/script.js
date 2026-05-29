// ============================================================
// ОБЩИЕ УТИЛИТЫ — script.js
// Подключается на всех страницах
// ============================================================

// Получить текущего пользователя из сессии
async function getMe() {
  try {
    let resp = await fetch('/api/me');
    return await resp.json();
  } catch (e) {
    return null;
  }
}

// Перенаправить на логин, если не авторизован
async function requireAuth() {
  let user = await getMe();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

// Перенаправить на логин, если не администратор
async function requireAdmin() {
  let user = await getMe();
  if (!user || user.role !== 'admin') {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

// Выйти из аккаунта
async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = 'login.html';
}

// Обновить шапку навигации в зависимости от авторизации
async function updateNav() {
  let user = await getMe();
  let navLinks = document.getElementById('nav-links');
  if (!navLinks) return;

  if (!user) {
    navLinks.innerHTML = `
      <a href="index.html">Главная</a>
      <a href="login.html">Войти</a>
      <a href="register.html">Регистрация</a>
    `;
  } else if (user.role === 'admin') {
    navLinks.innerHTML = `
      <a href="admin.html">Панель админа</a>
      <span style="color:rgba(255,255,255,0.7); font-size:0.85rem;">${user.login}</span>
      <button onclick="logout()">Выйти</button>
    `;
  } else {
    navLinks.innerHTML = `
      <a href="index.html">Главная</a>
      <a href="application.html">Подать заявку</a>
      <a href="profile.html">Мои заявки</a>
      <span style="color:rgba(255,255,255,0.7); font-size:0.85rem;">${user.login}</span>
      <button onclick="logout()">Выйти</button>
    `;
  }
}

// Показать сообщение об ошибке под полем
function showFieldError(fieldId, message) {
  let field = document.getElementById(fieldId);
  let errEl = document.getElementById(fieldId + '-error');
  if (field) field.classList.add('is-error');
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.add('show');
  }
}

// Убрать ошибку у поля
function clearFieldError(fieldId) {
  let field = document.getElementById(fieldId);
  let errEl = document.getElementById(fieldId + '-error');
  if (field) field.classList.remove('is-error');
  if (errEl) errEl.classList.remove('show');
}

// Получить значение Badge статуса
function statusBadge(status) {
  if (status === 'Новая')              return '<span class="badge badge-new">Новая</span>';
  if (status === 'Идет обучение')      return '<span class="badge badge-learning">Идет обучение</span>';
  if (status === 'Обучение завершено') return '<span class="badge badge-done">Обучение завершено</span>';
  return '<span class="badge">' + status + '</span>';
}

// Запустить обновление навигации при загрузке любой страницы
document.addEventListener('DOMContentLoaded', function () {
  updateNav();
});
