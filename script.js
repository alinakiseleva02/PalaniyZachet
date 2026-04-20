// Ключи для localStorage
const USERS_KEY = 'minesweeper_users';
const SESSION_KEY = 'minesweeper_session';
const LEADERBOARD_KEY = 'minesweeper_leaderboard';

// Инициализация данных
function initData() {
    if (!localStorage.getItem(USERS_KEY)) {
        localStorage.setItem(USERS_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(LEADERBOARD_KEY)) {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify({
            easy: [],
            medium: [],
            hard: []
        }));
    }
}

// Сохранение результата
function saveScore(username, difficulty, moves, time) {
    const leaderboard = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    leaderboard[difficulty].push({
        username,
        moves,
        time,
        date: new Date().toISOString()
    });
    // Сортируем по ходам, потом по времени
    leaderboard[difficulty].sort((a, b) => {
        if (a.moves !== b.moves) return a.moves - b.moves;
        return a.time - b.time;
    });
    // Оставляем топ-10
    leaderboard[difficulty] = leaderboard[difficulty].slice(0, 10);
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard));
}

// Получение таблицы лидеров
function getLeaderboard(difficulty) {
    const leaderboard = JSON.parse(localStorage.getItem(LEADERBOARD_KEY));
    return leaderboard[difficulty] || [];
}

// Регистрация
function register(username, password) {
    const users = JSON.parse(localStorage.getItem(USERS_KEY));
    if (users.find(u => u.username === username)) {
        return { success: false, error: 'Пользователь уже существует' };
    }
    users.push({ username, password });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { success: true };
}

// Вход
function login(username, password) {
    const users = JSON.parse(localStorage.getItem(USERS_KEY));
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
        localStorage.setItem(SESSION_KEY, username);
        return { success: true };
    }
    return { success: false, error: 'Неверное имя или пароль' };
}

// Выход
function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
}

// Проверка сессии
function checkSession() {
    const session = localStorage.getItem(SESSION_KEY);
    if (!session && window.location.pathname.includes('game.html')) {
        window.location.href = 'index.html';
    }
    return session;
}

// Обработчики для страницы входа
if (document.getElementById('login-form')) {
    initData();
    
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('login-form').classList.remove('active');
            document.getElementById('register-form').classList.remove('active');
            document.getElementById(`${btn.dataset.tab}-form`).classList.add('active');
        });
    });
    
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const result = login(username, password);
        if (result.success) {
            window.location.href = 'game.html';
        } else {
            document.getElementById('login-error').textContent = result.error;
        }
    });
    
    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const result = register(username, password);
        if (result.success) {
            alert('Регистрация успешна! Теперь войдите.');
            document.getElementById('reg-username').value = '';
            document.getElementById('reg-password').value = '';
            document.querySelector('.tab-btn[data-tab="login"]').click();
        } else {
            document.getElementById('reg-error').textContent = result.error;
        }
    });
}

// Экспорт функций для game-script.js
window.saveScore = saveScore;
window.getLeaderboard = getLeaderboard;
window.checkSession = checkSession;
window.logout = logout;