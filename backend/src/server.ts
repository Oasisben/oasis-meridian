
import express, { type ErrorRequestHandler } from "express";
import { prisma } from "./lib/prisma.js";
import authRoutes from "./routes/auth.routes.js";
import leadsRoutes from "./routes/leads.routes.js";
import usersRoutes from "./routes/users.routes.js";
import enquiriesRoutes from "./routes/enquiries.routes.js";
import followUpsRoutes from "./routes/followups.routes.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Middleware
app.use(express.json());

// Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/leads", leadsRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/enquiries", enquiriesRoutes);
app.use("/api/v1/follow-ups", followUpsRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Oasis Meridian API is running",
  });
});

app.get("/api/db-health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "success",
      message: "Database connection is working",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

// Anything no route handled gets JSON, not an HTML page
app.use((_req, res) => {
  res.status(404).json({ status: "error", message: "Not found" });
});

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  // Errors such as malformed JSON carry their own 4xx status
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);

  res.status(status).json({
    status: "error",
    message: status === 500 ? "Something went wrong" : "Invalid request",
  });
};
app.use(handleError);

// Start server
app.listen(PORT, (error) => {
  // Without this, a busy port still printed "Server running"
  if (error) {
    console.error(`Could not start on port ${PORT}:`, error.message);
    process.exit(1);
  }

  console.log(`Server running on http://localhost:${PORT}`);
});
