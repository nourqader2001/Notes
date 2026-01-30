const sqlFun = require("../config/sql-fun");
const { userTableName } = require("../../util/db-tablesName");

// Insert new user
exports.insert = async (user) => {
  let result = false;
  const isActive = user.is_active !== undefined ? user.is_active : 1;
  await sqlFun
    .insert(userTableName, {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      password: user.password,
      role: user.role,
      is_active: isActive,
      registration_id: user.registration_id || null,
      expires_at: user.expires_at || null,
      invited_by: user.invited_by || null,
      profile_image: user.profile_image || null
    })
    .then(() => {
      result = true;
    })
    .catch((err) => console.log(err));

  return result;
};
// Get user by where clause
exports.selectOne = async (whereClause) => {
  let result = false;
  await sqlFun
    .limitedSelect(userTableName, ["*"], whereClause, 1)
    .then((data) => {
      result = data;
    })
    .catch((err) => console.log(err));
  return result;
};
// Get all users
exports.selectUsers = async () => {
  let result = [];
  await sqlFun
    .select(userTableName, ["id", "name", "phone", "email", "role"], {  // Exclude password for security
      is_deleted: "0",
      is_active: "1",
    })
    .then((data) => {
      result = data;
    })
    .catch((err) => console.log(err));
  return result;
};
// Get all users (for admin access, including inactive)
/*exports.getAllUsers = async () => {
  let result = [];
  await sqlFun
    .select(userTableName, ["id", "name", "phone", "email", "role", "is_active"], {  // Include is_active for admin view
      is_deleted: "0",
    })
    .then((data) => {
      result = data;
    })
    .catch((err) => console.log(err));
  return result;
};*/
// update user
exports.update = async (where, data) => {
  try {
    // Remove undefined fields
    Object.keys(data).forEach(key => {
      if (data[key] === undefined) delete data[key];
    });
    if (Object.keys(data).length === 0) {
      throw new Error("Update called with empty data");
    }
    await sqlFun.update(userTableName, {
      ...data,
      invite_send_count: data.invite_send_count || 0,
      last_invite_sent_at: data.last_invite_sent_at || null,
    }, where);
    return true;
  } catch (err) {
    console.log(err);
    return false;
  }
};
// delete user
exports.delete = async (userId) => {
  let result = false;
  await sqlFun
    .delete(userTableName, { id: userId })
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Restore user
exports.restore = async (userId) => {
  let result = false;
  await sqlFun
    .restore(userTableName, { id: userId })
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Get user by registration_id (for invites)
exports.getUserByRegistrationId = async (registrationId) => {
  try {
    const data = await sqlFun.limitedSelect(userTableName, ["*"], { registration_id: registrationId, is_active: 0 }, 1);
    return data && data.length > 0 ? data[0] : null;
  } catch (err) {
    console.log(err);
    return null;
  }
};
// Insert invite request
exports.insertInviteRequest = async (data) => {
  try {
    return await sqlFun.insert('invite_requests', {
      email: data.email,
      registration_id: data.registration_id,
      status: data.status,
      timestamp: data.timestamp,
    });
  } catch (err) {
    console.error('Error inserting invite request:', err);
    return false;
  }
};
// Get pending invites by inviter
exports.getPendingInvitesByInviter = async (invitedByUserId) => {
  return sqlFun.select(userTableName, ["id", "name", "email", "registration_id", "expires_at", "invite_send_count"], {
    is_active: 0,
    invited_by: invitedByUserId,
    is_deleted: 0
  });
};

