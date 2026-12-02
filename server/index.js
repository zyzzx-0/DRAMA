import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-this-secret";
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(__dirname, "uploads");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const usersFile = path.join(DATA_DIR, "users.json");
const moviesFile = path.join(DATA_DIR, "movies.json");
const readJson = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
};
const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));
let users = readJson(usersFile, []);

let movies = readJson(moviesFile, []);
function createAccountId() {
  let id;
  do {
    id = "MUJ-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  } while (users.some(u => u.accountId === id));
  return id;
}

// Өмнө бүртгэлтэй хэрэглэгчдэд ID болон PRO талбар үүсгэнэ.
let usersChanged = false;

users.forEach(user => {
  if (!user.accountId) {
    user.accountId = createAccountId();
    usersChanged = true;
  }
  if (user.proExpiresAt === undefined) {
    user.proExpiresAt = null;
    usersChanged = true;
  }
  if (!user.purchasedMovies) {
    user.purchasedMovies = [];
    usersChanged = true;
  }
});

if (usersChanged) writeJson(usersFile, users);

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(UPLOAD_DIR, {
  setHeaders(res) { res.setHeader("X-Content-Type-Options", "nosniff"); }
}));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 10);
    cb(null, `${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`);
  }
});
const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});
const videoUpload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["video/mp4", "video/webm", "video/ogg"].includes(file.mimetype))
});

function tokenFor(user) {
  return jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
}
function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Нэвтрэх шаардлагатай." });
  try { req.auth = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ message: "Нэвтрэх хугацаа дууссан байна." }); }
}
function adminOnly(req, res, next) {
  if (req.auth?.role !== "admin") return res.status(403).json({ message: "Зөвхөн админ ашиглана." });
  next();
}
function publicMovie(movie) {
  const { videoPath, posterPath, ...safe } = movie;
  return {
    ...safe,
    posterPath: posterPath ? `/uploads/${posterPath}` : null,
    hasVideo: Boolean(videoPath),
    videoUrl: videoPath ? `/uploads/${videoPath}` : null
  };
}
function removeFile(name) {
  if (!name) return;
  const full = path.join(UPLOAD_DIR, path.basename(name));
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !password) {
    throw new Error("Admin environment variables are missing.");
  }

  let admin = users.find(u => u.role === "admin");
  const existing = users.find(
    u => String(u.email || "").trim().toLowerCase() === email
  );

  if (existing && existing !== admin) {
    if (admin) throw new Error("Admin email belongs to another account.");
    admin = existing;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (!admin) {
    admin = {
      id: crypto.randomUUID(),
      accountId: createAccountId(),
      name: "Админ",
      email,
      passwordHash,
      role: "admin",
      favorites: [],
      proExpiresAt: null,
      purchasedMovies: []
    };
    users.push(admin);
  } else {
    admin.email = email;
    admin.passwordHash = passwordHash;
    admin.role = "admin";
    admin.name ||= "Админ";
    admin.favorites ||= [];
    admin.accountId ||= createAccountId();
    admin.proExpiresAt ??= null;
    admin.purchasedMovies ||= [];
  }

  writeJson(usersFile, users);
  console.log("Admin account ready");
} {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL болон ADMIN_PASSWORD тохируулаагүй байна.");
  }

  const emailOwner = users.find(u => u.email === email);
  let admin = users.find(u => u.role === "admin");

  if (emailOwner && emailOwner !== admin) {
    if (!admin) admin = emailOwner;
    else throw new Error("ADMIN_EMAIL өөр хэрэглэгчид бүртгэлтэй байна.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (!admin) {
    admin = {
      id: crypto.randomUUID(),
      accountId: createAccountId(),
      name: "Админ",
      email,
      passwordHash,
      role: "admin",
      favorites: [],
      proExpiresAt: null,
      purchasedMovies: []
    };
    users.push(admin);
  } else {
    admin.email = email;
    admin.passwordHash = passwordHash;
    admin.role = "admin";
    admin.name ||= "Админ";
    admin.favorites ||= [];
    if (!admin.accountId) admin.accountId = createAccountId();
    if (admin.proExpiresAt === undefined) admin.proExpiresAt = null;
    if (!Array.isArray(admin.purchasedMovies)) admin.purchasedMovies = [];
  }

  writeJson(usersFile, users);
  console.log("Admin account ready:", email);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "Full Cinema API" }));

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim().slice(0, 50);
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return res.status(400).json({ message: "Нэр, зөв имэйл, хамгийн багадаа 8 тэмдэгт нууц үг оруулна уу." });
  }

  if (users.some(u => u.email === email)) {
    return res.status(409).json({ message: "Энэ имэйл бүртгэлтэй байна." });
  }

  const user = {
    id: crypto.randomUUID(),
    accountId: createAccountId(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "user",
    favorites: [],
    proExpiresAt: null,
    purchasedMovies: []
  };

  users.push(user);
  writeJson(usersFile, users);

  res.status(201).json({
    token: tokenFor(user),
    user: {
      id: user.id,
      accountId: user.accountId,
      name: user.name,
      email: user.email,
      role: user.role,
      favorites: [],
      proExpiresAt: null,
      isPro: false
    }
  });
});
app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = users.find(u => u.email === email);

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({
      message: "Имэйл эсвэл нууц үг буруу байна."
    });
  }

  res.json({
    token: tokenFor(user),
    user: {
      id: user.id,
      accountId: user.accountId,
      name: user.name,
      email: user.email,
      role: user.role,
      favorites: user.favorites || [],
      proExpiresAt: user.proExpiresAt,
      isPro: Boolean(user.proExpiresAt && new Date(user.proExpiresAt) > new Date())
    }
  });
});
app.get("/api/auth/me", auth, (req, res) => {
  const user = users.find(u => u.id === req.auth.id);
  if (!user) return res.status(404).json({ message: "Хэрэглэгч олдсонгүй." });

  res.json({
    id: user.id,
    accountId: user.accountId,
    name: user.name,
    email: user.email,
    role: user.role,
    favorites: user.favorites || [],
    proExpiresAt: user.proExpiresAt || null,
    isPro: Boolean(user.proExpiresAt && new Date(user.proExpiresAt) > new Date())
  });
});

