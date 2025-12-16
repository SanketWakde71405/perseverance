const fs = require("fs").promises;
const path = require("path");

async function insertSampleData(db) {
  try {
    // Check if data already exists
    const productCount = await db.get("SELECT COUNT(*) as count FROM products");
    if (productCount.count > 0) {
      console.log("📊 Sample data already exists, skipping insert");
      return;
    }

    console.log("📝 Inserting sample data...");

    // Read the seed SQL file
    const seedPath = path.join(__dirname, "seed.sql");
    const seedSql = await fs.readFile(seedPath, "utf8");

    // Execute the seed SQL
    await db.exec(seedSql);

    console.log("✅ Sample data inserted successfully");
  } catch (error) {
    console.error("❌ Error inserting sample data:", error.message);
    throw error;
  }
}

// Function to clear all data (useful for testing)
async function clearAllData(db) {
  try {
    console.log("🧹 Clearing all data...");

    await db.exec("DELETE FROM transactions;");
    await db.exec("DELETE FROM supplier_products;");
    await db.exec("DELETE FROM products;");
    await db.exec("DELETE FROM suppliers;");

    // Reset auto-increment counters
    await db.exec("DELETE FROM sqlite_sequence;");

    console.log("✅ All data cleared successfully");
  } catch (error) {
    console.error("❌ Error clearing data:", error.message);
    throw error;
  }
}

// Function to reset database (clear and re-insert sample data)
async function resetDatabase(db) {
  try {
    await clearAllData(db);
    await insertSampleData(db);
    console.log("🔄 Database reset completed");
  } catch (error) {
    console.error("❌ Error resetting database:", error.message);
    throw error;
  }
}

module.exports = {
  insertSampleData,
  clearAllData,
  resetDatabase,
};
