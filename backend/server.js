import express from "express";
import cors from "cors";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const { Pool } = pg;

app.use(cors());
app.use(express.json());

// Use Neon in production and the existing local PostgreSQL settings in Docker.
const pool = new Pool(
    process.env.DATABASE_URL
        ? {
              connectionString: process.env.DATABASE_URL,
              ssl: { rejectUnauthorized: false }
          }
        : {
              host: process.env.DB_HOST || "localhost",
              port: Number(process.env.DB_PORT || 9843),
              user: process.env.DB_USER || "postgres",
              password: process.env.DB_PASSWORD,
              database: process.env.DB_NAME || "student_db"
          }
);

// The Neon students table is provisioned separately. Do not run CREATE TABLE
// in Vercel serverless requests: multiple cold starts can race in PostgreSQL.
// Keep automatic table creation for the single local Docker backend instance.
if (!process.env.VERCEL) {
    let tableReady;
    async function ensureStudentsTable() {
        if (!tableReady) {
            tableReady = pool.query(`
                CREATE TABLE IF NOT EXISTS students (
                    id SERIAL PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    age INT NOT NULL
                )
            `).catch((error) => {
                tableReady = undefined;
                throw error;
            });
        }
        return tableReady;
    }

    app.use(async (req, res, next) => {
        try {
            await ensureStudentsTable();
            next();
        } catch (error) {
            console.error("Database initialization failed:", error.message);
            res.status(500).json({ error: "Database is unavailable" });
        }
    });
}

// Vercel exposes this function below /api; strip that prefix so the same
// Express routes continue to work locally in Docker.
app.use((req, res, next) => {
    if (req.url === "/api") req.url = "/";
    else if (req.url.startsWith("/api/")) req.url = req.url.slice(4);
    next();
});

app.get("/students", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM students ORDER BY id");
        res.json(result.rows);
    } catch (error) {
        console.error("Failed to fetch students:", error.message);
        res.status(500).json({ error: "Failed to fetch students" });
    }
});

app.post("/students", async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const age = Number(req.body.age);

        if (!name || name.length > 100 || !Number.isInteger(age) || age < 1 || age > 150) {
            return res.status(400).json({ error: "Enter a valid name and age (1–150)" });
        }

        const result = await pool.query(
            "INSERT INTO students (name, age) VALUES ($1, $2) RETURNING *",
            [name, age]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error("Failed to add student:", error.message);
        res.status(500).json({ error: "Failed to add student" });
    }
});

app.delete("/students/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ error: "Invalid student ID" });
        }

        const result = await pool.query(
            "DELETE FROM students WHERE id = $1 RETURNING *",
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Student not found" });
        }

        res.json({ message: "Student deleted successfully" });
    } catch (error) {
        console.error("Failed to delete student:", error.message);
        res.status(500).json({ error: "Failed to delete student" });
    }
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

// Keep the existing Docker/local server behaviour. Vercel imports the app
// from api/index.js and manages the serverless HTTP listener itself.
if (!process.env.VERCEL) {
    const port = Number(process.env.PORT || 3000);
    app.listen(port, "0.0.0.0", () => {
        console.log(`Server running on port ${port}`);
    });
}

export default app;
