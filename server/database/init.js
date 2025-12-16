const { createTables } = require("./schema");
const { insertSampleData } = require("./seedData");

async function initializeTables(db) {
  try {
    console.log("🔧 Initializing database...");

    // Enable foreign keys
    await db.exec("PRAGMA foreign_keys = ON;");

    // Create tables
    await createTables(db);

    // Insert sample data if needed
    await insertSampleData(db);

    console.log("✅ Database initialization completed");
  } catch (error) {
    console.error("❌ Error during database initialization:", error.message);
    throw error;
  }
}

module.exports = {
  initializeTables,
};
