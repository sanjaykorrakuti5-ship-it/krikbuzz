import express from "express";
import { signup, login, me, requireAuth } from "./auth.js";
import cors from "cors";
import "dotenv/config";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});
app.post("/api/auth/signup", signup);
app.post("/api/auth/login", login);
app.get("/api/auth/me", requireAuth, me);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API on port ${PORT}`));