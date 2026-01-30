const express = require('express');
const router = express.Router();
const userController = require("../controllers/user");
const authenticateToken = require("../middleware/auth");  // Import JWT middleware
const isAdmin = require("../middleware/isAdmin");
const upload = require("../middleware/upload");

// Public routes (no authentication required)
router.post("/register", upload.single("profile_image"), userController.registerUser); //  Register a new user
router.post("/login", userController.loginUser); // User login
// Protected routes (require valid JWT token in Authorization header)
router.get("/", authenticateToken, isAdmin, userController.getUsers);  // GET all users - Admin only
router.get('/:id', authenticateToken, userController.getUserById); // GET user by ID - Admin or self
router.put("/change-password", authenticateToken, userController.changePassword); // Change password - Authenticated user
// router.post("/", authenticateToken, isAdmin, userController.createUser);     // CREATE user - Admin only
// router.put("/:id", authenticateToken, isAdmin, userController.updateUser);      // UPDATE user - Admin only
// router.put("/:id", authenticateToken, userController.updateUser);
router.put("/:id", authenticateToken, upload.single('profile_image'), userController.updateUser); // UPDATE user - Admin or self
router.delete("/:id", authenticateToken, isAdmin, userController.deleteUser); // DELETE user - Admin only
router.patch("/restore/:id", authenticateToken, isAdmin, userController.restoreUser); // RESTORE user - Admin only
router.get("/check-link/:regId", userController.checkRegistrationLink); // Public: Check registration link validity
router.post("/request-new-invite", userController.requestNewInvite);  // Public: Request a new invitation link
router.get("/invites/pending", authenticateToken, userController.getPendingAndResend); // Get pending invites 
router.post("/resend-invite", authenticateToken, userController.resendInvite); // Resend invitation link


module.exports = router;
