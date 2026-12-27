import express from "express";
import cors from "cors";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const { Pool } = pg;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 9843,
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || 9843111311,
    database: process.env.DB_NAME || "student_db"
});
// Create students table
await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        age INT NOT NULL
    )
`);

// Get all students
app.get("/students", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM students ORDER BY id");
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch students" });
    }
});

// Add student
app.post("/students", async (req, res) => {
    try {
        const { name, age } = req.body;

        const result = await pool.query(
            "INSERT INTO students (name, age) VALUES ($1, $2) RETURNING *",
            [name, age]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ error: "Failed to add student" });
    }
});

// Delete student
app.delete("/students/:id", async (req, res) => {
    try {
        const result = await pool.query(
            "DELETE FROM students WHERE id = $1 RETURNING *",
            [req.params.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Student not found" });
        }

        res.json({ message: "Student deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete student" });
    }
});

app.listen(3000, "0.0.0.0", () => {
    console.log("Server running on port 3000");
});// Writable layer test
