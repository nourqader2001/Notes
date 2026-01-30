const userService = require("../services/user");
const { validateUser } = require("../validations/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const emailService = require("../services/emailService");
const userQueries = require("../db/queries/user");

const LOCKOUT_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

const saltRounds = 10;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret";
// Register a new user
exports.registerUser = async (req, res) => {
  const { name, email, password, confirmPassword, phone, role = "user" } = req.body;

  if (!name || !email || !password || !confirmPassword || !phone) {
    return res.status(400).json({ error: "All fields are required" });
  }

  // ======= 1) Confirm password check =======
  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  if (!validateUser(req.body)) {
    return res.status(400).json({ msg: "Invalid data" });
  }

  const profileImage = req.file ? req.file.filename : null;
  try {
    const existingUser = await userService.getByEmail(email);
    console.log("existingUser:", existingUser);

    // Check expiration
    if (existingUser && existingUser.expires_at) {
      const expiryDate = new Date(existingUser.expires_at);
      const now = new Date();

      console.log("Expiry check:", {
        stored: existingUser.expires_at,
        parsed: expiryDate,
        now,
        expired: expiryDate < now,
      });

      if (expiryDate < now && existingUser.is_active === 0) {
        return res.status(410).json({
          error: "Registration link has expired. Please request a new invite.",
        });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // If user exists but inactive → activate instead of re-creating
    if (existingUser) {
      if (existingUser.is_active === 0) {
        const updatedUser = {
          id: existingUser.id,
          name,
          phone,
          email: existingUser.email,
          role: existingUser.role,
          password: hashedPassword,
          is_active: 1,
          profile_image: profileImage || existingUser.profile_image,
        };

        await userService.update(updatedUser);

        return res.status(200).json({
          msg: "User registration completed successfully",
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            email,
            phone: updatedUser.phone,
            role: updatedUser.role
          },
        });
      } else {
        return res.status(409).json({ msg: "User already exists" });
      }
    }

    // Create brand-new active user
    const newUser = {
      name,
      email,
      phone,
      role,
      password: hashedPassword,
      is_active: 1,
      profile_image: profileImage
    };

    const result = await userService.create(newUser);

    if (result.code !== 201) {
      return res.status(result.code).json(result);
    }

    return res.status(201).json({
      msg: "registerUser successful",
      user: {
        id: result.data.id,
        name: result.data.name,
        email: result.data.email,
        phone: result.data.phone,
        role: result.data.role,
        profile_image: result.data.profile_image
      },
    });
  } catch (err) {
    console.error("Error in registerUser:", err);
    return res.status(500).json({
      error: "Server error, please try again later",
      details: err.message,
    });
  }
};
// Login user
exports.loginUser = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const user = await userService.getByEmail(email);
    console.log("User fetched for login:", user);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if account is locked (before inactive check)
    if (user.lockout_until && new Date() < new Date(user.lockout_until)) {
      const remainingTime = Math.ceil((new Date(user.lockout_until) - new Date()) / (1000 * 60));
      return res.status(423).json({ error: `Account locked. Try again in ${remainingTime} minutes.` });
    }

    // Block login for inactive users
    if (user.is_active !== 1) {
      return res.status(401).json({ error: 'Invalid credentials or account not active' });
    }

    if (!(await bcrypt.compare(password, user.password))) {
      // Increment failed attempts for active users
      const newAttempts = (user.failed_attempts || 0) + 1;
      let lockoutUntil = null;
      if (newAttempts >= LOCKOUT_ATTEMPTS) {
        lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000);
      }
      await userService.update({ id: user.id, failed_attempts: newAttempts, lockout_until: lockoutUntil });
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Success: Reset attempts
    await userService.update({ id: user.id, failed_attempts: 0, lockout_until: null });

    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, profile_image: user.profile_image , phone: user.phone }
    });
  } catch (err) {
    console.error("Error in loginUser:", err);
    res.status(500).json({ error: 'Server error' });
  }
};
// Get all users (Admin only)
exports.getUsers = async (req, res) => {
  try {
    const users = await userService.getAll();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};
// Update user
exports.updateUser = async (req, res) => {
  try {
    const userToUpdate = await userService.getById(req.params.id);
    if (!userToUpdate) return res.status(404).json({ msg: "User not found" });

    const isOwner = req.user.id.toString() === userToUpdate.id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ msg: "Access denied" });
    }

    // Prevent non-admins from changing roles
    if (!isAdmin && req.body.role && req.body.role !== userToUpdate.role) {
      return res.status(403).json({ msg: "Cannot change role" });
    }

    // Hash password if provided
    if (req.body.password && !req.body.password.startsWith("$2b$")) {
      req.body.password = await bcrypt.hash(req.body.password, saltRounds);
    }

    let profileImage = userToUpdate.profile_image;

    // ====== 1) HANDLE remove_image FLAG ======
    if (req.body.remove_image === 'true') {
      const fs = require("fs");
      const oldImagePath = `uploads/profile/${profileImage}`;

      if (profileImage && fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath); // delete old file
      }

      profileImage = null;
      req.body.profile_image = null;
    }

    // If file uploaded
    if (req.file) req.body.profile_image = req.file.filename;

    const result = await userService.update({ id: req.params.id, ...req.body });
    const user = await userService.getById(req.params.id);

    return res.json({ msg: "User updated successfully", user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
};
// delete user
exports.deleteUser = async (req, res) => {
  try {
    const userToDelete = await userService.getById(req.params.id);
    if (!userToDelete) return res.status(404).json({ error: "User not found" });

    const isOwner = req.user.id === userToDelete.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: "Access denied" });
    }

    // Prevent admins from deleting themselves (optional security rule)
    if (isAdmin && isOwner) {
      return res.status(403).json({ error: "Admins cannot delete their own account" });
    }

    const result = await userService.delete(req.params.id);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
};
// restore user
exports.restoreUser = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const userId = req.params.id;

    // Admin: Can restore any user; User: Only themselves (if applicable)
    if (!isAdmin && req.user.id !== userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    const result = await userService.restore(userId);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
};
// Get user by ID
exports.getUserById = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const userId = req.params.id;

    // Admin: Can fetch any user; User: Only themselves
    if (!isAdmin && req.user.id !== userId) {
      return res.status(403).json({ msg: "Access denied" });
    }

    const user = await userService.getById(userId);
    if (!user) return res.status(404).json({ msg: "User not found" });
    return res.json({ data: user });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
};
// Check registration link validity
exports.checkRegistrationLink = async (req, res) => {
  try {
    const regId = req.params.regId;

    if (!regId) {
      return res.status(400).json({ error: "Missing registration ID" });
    }

    const existingUser = await userService.getByRegistrationId(regId);

    if (!existingUser) {
      console.log('No user found for registration_id:', regId);
      return res.status(404).json({ error: "Invalid registration link" });
    }

    console.log('Fetched user for regId:', regId, 'expires_at:', existingUser.expires_at, 'is_active:', existingUser.is_active);

    if (existingUser.expires_at) {
      const expiryDate = new Date(existingUser.expires_at);
      const now = new Date();

      console.log('Expiry check:', { expiryDate, now, expired: expiryDate < now && existingUser.is_active === 0 });

      if (expiryDate < now && existingUser.is_active === 0) {
        // Prevent caching of expired response
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
        return res.status(410).json({ error: "Registration link expired" });
      }
    }

    // Prevent caching of valid response too
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    return res.status(200).json({
      valid: true,
      email: existingUser.email
    });
  } catch (err) {
    console.error("Error checking link:", err);
    return res.status(500).json({ error: "Server error" });
  }
};
// Request a new invitation link
exports.requestNewInvite = async (req, res) => {
  const { email, registrationId } = req.body;
  if (!email || !registrationId) {
    return res.status(400).json({ error: "Email and registration ID are required" });
  }

  try {
    const user = await userService.getByEmail(email);
    if (!user || user.is_active === 1 || user.registration_id !== registrationId) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const now = new Date();
    const lastSent = user.last_invite_sent_at ? new Date(user.last_invite_sent_at) : null;
    const sendCount = user.invite_send_count || 0;

    if (lastSent && (now - lastSent) < 24 * 60 * 60 * 1000) {
      const remainingTime = Math.ceil((24 * 60 * 60 * 1000 - (now - lastSent)) / (60 * 1000));
      return res.status(429).json({ error: `Too many requests. Try again in ${remainingTime} minutes.` });
    }

    if (sendCount >= 3) {
      return res.status(429).json({ error: "Max resend attempts (3) reached for this invite." });
    }

    const newRegId = `${Date.now()}${Math.floor(Math.random() * 100000)}`;
    const newExpiry = new Date(Date.now() + 3 * 60 * 1000);

    await userService.update({
      id: user.id,
      registration_id: newRegId,
      expires_at: newExpiry,
      invite_send_count: sendCount + 1,
      last_invite_sent_at: now
    });

    await emailService.sendInvitation(
      user.email,
      `http://localhost:4200/register?reg=${newRegId}`
    );

    res.json({ message: "New invite sent", reg: newRegId });
  } catch (err) {
    console.error("Error in requestNewInvite:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// Resend invitation link
exports.resendInvite = async (req, res) => {
  const { registrationId } = req.body;
  if (!registrationId) {
    return res.status(400).json({ error: "Registration ID is required" });
  }

  try {
    // Find the user by registration_id
    const user = await userService.getByRegistrationId(registrationId);
    if (!user) {
      return res.status(403).json({ error: "Not authorized to resend this invite" });
    }

    const isAdmin = req.user.role === 'admin';

    // Admin can resend any invite; User must have invited them
    if (!isAdmin && user.invited_by !== req.user.id) {
      return res.status(403).json({ error: "Not authorized to resend this invite" });
    }

    console.log('Resend: Found user', user.id, 'current expires_at:', user.expires_at);

    // Update expiry
    const newExpiry = new Date(Date.now() + 3 * 60 * 1000);  // 3 minutes
    console.log('Resend: Setting new expires_at to:', newExpiry);

    const updateResult = await userService.update({ id: user.id, expires_at: newExpiry });
    console.log('Resend: Update result:', updateResult);

    // Fetch the user again to confirm update
    const updatedUser = await userService.getById(user.id);
    console.log('Resend: After update, expires_at:', updatedUser.expires_at);

    // Add timestamp to link to prevent caching
    const timestamp = Date.now();
    const link = `http://localhost:4200/register?reg=${registrationId}&t=${timestamp}`;

    // Send new invite email with the link (same registration_id, but unique URL)
    await emailService.sendInvitation(user.email, link);

    res.json({ message: "New invite sent successfully" });
  } catch (err) {
    console.error("Error in resendInvite:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// Change password
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  // Early validation before hitting DB
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New passwords do not match' });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ error: 'New password must be different' });
  }

  try {
    // Only now fetch user
    const user = await userService.getById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isCurrentCorrect = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentCorrect) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);
    await userService.update({ id: req.user.id, password: hashedNewPassword });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error("Error in changePassword:", err);
    res.status(500).json({ error: 'Server error' });
  }
};
// Get pending invites and resend
exports.getPendingAndResend = async (req, res) => {
  try {
    const inviterId = req.user.id; 
    const pendingUsers = await userQueries.getPendingInvitesByInviter(inviterId);

    res.json({ pending: pendingUsers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

