const { DatabaseHelper } = require("../database/db");

const databaseMiddleware = (db) => {
  return (req, res, next) => {
    req.db = new DatabaseHelper(db);
    next();
  };
};

module.exports = databaseMiddleware;
