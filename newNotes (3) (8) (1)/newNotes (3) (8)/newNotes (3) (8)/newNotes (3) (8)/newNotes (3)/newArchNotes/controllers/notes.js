const noteService = require("../services/notes");
const { validateNote } = require("../validations/notes");
const noteQueries = require('../db/queries/note'); 
const userService = require("../services/user");

/*exports.getNotes = async (req, res) => {
  //Filter notes by user's ID
  const notes = await noteService.getNotes(req.user.id);  // Pass user ID to service
  res.json(notes);
};*/
// Create a new note
exports.createNote = async (req, res) => {
  // Validate the note data
  const validation = validateNote(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "Invalid data",
      errors: validation.errors
    });
  }

  // Determine user ID: admin can specify for others
  const isAdmin = req.user.role === 'admin';
  const userIdToUse = isAdmin && req.body.user_id ? req.body.user_id : req.user.id;

  // Check for duplicate title unless addAnyway is true
  if (!req.query.addAnyway) {
    const titleExists = await noteService.checkTitleExists(req.body.title, userIdToUse);
    if (titleExists) {
      return res.status(409).json({
        success: false,
        message: "A note with this title already exists. Do you want to edit it or add anyway?",
        options: { edit: true, addAnyway: true }
      });
    }
  }

  // Create the note
  const result = await noteService.create({ ...req.body, user_id: userIdToUse });
  res.status(result.code || 200).json(result);
};
// Update an existing note
exports.updateNote = async (req, res) => {
  const noteData = { ...req.body, id: req.params.id };
  const isAdmin = req.user.role === 'admin';

  // Determine user ID for duplication check
  const userIdToUse = isAdmin && req.body.user_id ? req.body.user_id : req.user.id;

  // Check for duplicate title unless addAnyway is true
  if (!req.query.addAnyway) {
    const titleExists = await noteService.checkTitleExists(req.body.title, userIdToUse, isAdmin, req.params.id);
    if (titleExists) {
      return res.status(409).json({
        success: false,
        message: "A note with this title already exists. Do you want to edit it or add anyway?",
        options: { edit: true, addAnyway: true }
      });
    }
  }

  let result;

  if (isAdmin) {
    // Admin can update any note directly
    result = await noteService.update(noteData, req.user.id, true);
  } else {
    // Regular user: check ownership or share permissions
    result = await noteService.updateSharedNote(
      noteData,
      req.user.id,
      false
    );
  }

  // Handle response based on success
  if (!result.success) {
    return res.status(
      result.message === 'Permission denied' ? 403 : 400
    ).json(result);
  }

  res.status(200).json(result);
};
/*exports.updateNote = async (req, res) => {
  const noteData = { ...req.body, id: req.params.id };

   // ===== Duplicate Title Check =====
  if (!req.query.addAnyway) {
    const titleExists = await noteService.checkTitleExists(req.body.title, req.user.id, req.params.id);

    if (titleExists) {
      return res.status(409).json({
        success: false,
        message: "A note with this title already exists.",
        options: { edit: true, addAnyway: true }
      });
    }
  }
  const result = await noteService.updateSharedNote(noteData, req.user.id);
  res.status(result.success ? 200 : 403).json(result);
};*/
// Delete a note
exports.deleteNote = async (req, res) => {
  const noteId = req.params.id;
  const userId = req.user.id;

  const isAdmin = req.user.role === 'admin';

  // Delete the note with permission checks
  const result = await noteService.deleteNote(noteId, userId, isAdmin);

  res.status(result.success ? 200 : 403).json(result);
};
// Restore a deleted note
exports.restoreNote = async (req, res) => {
  const isAdmin = req.user.role === 'admin';

  if (!isAdmin) {
    // Regular user: check if they own the note
    const note = await noteService.getById(req.params.id);
    if (!note || note.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Can only restore your own notes' });
    }
  }

  // Admin can restore any note
  const result = await noteService.restore(req.params.id);
  res.status(result.code || 200).json(result);
};
// Get all notes for the current user (owned and shared)
exports.getAllNotes = async (req, res) => {
  const userId = req.user.id;                 // Get the ID of the logged-in user
  const notes = await noteService.getNotes(userId, false); // Fetch user-specific notes
  res.json(notes);                            // Send the notes as JSON
};
// Get all notes in the system (admin only)
exports.getAllNotesAdmin = async (req, res) => {
  if (req.user.role !== 'admin') {           // Ensure the user is an admin
    return res.status(403).json({ error: 'Admin access required' }); // Deny access if not admin
  }

  const notes = await noteService.getNotes(null, true); // Fetch all notes for admin
  res.json(notes);                                     // Send all notes as JSON
};
// Share a note with another user
exports.shareNote = async (req, res) => {
  try {
    const ownerId = req.user.id; 
    const { note_id, email, permission } = req.body;

    if (!note_id || !email) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }
     // Prevent self-sharing
       const sharer = await userService.getById(ownerId);
       if (sharer.email === email) {
         return res.status(400).json({ success: false, message: "You cannot share a note with yourself" });
       }
    const result = await noteService.shareNote({ note_id, email, permission, ownerId });

    return res.status(result.success ? 200 : 403).json(result);
  } catch (err) {
    console.error("Error in shareNote handler:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
// Accept a note share invitation
exports.acceptShare = async (req, res) => {
  const { shareId } = req.params;
  // Shares are user-specific; admin doesn't override here (unless you want it to)
  const result = await noteService.updateShareStatus(shareId, 'accepted', req.user.id);
  res.status(result.success ? 200 : 403).json(result);
};
// Reject a note share invitation
exports.rejectShare = async (req, res) => {
  const { shareId } = req.params;
  // Shares are user-specific; admin doesn't override here
  const result = await noteService.updateShareStatus(shareId, 'rejected', req.user.id);
  res.status(result.success ? 200 : 403).json(result);
};
// Get all shares for the current user
exports.getShares = async (req, res) => {
  const shares = await noteService.getSharesByUser(req.user.id);
  res.json(shares);
};
// exports.revokeShare = async (req, res) => {
//   const { shareId } = req.params;
//   const isAdmin = req.user.role === 'admin';

//   // Admin can revoke any share; User must own the share
//   const result = await noteService.revokeShare(shareId, isAdmin ? null : req.user.id);
//   res.status(result.success ? 200 : 400).json(result);
// };

// Revoke a note share
exports.revokeShare = async (req, res) => {
  const { shareId } = req.params;
  const isAdmin = req.user.role === 'admin';
  const userId = req.user.id;

  try {
    // Revoke the share with permission checks
    const result = await noteService.revokeShare(shareId, userId, isAdmin);

    if (!result.success && result.message === 'Unauthorized') {
      return res.status(403).json(result);
    }

    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// Update a shared note
exports.updateSharedNote = async (req, res) => {
  const shareId = req.params.shareId;
  const { title, content } = req.body;
  const currentUserId = req.user.id;

  try {
    // Get the share details
    const share = await noteQueries.getShareById(shareId);
    if (!share) return res.status(404).json({ success: false, message: 'Share not found' });

    // Update the shared note
    const result = await noteService.updateSharedNote({ id: share.note_id, title, content },currentUserId);
    if (!result) return res.status(404).json({ success: false, message: 'Note not found' });

    res.json({ success: true, message: 'Shared note updated' });
  } catch (err) {
    console.error('Error updating shared note:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// exports.getNoteHistory = async (req, res) => {
//   const noteId = req.params.id;
//   const isAdmin = req.user.role === 'admin';

//   try {
//     const note = await noteService.getById(noteId);
//     if (!note || note.is_deleted) {
//       return res.status(404).json({ error: "Note not found" });
//     }

//     if (!isAdmin) {
//       // User: Check ownership or sharing
//       const isOwner = note.user_id === req.user.id;
//       const isShared = await noteService.isNoteSharedWithUser(noteId, req.user.id);
//       if (!isOwner && !isShared) {
//         return res.status(403).json({ error: "Access denied to note history" });
//       }
//     }

//     // Admin can view history of any note
//     const history = await noteService.getNoteHistory(noteId);
//     res.json({ history });
//   } catch (err) {
//     console.error("Error fetching note history:", err);
//     res.status(500).json({ error: "Server error" });
//   }
// };

// exports.getNoteHistory = async (noteId, isAdmin = false) => {
//   const history = await noteQueries.getNoteHistory(noteId);
//   return history.map(entry => ({
//     ...entry,
//     formatted_message: exports.formatHistoryMessage(entry)
//   }));
// };
// Get the history of changes for a note
exports.getNoteHistory = async (req, res) => {
  const noteId = req.params.id;

  // Defensive check: Ensure noteId is a string
  if (typeof noteId !== 'string') {
    return res.status(400).json({ error: 'Invalid note ID parameter' });
  }

  try {
    // Check if note exists and is not deleted
    const note = await noteService.getById(noteId);
    if (!note || note.is_deleted) {
      return res.status(404).json({ error: "Note not found" });
    }

    // Check permissions: owner or shared user
    const isOwner = note.user_id === req.user.id;
    const isShared = await noteService.isNoteSharedWithUser(noteId, req.user.id);

    if (!isOwner && !isShared) {
      return res.status(403).json({ error: "Access denied to note history" });
    }

    // Fetch and return history
    const history = await noteService.getNoteHistory(noteId);
    res.json({ history });
  } catch (err) {
    console.error("Error fetching note history:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// Format a history entry into a readable message
exports.formatHistoryMessage = (entry) => {
  const time = new Date(entry.created_at).toLocaleString();  // Format timestamp
  switch (entry.action) {
    case "shared":
      return `Shared with ${entry.changes.shared_with} (${entry.changes.permission} permission) at ${time}`;
    case "revoked":
      return `Revoked by ${entry.changes.revoked_by} (previously ${entry.changes.previous_status}) at ${time}`;
    case "created":
      return `Created at ${time}`;
    case "updated":
      return `Updated at ${time}`;
    case "deleted":
      return `Deleted at ${time}`;
    default:
      return `${entry.action} at ${time}`;
  }
};
// Create a new collection
exports.createCollection = async (req, res) => {
  const { name, isFavorites } = req.body;
  const userId = req.user.id;

  if (!name) return res.status(400).json({ success: false, message: 'Collection name required' });

  // Create the collection
  const result = await noteService.createCollection(userId, name, isFavorites);
  res.status(result.success ? 201 : 400).json(result);
};
// Get all collections for the current user
exports.getUserCollections = async (req, res) => {
  const userId = req.user.id;
  const collections = await noteService.getUserCollections(userId);
  res.json(collections);
};
// Add a note to a collection
exports.addNoteToCollection = async (req, res) => {
  const { noteId, collectionId } = req.body;
  const userId = req.user.id;
  if (!noteId || !collectionId) return res.status(400).json({ success: false, message: 'NoteId and CollectionId required' });

  // Add the note to the collection
  const result = await noteService.addNoteToCollection(noteId, collectionId, userId);
  res.status(result.success ? 200 : 403).json(result);
};
// Create note in collection
// exports.createNoteInCollection = async (req, res) => {
//   const { collectionId } = req.params;
//   const userId = req.user.id;

//   // Validate note data
//   const validation = validateNote(req.body);
//   if (!validation.valid) {
//     return res.status(400).json({
//       success: false,
//       message: "Invalid data",
//       errors: validation.errors
//     });
//   }

//   // Check if collection exists and belongs to user
//   const collections = await noteService.getUserCollections(userId);
//   const collection = collections.find(c => c.id == collectionId);
//   if (!collection) {
//     return res.status(404).json({ success: false, message: 'Collection not found' });
//   }

//   // Check title uniqueness (optional, based on existing logic)
//   if (!req.query.addAnyway) {
//     const titleExists = await noteService.checkTitleExists(req.body.title, userId);
//     if (titleExists) {
//       return res.status(409).json({
//         success: false,
//         message: "A note with this title already exists. Do you want to edit it or add anyway?",
//         options: { edit: true, addAnyway: true }
//       });
//     }
//   }

//   // Create the note
//   const noteResult = await noteService.create({ ...req.body, user_id: userId });
//   if (!noteResult.success) {
//     return res.status(500).json(noteResult);
//   }

//   // Add the note to the collection
//   const addResult = await noteService.addNoteToCollection(noteResult.id, collectionId, userId);
//   if (!addResult.success) {
//     // If adding to collection fails, we might want to delete the note or handle it
//     // For now, return the note creation success but note the collection addition failure
//     return res.status(200).json({
//       success: true,
//       message: 'Note created but failed to add to collection',
//       note: noteResult,
//       collectionError: addResult.message
//     });
//   }

//   res.status(201).json({
//     success: true,
//     message: 'Note created and added to collection',
//     note: noteResult,
//     collectionId: collectionId
//   });
// };
// Create a note and add it to a collection
/*exports.createNoteInCollection = async (req, res) => {
  try {
    const { collectionId } = req.params;
    const userId = req.user.id;

    // Validate note data
    const validation = validateNote(req.body);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: "Invalid data", errors: validation.errors });
    }

    // Check if collection exists
    const collections = await noteService.getUserCollections(userId);
    const collection = (collections || []).find(c => String(c.id) === String(collectionId));
    if (!collection) return res.status(404).json({ success: false, message: "Collection not found" });

    // Check for duplicate title
    if (!req.query.addAnyway) {
      const titleExists = await noteService.checkTitleExists(req.body.title, userId);
      if (titleExists) {
        return res.status(409).json({
          success: false,
          message: "A note with this title already exists. Do you want to edit it or add anyway?",
          options: { edit: true, addAnyway: true }
        });
      }
    }

    // Create the note
    const noteResult = await noteService.create({ ...req.body, user_id: userId });

    console.log("noteResult:", noteResult);

    if (!noteResult?.id) {
      return res.status(500).json({ success: false, message: "Note created but id was not returned", noteResult });
    }

    // Add to collection
    const addResult = await noteService.addNoteToCollection(noteResult.id, collectionId, userId, 1);

    console.log("addResult:", addResult);

    if (!addResult?.success) {
      return res.status(500).json({
        success: false,
        message: "Note created but failed to add to collection",
        note_id: noteResult.id,
        collectionError: addResult?.message
      });
    }

    // Share the new note with collection recipients
    const shareResult = await noteService.shareNoteWithCollectionRecipients(noteResult.id, collectionId, userId);
    console.log("shareResult:", shareResult);

    return res.status(201).json({
      success: true,
      message: "Note created and added to collection",
      note_id: noteResult.id,
      collectionId,
      sharing: shareResult.message
    });

  } catch (err) {
    console.error("createNoteInCollection error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};*/
// test:
exports.createNoteInCollection = async (req, res) => {
  try {
    const { collectionId } = req.params;
    const userId = req.user.id;

    const validation = validateNote(req.body);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: "Invalid data", errors: validation.errors });
    }

    const collections = await noteService.getUserCollections(userId);
    const collection = (collections || []).find(c => String(c.id) === String(collectionId));
    if (!collection) return res.status(404).json({ success: false, message: "Collection not found" });

    if (!req.query.addAnyway) {
      const titleExists = await noteService.checkTitleExists(req.body.title, userId);
      if (titleExists) {
        return res.status(409).json({
          success: false,
          message: "A note with this title already exists. Do you want to edit it or add anyway?",
          options: { edit: true, addAnyway: true }
        });
      }
    }

    const noteResult = await noteService.create({ ...req.body, user_id: userId });

    console.log("noteResult:", noteResult);

    if (!noteResult?.id) {
      return res.status(500).json({ success: false, message: "Note created but id was not returned", noteResult });
    }

    const addResult = await noteService.addNoteToCollection(noteResult.id, collectionId, userId);


    console.log("addResult:", addResult);

    if (!addResult?.success) {
      return res.status(500).json({
        success: false,
        message: "Note created but failed to add to collection",
        note_id: noteResult.id,
        collectionError: addResult?.message
      });
    }

    return res.status(201).json({
      success: true,
      message: "Note created and added to collection",
      note_id: noteResult.id,
      collectionId
    });

  } catch (err) {
    console.error("createNoteInCollection error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
// Remove a note from a collection
exports.removeNoteFromCollection = async (req, res) => {
  const { noteId, collectionId } = req.body;
  const userId = req.user.id;
  if (!noteId || !collectionId) return res.status(400).json({ success: false, message: 'NoteId and CollectionId required' });

  // Remove the note from the collection
  const result = await noteService.removeNoteFromCollection(noteId, collectionId, userId);
  res.status(result.success ? 200 : 400).json(result);
};
// Get all notes in a collection
exports.getNotesInCollection = async (req, res) => {
  const { collectionId } = req.params;
  const userId = req.user.id;

  // Fetch notes in the collection
  const result = await noteService.getNotesInCollection(collectionId, userId);
  res.status(result.success ? 200 : 404).json(result);
};
// Update a collection's name
exports.updateCollection = async (req, res) => {
  const { collectionId } = req.params;
  const userId = req.user.id;
  const { name } = req.body;

  if (!name) return res.status(400).json({ success: false, message: 'Collection name required' });

  // Check for duplicate collection name unless addAnyway is true
  if (!req.query.addAnyway) {
    const nameExists = await noteService.checkCollectionNameExists(name, userId, collectionId);
    if (nameExists) {
      return res.status(409).json({
        success: false,
        message: "A collection with this name already exists. Do you want to edit it or update anyway?",
        options: { edit: true, addAnyway: true }
      });
    }
  }

  // Update the collection
  const result = await noteService.updateCollection(collectionId, userId, name);
  res.status(result.success ? 200 : 400).json(result);
};
// Delete a collection
exports.deleteCollection = async (req, res) => {
  const { collectionId } = req.params;
  const userId = req.user.id;

  // Delete the collection
  const result = await noteService.deleteCollection(collectionId, userId);
  res.status(result.success ? 200 : 400).json(result);
};

// Share a note with multiple users
exports.shareNoteWithMultipleUsers = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { note_id, emails, permission } = req.body;

    if (!note_id || !emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ success: false, message: "Note ID and array of emails are required" });
    }

    // Prevent self-sharing: remove owner's email from list
    const ownerUser = await userService.getById(ownerId);
    const filteredEmails = emails.filter(email => email.toLowerCase() !== ownerUser.email.toLowerCase());

    if (filteredEmails.length === 0) {
      return res.status(400).json({ success: false, message: "Cannot share note with yourself only" });
    }

    // Share with multiple users
    const result = await noteService.shareNoteWithMultipleUsers(note_id, filteredEmails, permission, ownerId);

    return res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    console.error('Error sharing note with multiple users:', err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
// Share a collection with users
exports.shareCollectionWithUsers = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { collection_id, emails, permission } = req.body;

    if (!collection_id || !emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ success: false, message: 'collection_id and emails array are required' });
    }

    // Share the collection
    const result = await noteService.shareCollectionWithUsers(collection_id, emails, permission, ownerId);

    return res.status(result.success ? 200 : 400).json(result);

  } catch (err) {
    console.error('Error in shareCollectionWithUsers:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
// Accept a collection share invitation
exports.acceptCollectionShare = async (req, res) => {
  const { shareId } = req.params;
  const result = await noteService.acceptCollectionShare(shareId, req.user.id);
  res.status(result.success ? 200 : 403).json(result);
};
// Reject a collection share invitation
exports.rejectCollectionShare = async (req, res) => {
  const { shareId } = req.params;
  const result = await noteService.rejectCollectionShare(shareId, req.user.id);
  res.status(result.success ? 200 : 403).json(result);
};
// Revoke a collection share
exports.revokeCollectionShare = async (req, res) => {
  const { shareId } = req.params;
  const isAdmin = req.user.role === 'admin';
  const result = await noteService.revokeCollectionShare(shareId, req.user.id, isAdmin);
  res.status(result.success ? 200 : 400).json(result);
};
// Get all collection shares for the current user
exports.getCollectionShares = async (req, res) => {
  const shares = await noteService.getCollectionSharesByUser(req.user.id);
  res.json(shares);
};
// Revoke all shares for a specific collection
exports.revokeAllSharesForCollection = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { collection_id } = req.body;

    if (!collection_id) {
      return res.status(400).json({ success: false, message: 'collection_id is required' });
    }

    const result = await noteService.revokeAllSharesForCollection(collection_id, ownerId);
    return res.status(result.success ? 200 : 400).json(result);

  } catch (err) {
    console.error('Error in revokeAllSharesForCollection:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
// Revoke all shares for a specific note
exports.revokeAllSharesForNote = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { note_id } = req.body;

    if (!note_id) {
      return res.status(400).json({ success: false, message: 'note_id is required' });
    }

    const result = await noteService.revokeAllSharesForNote(note_id, ownerId);
    return res.status(result.success ? 200 : 400).json(result);

  } catch (err) {
    console.error('Error in revokeAllSharesForNote:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};
// Toggle favorite for a note or collection
// exports.toggleFavorite = async (req, res) => {
//   const { item_type, item_id } = req.body;
//   const user_id = req.user.id;

//   try {
//     if (!['note', 'collection'].includes(item_type)) {
//       return res.status(400).json({ error: 'Invalid item_type. Must be "note" or "collection".' });
//     }

//     let item;
//     if (item_type === 'note') {
//       item = await noteService.getById(item_id);
//       if (!item || item.is_deleted || !item.is_active) {
//         return res.status(404).json({ error: 'Note not found.' });
//       }
//       const isOwner = item.user_id === user_id;
//       const isShared = await noteService.isNoteSharedWithUser(item_id, user_id);
//       if (!isOwner && !isShared) {
//         return res.status(403).json({ error: 'Access denied. You can only favorite notes you own or have shared access to.' });
//       }
//     } else if (item_type === 'collection') {
//       item = await noteService.getCollectionById(item_id);
//       if (!item || item.is_deleted || !item.is_active || item.user_id !== user_id) {
//         return res.status(404).json({ error: 'Collection not found or access denied.' });
//       }
//     }

//     const existingFavorite = await noteService.getUserFavorite(user_id, item_type, item_id);
//     if (existingFavorite) {
//       await noteService.updateUserFavorite(existingFavorite.id, { is_deleted: 1 });
//       res.json({ message: 'Unfavorited successfully.', favorited: false });
//     } else {
//       await noteService.createUserFavorite({ user_id, item_type, item_id });
//       res.json({ message: 'Favorited successfully.', favorited: true });
//     }
//   } catch (error) {
//     console.error('Error toggling favorite:', error);
//     res.status(500).json({ error: 'Internal server error.' });
//   }
// };

// UPDATED: Toggle favorite for a note or collection
exports.toggleFavorite = async (req, res) => {
  const { item_type, item_id } = req.body;
  const user_id = req.user.id;

  try {
    if (!['note', 'collection'].includes(item_type)) {
      return res.status(400).json({ error: 'Invalid item_type. Must be "note" or "collection".' });
    }

    let item;
    if (item_type === 'note') {
      item = await noteService.getById(item_id);
      if (!item || item.is_deleted || !item.is_active) {
        return res.status(404).json({ error: 'Note not found.' });
      }
      const isOwner = item.user_id === user_id;
      const isShared = await noteService.isNoteSharedWithUser(item_id, user_id);
      if (!isOwner && !isShared) {
        return res.status(403).json({ error: 'Access denied. You can only favorite notes you own or have shared access to.' });
      }
    } else if (item_type === 'collection') {
      item = await noteService.getCollectionById(item_id);
      if (!item || item.is_deleted || !item.is_active) {
        return res.status(404).json({ error: 'Collection not found.' });
      }
      const isOwner = item.user_id === user_id;
      const isShared = await noteService.isCollectionSharedWithUser(item_id, user_id);
      if (!isOwner && !isShared) {
        return res.status(403).json({ error: 'Access denied. You can only favorite collections you own or have shared access to.' });
      }
    }

    // Check for ANY existing favorite (including soft-deleted)
    const existingFavorite = await noteService.getUserFavoriteAny(user_id, item_type, item_id);  // NEW: Check all, not just active

    if (existingFavorite) {
      // If it's already active (favorited), unfavorite it
      if (existingFavorite.is_deleted === 0 && existingFavorite.is_active === 1) {
        await noteService.updateUserFavorite(existingFavorite.id, { is_deleted: 1 });
        res.json({ message: 'Unfavorited successfully.', favorited: false });
      } else {
        // If it's soft-deleted, reactivate it (re-favorite)
        await noteService.updateUserFavorite(existingFavorite.id, { is_deleted: 0, is_active: 1 });
        res.json({ message: 'Favorited successfully.', favorited: true });
      }
    } else {
      // No favorite exists at all, create new
      await noteService.createUserFavorite({ user_id, item_type, item_id });
      res.json({ message: 'Favorited successfully.', favorited: true });
    }
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};
// Get user's favorites
exports.getUserFavorites = async (req, res) => {
  const user_id = req.user.id;

  try {
    const favorites = await noteService.getUserFavorites(user_id);
    const results = await Promise.all(favorites.map(async (fav) => {
      let item = null;
      if (fav.item_type === 'note') {
        item = await noteService.getById(fav.item_id);
      } else if (fav.item_type === 'collection') {
        item = await noteService.getCollectionById(fav.item_id);
      }
      return { ...fav, item };
    }));

    // Filter out favorites where the item is deleted or inactive
    const filteredResults = results.filter(fav => fav.item && fav.item.is_deleted === 0 && fav.item.is_active === 1);

    res.json(filteredResults);
  } catch (error) {
    console.error('Error fetching favorites:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};
