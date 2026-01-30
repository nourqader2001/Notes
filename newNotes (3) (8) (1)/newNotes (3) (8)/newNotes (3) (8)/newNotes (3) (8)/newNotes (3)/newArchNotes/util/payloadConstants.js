const deletePayload = { is_deleted: "1", is_active: "0" }; // Soft delete payload
const restorePayload = { is_deleted: "0", is_active: "1" }; // Restore payload

module.exports = { deletePayload, restorePayload }; // Export payload constants
