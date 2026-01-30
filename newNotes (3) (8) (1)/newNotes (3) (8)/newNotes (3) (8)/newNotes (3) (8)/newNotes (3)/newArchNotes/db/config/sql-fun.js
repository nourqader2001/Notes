const databaseConnection = require("../config/connection");
const knex = require("../config/connection"); 
exports.knex = knex;
// Basic CRUD operations using Knex.js:
// Insert
exports.insert = async (tableName, payload) => knex(tableName).insert(payload);
// Update
exports.update = async (tableName, payload, whereClause) =>
  knex(tableName).where(whereClause).update(payload);
// Delete (soft delete by setting is_deleted and is_active flags)
exports.delete = async (tableName, whereClause) => knex(tableName).where(whereClause).update({ is_deleted: 1, is_active: 0 });
// Restore (undo soft delete)
exports.restore = async (tableName, whereClause) => knex(tableName).where(whereClause).update({ is_deleted: 0, is_active: 1 });
// Select
exports.select = async (tableName, columns, whereClause) => knex.select(columns).from(tableName).where(whereClause);
// Limited Select
exports.limitedSelect = async (tableName, columns, whereClause, limit=1) =>
  knex.select(columns).from(tableName).where(whereClause).limit(limit);

// Select with Join
/*exports.selectJoinMultiple = async (fromTable, joins = [], columns = ["*"], whereClause = {}) => {
  let query = knex(fromTable);
  joins.forEach(j => {
    query = query.join(j.table, j.on[0], j.on[1]);
  });
  return query.select(columns).where(whereClause);
};*/

// Raw query
exports.raw = async (sql, bindings = []) => knex.raw(sql, bindings);