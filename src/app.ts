import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";

import authRoutes from "./routes/auth";
import accountsRoutes from "./routes/accounts";
import contentsRoutes from "./routes/contents";
import templatesRoutes from "./routes/templates";
import repliesRoutes from "./routes/replies";
import { AutoReplyJob } from './jobs/autoReply.job';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan("combined"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/contents", contentsRoutes);
app.use("/api/templates", templatesRoutes);
app.use("/api/replies", repliesRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler
app.use(errorHandler)

// Start background job
new AutoReplyJob()

const PORT = env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`Environment ${env.NODE_ENV}`)
})

export default app;