app.get("/api/movies", (_req, res) => res.json(movies.map(publicMovie)));
app.get("/api/movies/:id", (req, res) => {
  const movie = movies.find(m => m.id === req.params.id);
  if (!movie) return res.status(404).json({ message: "Кино олдсонгүй." });
  res.json(publicMovie(movie));
});
app.post("/api/favorites/:id", auth, (req, res) => {
  const user = users.find(u => u.id === req.auth.id);
  if (!user) return res.status(404).json({ message: "Хэрэглэгч олдсонгүй." });
  if (!movies.some(m => m.id === req.params.id)) return res.status(404).json({ message: "Кино олдсонгүй." });
  user.favorites ||= [];
  user.favorites = user.favorites.includes(req.params.id)
    ? user.favorites.filter(id => id !== req.params.id)
    : [...user.favorites, req.params.id];
  writeJson(usersFile, users);
  res.json({ favorites: user.favorites });
});

const uploadMovieFiles = multer({
  storage,
  limits: { fileSize: 1024 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    const ok = file.fieldname === "poster"
      ? ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
      : file.fieldname === "video"
        ? ["video/mp4", "video/webm", "video/ogg"].includes(file.mimetype)
        : false;
    cb(null, ok);
  }
}).fields([{ name: "poster", maxCount: 1 }, { name: "video", maxCount: 1 }]);
app.post("/api/admin/movies"
, auth, adminOnly, (req, res) => {
  uploadMovieFiles(req, res, err => {
    if (err) return res.status(400).json({ message: "Файлын төрөл буруу эсвэл хэмжээ хэтэрсэн байна. Постер 5MB, видео 1GB хүртэл байна." });
    const title = String(req.body.title || "").trim().slice(0, 100);
    if (!title) {
      (req.files?.poster || []).forEach(f => removeFile(f.filename));
      (req.files?.video || []).forEach(f => removeFile(f.filename));
      return res.status(400).json({ message: "Киноны нэр шаардлагатай." });
    }
    const posterFile = req.files?.poster?.[0];
    const videoFile = req.files?.video?.[0];
    if (posterFile && posterFile.size > 5 * 1024 * 1024) {
      removeFile(posterFile.filename);
      if (videoFile) removeFile(videoFile.filename);
      return res.status(400).json({ message: "Постер 5MB-аас бага байх ёстой." });
    }
    const movie = {
      id: crypto.randomUUID(), title,
      genre: String(req.body.genre || "Драм").slice(0, 40),
      year: Math.min(2100, Math.max(1900, Number(req.body.year) || new Date().getFullYear())),
      description: String(req.body.description || "").slice(0, 1500),
      posterPath: posterFile?.filename || null,
      posterUrl: String(req.body.posterUrl || "").slice(0, 500),
      videoPath: videoFile?.filename || null,
      createdAt: new Date().toISOString()
    };
    movies.unshift(movie); writeJson(moviesFile, movies);
    res.status(201).json(publicMovie(movie));
  });
});
app.delete("/api/admin/movies/:id", auth, adminOnly, (req, res) => {
  const movie = movies.find(m => m.id === req.params.id);

  if (!movie) {
    return res.status(404).json({ message: "Кино олдсонгүй." });
  }

  removeFile(movie.posterPath);
  removeFile(movie.videoPath);

  movies = movies.filter(m => m.id !== req.params.id);
  writeJson(moviesFile, movies);

  res.json({ ok: true });
});
// Админ MUJ-ID-аар хэрэглэгч хайх
app.get("/api/admin/users/:accountId", auth, adminOnly, (req, res) => {
  const accountId = String(req.params.accountId || "").trim().toUpperCase();
  const user = users.find(u => u.accountId === accountId);

  if (!user) {
    return res.status(404).json({ message: "Хэрэглэгч олдсонгүй." });
  }

  const isPro = Boolean(
    user.proExpiresAt && new Date(user.proExpiresAt) > new Date()
  );

  res.json({
    accountId: user.accountId,
    name: user.name,
    email: user.email,
    proExpiresAt: user.proExpiresAt || null,
    isPro
  });
});

// Админ PRO эрх нээх
app.post("/api/admin/users/:accountId/pro", auth, adminOnly, (req, res) => {
  const accountId = String(req.params.accountId || "").trim().toUpperCase();
  const user = users.find(u => u.accountId === accountId);

  if (!user) {
    return res.status(404).json({ message: "Хэрэглэгч олдсонгүй." });
  }

  const months = Number(req.body.months);

  if (![1, 2, 6].includes(months)) {
    return res.status(400).json({
      message: "1, 2 эсвэл 6 сарын багц сонгоно уу."
    });
  }

  const now = new Date();
  const currentExpiry = user.proExpiresAt
    ? new Date(user.proExpiresAt)
    : now;

  const start = currentExpiry > now ? currentExpiry : now;
  start.setMonth(start.getMonth() + months);

  user.proExpiresAt = start.toISOString();
  writeJson(usersFile, users);

  res.json({
    message: "PRO эрх амжилттай нээгдлээ.",
    accountId: user.accountId,
    proExpiresAt: user.proExpiresAt
  });
});
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Серверт алдаа гарлаа." });
});

ensureAdmin().then(() => app.listen(PORT, () => console.log(`Full Cinema API: http://localhost:${PORT}`)));
