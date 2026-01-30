const UserModel = require("../models/user");
const userQueries = require("../db/queries/user");
const constants = require("../util/constantsResponse");
const { transform } = require("../helpers/transform");
const bcrypt = require('bcryptjs');

// create user
exports.create = async (userData, isAdmin = false) => {
  // Admins can create users with any role; otherwise, default to 'user'
  const user = new UserModel(
    userData.name,
    userData.phone,
    userData.email,
    userData.role || (isAdmin ? userData.role : 'user'),
    userData.password
  );
  user.id = transform();
  user.profile_image = userData.profile_image || null;

  const existing = await userQueries.selectOne({ email: user.email });
  if (existing && existing[0] != null) {
    return { code: 409, msg: "User already exists" };
  }

  const result = await userQueries.insert(user);
  if (result) {
    return { code: 201, msg: "User created successfully", data: user };
  } else {
    return { code: 500, msg: "Failed to create user" };
  }
};
// get all users
exports.getAll = async () => {
  // Admin method: Get all users (no filter)
  return userQueries.selectUsers();
};
// get user by email
exports.getByEmail = async (email) => {
  const result = await userQueries.selectOne({ email });
  console.log("getByEmail result:", result);
  return result && result[0] ? result[0] : null;
};
// get user by ID
exports.getById = async (id, isAdmin = false) => {
  // Admin: Can fetch any user; User: Handled in controller
  const result = await userQueries.selectOne({ id });
  return result && result[0] ? result[0] : null;
};
/*exports.getByEmailAll = async (email) => {
  const result = await userQueries.selectOne({ email });
  return result && result[0] ? result[0] : null;
};*/
// update user
exports.update = async (userData, isAdmin = false) => {
  if (!userData.id) throw new Error("update() called without ID");

  // Admin: Can update any field; User: Restrictions in controller
  const updateData = {};
  if (userData.profile_image !== undefined) updateData.profile_image = userData.profile_image;
  if (userData.name !== undefined) updateData.name = userData.name;
  if (userData.phone !== undefined) updateData.phone = userData.phone;
  if (userData.role !== undefined && isAdmin) updateData.role = userData.role;  // Only admins can change roles
  if (userData.is_active !== undefined) updateData.is_active = userData.is_active;
  if (userData.expires_at !== undefined) updateData.expires_at = userData.expires_at;
  if (userData.invite_send_count !== undefined) updateData.invite_send_count = userData.invite_send_count;
  if (userData.last_invite_sent_at !== undefined) updateData.last_invite_sent_at = userData.last_invite_sent_at;
  if (userData.failed_attempts !== undefined) updateData.failed_attempts = userData.failed_attempts;
  if (userData.lockout_until !== undefined) updateData.lockout_until = userData.lockout_until;
  if (userData.password !== undefined) {
    updateData.password = userData.password;
  }
  updateData.updated_at = new Date();
  if (Object.keys(updateData).length === 0) {
    throw new Error("No fields to update");
  }

  const result = await userQueries.update({ id: userData.id }, updateData);
  return result ? "Update success" : "Update failed";
};
// delete user
exports.delete = async (userId, isAdmin = false) => {
  const existing = await userQueries.selectOne({ id: userId });
  if (!existing || !existing[0]) return constants.itemNotFound;

  // Admin: Can delete any user; User: Handled in controller
  const result = await userQueries.delete(userId);
  return result ? constants.deleteSuccess : constants.deleteError;
};
// Restore user
exports.restore = async (userId, isAdmin = false) => {
  const existing = await userQueries.selectOne({ id: userId });
  if (!existing || !existing[0]) return constants.itemNotFound;

  // Admin: Can restore any user; User: Handled in controller
  const result = await userQueries.restore(userId);
  return result ? constants.restoreSuccess : constants.restoreError;
};
// Get user by registration ID
exports.getByRegistrationId = async (registrationId) => {
  const result = await userQueries.selectOne({ registration_id: registrationId, is_active: 0 });
  return result && result[0] ? result[0] : null;
};
// Get pending invites
exports.getPendingInvites = async () => {
  return userQueries.selectUsers({ is_active: 0 });
};



