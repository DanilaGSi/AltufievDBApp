const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const fs = require('fs');

// Create 'data' directory if it doesn't exist (important for Docker volumes)
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const dbPath = path.join(dataDir, 'altufiev.db');
const db = new sqlite3.Database(dbPath);

// Initialize AltufievDBapp Table
db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS user_plans (name TEXT, plan TEXT)");
});

// Middleware for parsing form data
app.use(express.urlencoded({ extended: true }));

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Confirm and Save Data
app.post('/confirm', (req, res) => {
    const { name, plan } = req.body;

    const query = `INSERT INTO user_plans (name, plan) VALUES (?, ?)`;
    db.run(query, [name, plan], (err) => {
        if (err) {
            return res.send("Database Error: Could not save plan.");
        }
        res.send(`
            <h1>AltufievDBapp - Success!</h1>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Plan:</strong> ${plan}</p>
            <hr>
            <a href="/">Register another plan</a>
        `);
    });
});

// New route to get all wishes
app.get('/wishes', (req, res) => {
    db.all("SELECT * FROM user_plans", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows); // Send the data as JSON
    });
});


const PORT = 3000;
app.listen(PORT, () => {
    console.log(`AltufievDBapp is running at http://localhost:${PORT}`);
});
