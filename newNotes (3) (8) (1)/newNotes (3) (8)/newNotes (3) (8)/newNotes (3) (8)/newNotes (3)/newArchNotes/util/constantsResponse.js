const selectError = { status: "error", code: 500, msg: "Cannot select data" };
const insertError = { status: "error", code: 500, msg: "Cannot insert data" };
const insertSuccess = { status: "success", code: 201, msg: "Data inserted successfully" };
const updateSuccess = { status: "success", code: 200, msg: "Data updated successfully" };
const updateError = { status: "error", code: 500, msg: "Failed to update data" };
const duplicatedData = { status: "error", code: 400, msg: "Duplicated data" };
const invalidDataResponse = { code: 400, status: "error", msg: "Invalid data, bad request" };
const deleteError = { code: 500, status: "error", msg: "Failed to delete" };
const deleteSuccess = { code: 200, status: "success", msg: "Item deleted successfully" };
const restoreError = { code: 500, status: "error", msg: "Failed to restore" };
const restoreSuccess = { code: 200, status: "success", msg: "Item restored successfully" };
const itemNotFound = { code: 404, status: "error", msg: "Item not found" };

module.exports = {
  insertError,
  insertSuccess,
  duplicatedData,
  invalidDataResponse,
  deleteError,
  restoreError,
  deleteSuccess,
  restoreSuccess,
  itemNotFound,
  updateSuccess,
  updateError,
  selectError,
};
