const express = require("express");
const router = express.Router();
const noteController = require("../controllers/notes");
const authenticateToken = require("../middleware/auth");  // Import JWT middleware
const isAdmin= require("../middleware/isAdmin");

// Protected routes (require JWT token)
router.get("/", authenticateToken, noteController.getAllNotes);             // GET user's notes (filtered by req.user.id)
router.get("/all",authenticateToken, isAdmin ,noteController.getAllNotesAdmin);  // Admin: View all notes
router.post("/", authenticateToken, noteController.createNote);          // CREATE note (associate with req.user.id)
router.put("/:id", authenticateToken, noteController.updateNote);        // UPDATE note (check ownership)
router.delete("/:id", authenticateToken, noteController.deleteNote);     // DELETE note (check ownership)
router.patch("/restore/:id", authenticateToken, noteController.restoreNote); // RESTORE note (check ownership)
router.post('/share', authenticateToken, noteController.shareNote);  // Owners/admins can share notes
router.put('/shares/:shareId/accept',authenticateToken, noteController.acceptShare) // Shared users can accept shares
router.put('/shares/:shareId/reject',authenticateToken, noteController.rejectShare ) // Shared users can reject shares
router.delete('/shares/:shareId/revoke',authenticateToken, noteController.revokeShare ) // Owners/admins can revoke shares
router.get('/shares',authenticateToken, noteController.getShares); // Get all shares for the user
router.put('/shares/:shareId', authenticateToken, noteController.updateSharedNote); // Shared users can update shared notes
router.get("/:id/history", authenticateToken, noteController.getNoteHistory); //new route to get note history
router.post('/collections', authenticateToken, noteController.createCollection); // Create a new collection
router.get('/collections', authenticateToken, noteController.getUserCollections); // Get all collections for the user
router.post('/collections/add-note', authenticateToken, noteController.addNoteToCollection); // Add a note to a collection
router.post('/collections/:collectionId/notes', authenticateToken, noteController.createNoteInCollection); // Create a new note within a specific collection
router.delete('/collections/remove-note', authenticateToken, noteController.removeNoteFromCollection); // Remove a note from a collection
router.get('/collections/:collectionId/notes', authenticateToken, noteController.getNotesInCollection); // Get all notes within a specific collection
router.delete('/collections/:collectionId', authenticateToken, noteController.deleteCollection); // Delete a collection
router.post('/share/multiple', authenticateToken, noteController.shareNoteWithMultipleUsers); // Share a note with multiple users
router.post('/share/collection', authenticateToken, noteController.shareCollectionWithUsers); // Share a collection with multiple users
router.put('/collections/shares/:shareId/accept', authenticateToken, noteController.acceptCollectionShare); // Accept collection share
router.put('/collections/shares/:shareId/reject', authenticateToken, noteController.rejectCollectionShare); // Reject collection share
router.delete('/collections/shares/:shareId/revoke', authenticateToken, noteController.revokeCollectionShare); // Revoke collection share
router.get('/collections/shares', authenticateToken, noteController.getCollectionShares); // Get all collection shares for the user
router.put('/collections/:collectionId', authenticateToken, noteController.updateCollection); // Update collection details
router.post('/revoke/note', authenticateToken, noteController.revokeAllSharesForNote); // Revoke all shares for a specific note
router.post('/revoke/all-shares/collection', authenticateToken, noteController.revokeAllSharesForCollection); // Revoke all shares for a specific collection
//Favorites routes
router.post('/favorites/toggle', authenticateToken, noteController.toggleFavorite); // Toggle favorite status for a note
router.get('/favorites', authenticateToken, noteController.getUserFavorites); // Get all favorite notes for the user
module.exports = router;
