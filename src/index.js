import express from "express";
import cors from "cors";
import morgan from "morgan";
import { v4 as uuidv4 } from "uuid";
import methodOverride from "method-override";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Archivo JSON donde se guardan los Digimon
const DATA_FILE = path.join(__dirname, "digimons.json");

// Funciones helper para leer/escribir el JSON
const readData = () => {
  if (!fs.existsSync(DATA_FILE)) return [];
  const data = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(data || "[]");
};

const writeData = (data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// Middlewares
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

// Archivos estáticos (frontend en /public)
app.use(express.static(path.join(__dirname, "../public")));

// ======================= RUTAS ======================= //

// GET todos los Digimon
app.get("/digimons", (req, res) => {
  const digimons = readData();
  res.json(digimons);
});

// GET por id
app.get("/digimons/:id", (req, res) => {
  const digimons = readData();
  const digimon = digimons.find((d) => d.id === req.params.id);
  if (!digimon) {
    return res.status(404).json({ error: "Digimon no encontrado" });
  }
  res.json(digimon);
});

// POST nuevo digimon
app.post("/digimons", (req, res) => {
  const { nombre, tipo, nivel, imagen_url } = req.body;

  if (!nombre || !tipo || nivel == null || !imagen_url) {
    return res
      .status(400)
      .json({ error: "Todos los campos son requeridos (incluido imagen_url)" });
  }

  const nivelNum = Number(nivel);
  if (Number.isNaN(nivelNum)) {
    return res.status(400).json({ error: "nivel debe ser numérico" });
  }

  const digimons = readData();
  const newDigimon = {
    id: uuidv4(),
    nombre,
    tipo,
    nivel: nivelNum,
    version: 1,
    imagen_url,
  };

  digimons.push(newDigimon);
  writeData(digimons);

  res.status(201).json(newDigimon);
});

// PUT actualizar digimon
app.put("/digimons/:id", (req, res) => {
  const { nombre, tipo, nivel, imagen_url } = req.body;
  const digimons = readData();
  const index = digimons.findIndex((d) => d.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: "Digimon no encontrado" });
  }

  const digimon = digimons[index];
  const newNivel = nivel != null ? Number(nivel) : digimon.nivel;
  if (nivel != null && Number.isNaN(newNivel)) {
    return res.status(400).json({ error: "nivel debe ser numérico" });
  }

  const updated = {
    ...digimon,
    nombre: nombre || digimon.nombre,
    tipo: tipo || digimon.tipo,
    nivel: newNivel,
    imagen_url: imagen_url || digimon.imagen_url,
    version: digimon.version + 1,
  };

  digimons[index] = updated;
  writeData(digimons);

  res.json(updated);
});

// DELETE digimon
app.delete("/digimons/:id", (req, res) => {
  let digimons = readData();
  const initialLength = digimons.length;
  digimons = digimons.filter((d) => d.id !== req.params.id);

  if (digimons.length === initialLength) {
    return res.status(404).json({ error: "Digimon no encontrado" });
  }

  writeData(digimons);
  res.sendStatus(204);
});

// ======================= SERVIDOR ======================= //
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`🚀 API de Digimon (JSON) corriendo en http://localhost:${PORT}`)
);
