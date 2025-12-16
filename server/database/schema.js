const fs = require("fs").promises;
const path = require("path");

async function createTables(db) {
  try {
    console.log("📋 Creating database tables...");

    // Read the schema SQL file
    const schemaPath = path.join(__dirname, "schema.sql");
    const schemaSql = await fs.readFile(schemaPath, "utf8");

    // Execute the schema SQL
    await db.exec(schemaSql);

    console.log("✅ Database tables created successfully");
  } catch (error) {
    console.error("❌ Error creating tables:", error.message);
    throw error;
  }
}

module.exports = {
  createTables,
};
