const express = require("express");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const { open } = require("sqlite");
const path = require("path");

// Import your middleware and routes
const databaseMiddleware = require("./middleware/database");
const { rateLimiter, errorHandler } = require("./middleware/auth");
const productsRouter = require("./routes/products");
const suppliersRouter = require("./routes/suppliers");
const transactionsRouter = require("./routes/transactions");
const importRouter = require("./routes/import");
const { router: authRouter } = require("./routes/auth");
const { initializeTables } = require("./database/init");
const User = require("./models/user");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter()); // Apply rate limiting

async function startServer() {
  try {
    // Initialize SQLite database - using your existing database
    const db = await open({
      filename: path.join(__dirname, "database", "inventory_management.db"),
      driver: sqlite3.Database,
    });

    console.log("📊 Database connected successfully");

    // Initialize tables and sample data (only if needed)
    // Comment out the next line if your database is already fully set up
    // await initializeTables(db);

    // Initialize users table

    const userModel = new User(db);
    await userModel.initialize();

    // Apply database middleware
    app.use(databaseMiddleware(db));

    // Routes
    app.use("/api/products", productsRouter);
    app.use("/api/suppliers", suppliersRouter);
    app.use("/api/transactions", transactionsRouter);
    app.use("/api/auth", authRouter); // Authentication routes
    app.use("/api/import", importRouter);
    // Health check endpoint
    app.get("/health", (req, res) => {
      res.json({
        status: "OK",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || "development",
      });
    });

    // Error handling middleware (must be last)
    app.use(errorHandler);

    // 404 handler
    app.use((req, res) => {
      res.status(404).json({
        error: "Route not found",
        path: req.originalUrl,
      });
    });

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📦 API available at http://localhost:${PORT}/api/products`);
      console.log(`🔐 Auth API available at http://localhost:${PORT}/api/auth`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Received SIGINT. Graceful shutdown...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n🛑 Received SIGTERM. Graceful shutdown...");
  process.exit(0);
});

startServer();
