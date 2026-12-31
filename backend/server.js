
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3001;

const db = new Pool({
  connectionString: process.env.DATABASE_URL
});

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ mensagem: "SmartCRM 360 API funcionando!" });
});

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok", banco: "conectado" });
  } catch {
    res.status(503).json({ erro: "Banco indisponivel" });
  }
});

app.get("/api/clientes", async (req, res) => {
  try {
    const resultado = await db.query(
      "SELECT id, nome, email, telefone, empresa FROM clientes ORDER BY id DESC LIMIT 100"
    );
    res.json(resultado.rows);
  } catch {
    res.status(500).json({ erro: "Erro ao buscar clientes" });
  }
});

app.post("/api/clientes", async (req, res) => {
  const { nome, email, telefone, empresa } = req.body || {};

  if (
    typeof nome !== "string" ||
    !nome.trim() ||
    nome.length > 150 ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 255 ||
    (telefone != null &&
      (typeof telefone !== "string" || telefone.length > 30)) ||
    (empresa != null &&
      (typeof empresa !== "string" || empresa.length > 150))
  ) {
    return res.status(400).json({ erro: "Dados invalidos" });
  }

  try {
    const resultado = await db.query(
      `INSERT INTO clientes (nome, email, telefone, empresa)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email, telefone, empresa`,
      [
        nome.trim(),
        email.trim().toLowerCase(),
        telefone || null,
        empresa || null
      ]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    if (erro.code === "23505") {
      return res.status(409).json({ erro: "Email ja cadastrado" });
    }

    res.status(500).json({ erro: "Erro ao cadastrar cliente" });
  }
});

app.listen(PORT, () => {
  console.log(`SmartCRM 360 rodando na porta ${PORT}`);
});
