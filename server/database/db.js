class DatabaseHelper {
  constructor(db) {
    this.db = db;
  }

  // Execute query with parameters
  async execute(query, params = []) {
    try {
      if (query.trim().toUpperCase().startsWith("SELECT")) {
        const rows = await this.db.all(query, params);
        return [rows];
      } else {
        const result = await this.db.run(query, params);
        return [{ insertId: result.lastID, affectedRows: result.changes }];
      }
    } catch (error) {
      console.error("Database query error:", error);
      throw error;
    }
  }

  // Get single row
  async get(query, params = []) {
    try {
      return await this.db.get(query, params);
    } catch (error) {
      console.error("Database get error:", error);
      throw error;
    }
  }

  // Get all rows - MISSING METHOD ADDED
  async all(query, params = []) {
    try {
      return await this.db.all(query, params);
    } catch (error) {
      console.error("Database all error:", error);
      throw error;
    }
  }

  // Run query (INSERT, UPDATE, DELETE) - MISSING METHOD ADDED
  async run(query, params = []) {
    try {
      return await this.db.run(query, params);
    } catch (error) {
      console.error("Database run error:", error);
      throw error;
    }
  }

  // Begin transaction
  async beginTransaction() {
    await this.db.run("BEGIN TRANSACTION");
    return new TransactionHelper(this.db);
  }
}

class TransactionHelper {
  constructor(db) {
    this.db = db;
  }

  async execute(query, params = []) {
    if (query.trim().toUpperCase().startsWith("SELECT")) {
      const rows = await this.db.all(query, params);
      return [rows];
    } else {
      const result = await this.db.run(query, params);
      return [{ insertId: result.lastID, affectedRows: result.changes }];
    }
  }

  // Add missing methods for transaction helper too
  async get(query, params = []) {
    return await this.db.get(query, params);
  }

  async all(query, params = []) {
    return await this.db.all(query, params);
  }

  async run(query, params = []) {
    return await this.db.run(query, params);
  }

  async commit() {
    await this.db.run("COMMIT");
  }

  async rollback() {
    await this.db.run("ROLLBACK");
  }

  // For compatibility with existing code
  async getConnection() {
    return this;
  }

  release() {
    // SQLite doesn't need connection release
  }
}

module.exports = { DatabaseHelper, TransactionHelper };
