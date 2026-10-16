const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();

// Create 'data' directory if it doesn't exist (important for Docker volumes)
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'altufiev.db');
const db = new sqlite3.Database(dbPath);

// Initialize table and ensure required columns exist
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS user_plans (name TEXT, plan TEXT, due_date TEXT, completed INTEGER DEFAULT 0)");
    db.run("ALTER TABLE user_plans ADD COLUMN due_date TEXT", () => {});
    db.run("ALTER TABLE user_plans ADD COLUMN completed INTEGER DEFAULT 0", () => {});
});

// Helper to escape HTML characters for security
function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Middleware for parsing form data and JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Confirm and Save Data
app.post('/confirm', (req, res) => {
    const { name, plan, due_date } = req.body;

    const query = `INSERT INTO user_plans (name, plan, due_date, completed) VALUES (?, ?, ?, 0)`;
    db.run(query, [name, plan, due_date || ''], (err) => {
        if (err) {
            return res.status(500).send("Ошибка базы данных: Не удалось сохранить план.");
        }
        res.send(`
            <!DOCTYPE html>
            <html lang="ru">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Планировщик с Алёнушкой — Успешно</title>
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px 20px; background-color: #f4f4f9; display: flex; justify-content: center; }
                    .card { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); width: 100%; max-width: 450px; }
                    h1 { font-size: 20px; color: #28a745; margin-top: 0; }
                    p { margin: 12px 0; font-size: 15px; color: #333; }
                    hr { border: none; border-top: 1px solid #eee; margin: 20px 0; }
                    a { display: inline-block; padding: 10px 16px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; font-weight: 500; }
                    a:hover { background-color: #0056b3; }
                </style>
            </head>
            <body>
                <div class="card">
                    <h1>Планировщик с Алёнушкой — Успешно!</h1>
                    <p><strong>Имя:</strong> ${escapeHtml(name)}</p>
                    <p><strong>План:</strong> ${escapeHtml(plan)}</p>
                    <p><strong>Дата выполнения:</strong> ${escapeHtml(due_date || 'Не указана')}</p>
                    <hr>
                    <a href="/">← Зарегистрировать ещё один план</a>
                </div>
            </body>
            </html>
        `);
    });
});

// Route to get all plans
app.get('/wishes', (req, res) => {
    db.all("SELECT rowid AS id, name, plan, due_date, completed FROM user_plans", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: "Ошибка базы данных: " + err.message });
            return;
        }
        res.json(rows);
    });
});

// Route to toggle completion status
app.post('/toggle-complete', (req, res) => {
    const { id, completed } = req.body;
    const isCompleted = completed ? 1 : 0;
    db.run("UPDATE user_plans SET completed = ? WHERE rowid = ?", [isCompleted, id], function(err) {
        if (err) {
            res.status(500).json({ error: "Ошибка базы данных: Не удалось обновить статус." });
            return;
        }
        res.json({ success: true, id, completed: isCompleted });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Планировщик с Алёнушкой запущен на http://localhost:${PORT}`);
});
