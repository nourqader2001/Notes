
const NoteModel = require("../models/notes");
const noteQueries = require("../db/queries/note");
const userQueries = require("../db/queries/user");
const constants = require("../util/constantsResponse");
const { transform } = require("../helpers/transform");
const emailService = require("../services/emailService");
const crypto = require('crypto');
const userService = require("./user"); 
require('dotenv').config();

/*exports.create = async (noteData, isAdmin = false) => {
//   // Admin can create notes for any user; otherwise, use provided user_id
//   const note = new NoteModel(noteData.title, noteData.content, noteData.user_id);
//   note.id = transform();
//   note.user_id = noteData.user_id;
//   const result = await noteQueries.insert(note);
//   if (result) {
//     await exports.logNoteHistory(note.id, noteData.user_id, isAdmin ? "created_by_admin" : "created");
//     return constants.insertSuccess;
//   } else {
//     return constants.insertError;
//   }
// };*/
// Merged create function 
exports.create = async (noteData, isAdmin = false) => {
  const note = new NoteModel(noteData.title, noteData.content, noteData.user_id);
  note.id = transform();
  note.user_id = noteData.user_id;

  const result = await noteQueries.insert(note);

  if (result) {
    await exports.logNoteHistory(note.id, noteData.user_id, isAdmin ? "created_by_admin" : "created");

 
    return { ...constants.insertSuccess, success: true, id: note.id };
  } else {
    return { ...constants.insertError, success: false };
  }
};
// Merged getNotes function
exports.getNotes = async (userId, isAdmin = false) => {
  try {
    if (isAdmin) {
      return await noteQueries.selectNotes();
    } else {
      const ownedNotes = await noteQueries.selectNotesByUser(userId);
      const sharedNotes = await noteQueries.getSharedNotesForUser(userId);
      const allNotes = [...ownedNotes, ...sharedNotes];
      const uniqueNotes = allNotes.filter((note, index, self) =>
        index === self.findIndex(n => n.id === note.id)
      );
      return uniqueNotes;
    }
  } catch (err) {
    console.error('Error fetching notes:', err);
    return [];
  }
};
/*exports.getAll = async () => {
  // Admin method: Get all notes (no filter)
  return noteQueries.selectNotes();
};*/
// Merged getAllByUser function
exports.getAllByUser = async (userId, isAdmin = false) => {
  if (isAdmin) {
    // Admin: Can get notes for any user
    return noteQueries.selectNotesByUser(userId);
  } else {
    // User: Only their own
    return noteQueries.selectNotesByUser(userId);
  }
};
// Merged getById function
exports.getById = async (noteId) => {
  console.log('Fetching note by ID:', noteId); 
  const result = await noteQueries.selectOne({ id: noteId });
  return result && result[0] ? result[0] : null;
};
// Merged updateSharedNote function
exports.updateSharedNote = async (noteData, currentUserId, isAdmin = false) => {
  const existing = await noteQueries.selectOne({ id: noteData.id });
  if (!existing || !existing[0]) return { success: false, message: "Note not found" };
  const note = existing[0];

  if (!isAdmin) {
    // User: Check ownership or sharing permissions
    const isOwner = note.user_id === currentUserId;
    let canEdit = isOwner;
    if (!isOwner) {
      const shared = await noteQueries.getShareByNoteAndUser({
        note_id: noteData.id,
        shared_with_user_id: currentUserId,
      });
      if (shared && shared.permission === "edit") canEdit = true;
    }
    if (!canEdit) return { success: false, message: "Permission denied" };
  }
  // Admin: No permission check needed

  const updatedNote = {
    ...note,
    title: noteData.title,
    content: noteData.content,
  };
  const result = await noteQueries.update(updatedNote);
  if (result) {
    const changes = exports.computeChanges(note, updatedNote);
    const isOwner = note.user_id === currentUserId;
    const action = isOwner ? "updated_by_owner" : (isAdmin ? "updated_by_admin" : "updated");
    await exports.logNoteHistory(note.id, currentUserId, action, changes);
    return { success: true, message: "Note updated" };
  } else {
    return { success: false, message: "Failed to update" };
  }
};
// Merged deleteNote function
exports.deleteNote = async (noteId, userId, isAdmin = false) => {
  try {
    const existingArr = await noteQueries.selectOne({ id: noteId });
    if (!existingArr || !existingArr[0]) return { success: false, message: 'Note not found' };

    const note = existingArr[0];

    let canDelete = false;

    if (isAdmin) {
      canDelete = true; // Admin can delete any note
    } else if (note.user_id === userId) {
      canDelete = true; // Owner can delete
    } else {
      // Check shared permissions
      const shared = await noteQueries.getShareByNoteAndUser({
        note_id: noteId,
        shared_with_user_id: userId
      });
      if (shared && shared.permission === 'edit') canDelete = true;
    }

    if (!canDelete) return { success: false, message: 'Permission denied' };

    await noteQueries.delete(noteId); 
    await exports.logNoteHistory(noteId, userId, isAdmin ? "deleted_by_admin" : "deleted");
    return { success: true, message: 'Note deleted successfully' };

  } catch (err) {
    console.error('Error deleting note:', err);
    return { success: false, message: 'Server error' };
  }
};
// Merged restore function
exports.restore = async (noteId, isAdmin = false) => {
  const existing = await noteQueries.selectOne({ id: noteId });
  if (!existing || !existing[0]) return constants.itemNotFound;

  const result = await noteQueries.restore(noteId);
  if (result) {
    // Log restore action (assuming userId is available; adjust if needed)
    // await exports.logNoteHistory(noteId, userId, isAdmin ? "restored_by_admin" : "restored");
  }
  return result ? constants.restoreSuccess : constants.restoreError;
};
// Merged shareNote function
exports.shareNote = async ({ note_id, email, permission = 'view', ownerId }, isAdmin = false) => {
  try {
    const note = await noteQueries.selectOne({ id: note_id });
    if (!note || note.length === 0) return { success: false, error: "Note not found" };
    
    if (!isAdmin && note[0].user_id !== ownerId) return { success: false, error: "Not authorized" };
    // Admin: Can share any note

    let user = await userQueries.selectOne({ email });
    let sharedUserId;

    if (!user || user.length === 0) {
      const expiresAt = new Date(Date.now() + Number(process.env.INVITATION_EXPIRE_Minutes) * 1 * 60 * 1000);
      const newUser = {
        id: Date.now().toString(),
        name: email.split('@')[0],
        email,
        role: 'user',
        password: null,
        phone: null,
        is_active: 0,
        registration_id: Date.now().toString(),
        expires_at: expiresAt,
        invited_by: ownerId,  
      };
      const inserted = await userQueries.insert(newUser);
      if (!inserted) return { success: false, error: "Failed to create new user" };
      sharedUserId = newUser.id;
     
       const invitationLink = `${process.env.FRONTEND_URL}/register?reg=${newUser.registration_id}`;
      //const invitationLink = `${process.env.FRONTEND_URL}${process.env.INVITATION_PATH}${newUser.registration_id}`;
      await emailService.sendInvitation(email, invitationLink);
    } else {
      sharedUserId = user[0].id;
    }

    const shareData = { note_id, shared_with_user_id: sharedUserId, permission, status: 'pending', owner_id: ownerId };
    const result = await noteQueries.insertShare(shareData);

    // NEW: Log sharing event after successful insertion
    if (result) {
      await exports.logNoteHistory(note_id, ownerId, "shared", {
        shared_with: email,
        permission: permission
      });
    }

    return result ? { success: true, message: "Shared with pending status" } : { success: false, error: "Failed" };
  } catch (err) {
    console.error("Error sharing note:", err);
    return { success: false, error: "Server error" };
  }
};
// Merged update function
exports.update = async (noteData, userId, isAdmin = false) => {
  try {
    const existing = await noteQueries.selectOne({ id: noteData.id });
    if (!existing || !existing[0]) return { success: false, message: "Note not found" };

    const updatedNote = {
      ...existing[0],
      title: noteData.title ?? existing[0].title,
      content: noteData.content ?? existing[0].content,
    };

    const result = await noteQueries.update(updatedNote);
    if (result) {
      const changes = exports.computeChanges(existing[0], updatedNote);
      const isOwner = existing[0].user_id === userId;
      const action = isOwner ? "updated_by_owner" : (isAdmin ? "updated_by_admin" : "updated");
      await exports.logNoteHistory(noteData.id, userId, action, changes);
    }
    return result ? { success: true, message: "Note updated successfully" } : { success: false, message: "Failed to update note" };
  } catch (err) {
    console.error("Error updating note:", err);
    return { success: false, message: "Server error" };
  }
};
// Get shares for a user
exports.getSharesByUser = async (userId, isAdmin = false) => {
  if (isAdmin) {
    // Admin: Get all shares
    return noteQueries.getAllShares();
  } else {
    // User: Get only their shares
    return noteQueries.getSharesByUser(userId);
  }
};
// Update share status (accept/reject)
exports.updateShareStatus = async (shareId, status, userId, isAdmin = false) => {
  const share = await noteQueries.getShareById(shareId);
  if (!share) return { success: false, message: 'Share not found' };

  if (!isAdmin && share.shared_with_user_id !== userId) return { success: false, message: 'Unauthorized' };
  // Admin: Can update any share status

  const user = await userService.getById(userId);
  if (!user || user.is_active === 0) return { success: false, message: 'Account not active' };

  const result = await noteQueries.updateShareStatus(shareId, status);
  if (!result) return { success: false, message: 'Failed to update status' };

  // Log share acceptance or rejection
  const action = status === 'accepted' ? 'share_accepted' : 'share_rejected';
  await exports.logNoteHistory(share.note_id, userId, action, {
    share_id: shareId,
    previous_status: share.status
  });

  return {
    success: true,
    message: status === 'accepted' ? 'Note accepted successfully' : 'Note rejected successfully',
    share: {
      share_id: shareId,
      status
    }
  };
};
// Revoke a share
exports.revokeShare = async (shareId, userId, isAdmin = false) => {
  const share = await noteQueries.getShareById(shareId);
  if (!share) return { success: false, message: 'Share not found' };

  const note = await noteQueries.selectOne({ id: share.note_id });
  if (!note || note.length === 0) return { success: false, message: 'Note not found' };

  // Permission check: Note owner or admin only
  if (!isAdmin && note[0].user_id !== userId) {
    console.log(`Unauthorized attempt by userId: ${userId}`);
    return { success: false, message: 'Unauthorized' };
  }

  // Removed status check: Allow revocation at any time after sharing
  // (No longer restricted to 'pending' or 'accepted')

  // Update status to 'revoked' (preserves record for history)
  const result = await noteQueries.updateShareStatus(shareId, 'revoked');
  if (!result) return { success: false, message: 'Failed to revoke share' };

  // NEW: Log revoking event after successful revocation
  if (result) {
    const loggingUserId = userId || note[0].user_id;
    console.log(`Logging revoke for note ${share.note_id} by user ${loggingUserId}`);
    await exports.logNoteHistory(share.note_id, loggingUserId, "revoked", {
      revoked_by: loggingUserId,
      previous_status: share.status,
      shared_with: (await userService.getById(share.shared_with_user_id))?.email || "unknown"
    }).catch(console.error);
  }

  // Notifications: Send appropriate message based on original status
  const recipient = await userService.getById(share.shared_with_user_id);
  if (recipient) {
    let message;
    if (share.status === 'accepted') {
      message = `Access to note "${note[0].title}" has been revoked.`;
    } else if (share.status === 'pending') {
      message = `Your share request for note "${note[0].title}" has been canceled.`;
    } else {
      message = `The share for note "${note[0].title}" has been revoked.`;
    }
    await emailService.sendNotification(recipient.email, message);
  }

  return { success: true, message: 'Share revoked successfully' };
};
// Check if a note title exists for a user
exports.checkTitleExists = async (title, userId, isAdmin = false, excludeId = null) => {
  if (isAdmin) {
    // Admin: Check globally (no user filter)
    const result = await noteQueries.selectNotes();
    return result.some(note => note.title.toLowerCase() === title.toLowerCase() && note.id !== excludeId);
  } else {
    // User: Check only their notes
    const result = await noteQueries.selectNotesByUser(userId);
    return result.some(note => note.title.toLowerCase() === title.toLowerCase() && note.id !== excludeId);
  }
};
// Check if a collection name exists for a user
exports.checkCollectionNameExists = async (name, userId, excludeId = null) => {
  const collections = await noteQueries.getUserCollections(userId);
  return collections.some(collection => collection.name.toLowerCase() === name.toLowerCase() && collection.id !== excludeId);
};
// Log note history
exports.logNoteHistory = async (noteId, userId, action, changes = {}) => {
  console.log(`Attempting to log history for note ${noteId}, user ${userId}, action ${action}`);
  const user = await userService.getById(userId);
  if (!user) {
    console.log(`User ${userId} not found, cannot log history`);
    return false;
  }

  // Sanitize changes to ensure it's a plain object without circular refs
  const sanitizedChanges = {};
  for (const [key, value] of Object.entries(changes)) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      sanitizedChanges[key] = value;
    } else {
      // Convert complex objects to JSON strings
      try {
        sanitizedChanges[key] = JSON.stringify(value);
      } catch (e) {
        // If JSON.stringify fails, convert to string
        sanitizedChanges[key] = String(value);
      }
    }
  }

  const historyEntry = {
    note_id: noteId,
    user_id: userId,
    user_name: user.name,
    user_email: user.email,
    action,
    changes: sanitizedChanges,  // Use sanitized changes
    created_at: new Date()
  };
  console.log(`Inserting history entry:`, historyEntry);
  const result = await noteQueries.insertNoteHistory(historyEntry);
  console.log(`History insert result: ${result}`);
  return result;
};
// Compute changes between old and new note
exports.computeChanges = (oldNote, newNote) => {
  const trackFields = ["title", "content"];
  const changes = {};
  trackFields.forEach(field => {
    if (oldNote[field] !== newNote[field]) {
      changes[field] = { old: oldNote[field], new: newNote[field] };
    }
  });
  return changes;
};
// Get note history
exports.getNoteHistory = async (noteId, isAdmin = false) => {
  // Admin: Can view history of any note; User: Already checked in controller
  return await noteQueries.getNoteHistory(noteId);
};
// Check if a note is shared with a specific user
exports.isNoteSharedWithUser = async (noteId, userId) => {
  const share = await noteQueries.getShareByNoteAndUser({ note_id: noteId, shared_with_user_id: userId });
  return !!share;
};
// Create a new collection
exports.createCollection = async (userId, name, isFavorites = false) => {
  if (!name.trim()) return { success: false, message: 'Collection name required' };

  // Check for duplicate collection name
  const nameExists = await exports.checkCollectionNameExists(name, userId);
  if (nameExists) {
    return { success: false, message: 'A collection with this name already exists' };
  }

  const result = await noteQueries.createCollection(userId, name, isFavorites);
  return result ? { success: true, message: 'Collection created', id: result } : { success: false, message: 'Failed to create collection' };
};
// Get user collections
exports.getUserCollections = async (userId) => {
  try {
    const ownedCollections = await noteQueries.getUserCollections(userId);
    const sharedCollections = await noteQueries.getSharedCollectionsForUser(userId);
    const allCollections = [...ownedCollections, ...sharedCollections];
    const uniqueCollections = allCollections.filter((collection, index, self) =>
      index === self.findIndex(c => c.id === collection.id)
    );
    return uniqueCollections;
  } catch (err) {
    console.error('Error fetching user collections:', err);
    return [];
  }
};
// Add note to collection
exports.addNoteToCollection = async (noteId, collectionId, userId, createdInCollection = 0) => {
  // Check if collection belongs to user
  const collections = await this.getUserCollections(userId);
  const collection = collections.find(c => c.id == collectionId);
  if (!collection) {
    return { success: false, message: 'Collection not found or access denied' };
  }

  // Check if note belongs to user
  const note = await this.getById(noteId);
  if (!note || note.user_id !== userId) {
    return { success: false, message: 'Note not found or access denied' };
  }

  const result = await noteQueries.addNoteToCollection(noteId, collectionId, createdInCollection);
  if (result.success) {
    // Log adding to collection
    await exports.logNoteHistory(noteId, userId, "added_to_collection", {
      collection_id: collectionId,
      collection_name: collection.name
    });

    // Automatically share the new note with all users who have accepted shares for this collection
    try {
      const acceptedShares = await noteQueries.getAcceptedCollectionSharesForCollection(collectionId);
      for (const share of acceptedShares) {
        // Check if a share already exists for this note and user
        const existingShare = await noteQueries.getShareByNoteAndUser({
          note_id: noteId,
          shared_with_user_id: share.shared_with_user_id
        });

        if (!existingShare) {
          // Create a new share for the note
          const shareData = {
            note_id: noteId,
            shared_with_user_id: share.shared_with_user_id,
            permission: share.permission,
            status: 'accepted', // Since collection share is accepted, note share should also be accepted
            owner_id: userId
          };

          await noteQueries.insertShare(shareData);

          // Log the sharing action
          await this.logNoteHistory(noteId, userId, "shared", {
            shared_with: share.email,
            permission: share.permission,
            reason: "added_to_shared_collection"
          });
        }
      }
    } catch (err) {
      console.error('Error auto-sharing note with collection recipients:', err);
      // Don't fail the entire operation if auto-sharing fails
    }

    return { success: true, message: 'Note added to collection' };
  } else if (result.reason === 'duplicate') {
    return { success: false, message: 'Note already in collection' };
  } else {
    return { success: false, message: 'Failed to add note' };
  }
};
// Remove note from collection
// exports.removeNoteFromCollection = async (noteId, collectionId, userId) => {
//   const result = await noteQueries.removeNoteFromCollection(noteId, collectionId);
//   if (result) {
//     // Log removing from collection
//     await exports.logNoteHistory(noteId, userId, "removed_from_collection", {
//       collection_id: collectionId,
//       collection_name:collection_name
//     });
//   }
//   return result ? { success: true, message: 'Note removed from collection' } : { success: false, message: 'Failed to remove note from collection' };
// };

exports.removeNoteFromCollection = async (noteId, collectionId, userId) => {
  const collections = await this.getUserCollections(userId);
  const collection = (collections || []).find(c => String(c.id) === String(collectionId));

  if (!collection) {
    return { success: false, message: 'Collection not found or access denied' };
  }
  const result = await noteQueries.removeNoteFromCollection(noteId, collectionId);
  if (result) {
   const collections = await this.getUserCollections(userId);
    const collection = (collections || []).find(c => String(c.id) === String(collectionId));

    await exports.logNoteHistory(noteId, userId, "removed_from_collection", {
      collection_id: collectionId,
      collection_name: collection?.name || null
    });

  }

  return result
    ? { success: true, message: 'Note removed from collection' }
    : { success: false, message: 'Failed to remove note from collection' };
};

// Get notes in a collection
exports.getNotesInCollection = async (collectionId, userId) => {
  const collections = await this.getUserCollections(userId);
  const collection = collections.find(c => c.id === parseInt(collectionId));
  if (!collection) return { success: false, message: 'Collection not found' };
  const notes = await noteQueries.getNotesInCollection(collectionId);
  return { success: true, notes };
};
// Update collection name
exports.updateCollection = async (collectionId, userId, newName) => {
  if (!newName.trim()) return { success: false, message: 'Collection name required' };

  // Check for duplicate collection name
  const nameExists = await exports.checkCollectionNameExists(newName, userId, collectionId);
  if (nameExists) {
    return { success: false, message: 'A collection with this name already exists' };
  }

  const result = await noteQueries.updateCollection(collectionId, userId, newName);
  return result ? { success: true, message: 'Collection updated' } : { success: false, message: 'Failed to update collection' };
};
// Delete collection
exports.deleteCollection = async (collectionId, userId) => {
  const result = await noteQueries.deleteCollection(collectionId, userId);
  return result ? { success: true, message: 'Collection deleted' } : { success: false, message: 'Failed to delete collection' };
};
// Share note with multiple users
exports.shareNoteWithMultipleUsers = async (noteId, emails, permission = 'view', ownerId) => {
  try {
    const note = await exports.getById(noteId);
    if (!note) return { success: false, message: "Note not found" };
    if (note.user_id !== ownerId) return { success: false, message: "Unauthorized" };

    const results = [];

    for (const email of emails) {
      // Check if the user exists
      let user = await userQueries.selectOne({ email });

      if (!user || user.length === 0) {
        // Add new invited user
        const expiresAt = new Date(Date.now() + Number(process.env.INVITATION_EXPIRE_Minutes) * 60 * 1000);
        const newUser = {
          id: Date.now().toString(),
          name: email.split('@')[0],
          email,
          role: 'user',
          password: null,
          phone: null,
          is_active: 0,
          registration_id: Date.now().toString(),
          expires_at: expiresAt,
          invited_by: ownerId,
        };

        const inserted = await userQueries.insert(newUser);
        if (!inserted) {
          results.push({ email, success: false, message: "Failed to create user" });
          continue;
        }
        user = [newUser];

        // Send invitation email (async)
        // In shareNote, shareNoteWithMultipleUsers, etc.
        const invitationLink = `${process.env.FRONTEND_URL}/register?reg=${newUser.registration_id}`;
        //const invitationLink = `${process.env.FRONTEND_URL}${process.env.INVITATION_PATH}${newUser.registration_id}`;
        emailService.sendInvitation(email, invitationLink).catch(console.error);
      }

      const sharedUserId = user[0].id;

      // Check for existing share
      const existingShare = await noteQueries.getShareByNoteAndUser({ note_id: noteId, shared_with_user_id: sharedUserId });
      if (existingShare) {
        results.push({ email, success: false, message: "Already shared with this user" });
        continue;
      }

      // Insert share
      const shareData = {
        note_id: noteId,
        shared_with_user_id: sharedUserId,
        permission,
        status: 'pending',
        owner_id: ownerId,
      };

      const shareInserted = await noteQueries.insertShare(shareData);
      if (!shareInserted) {
        results.push({ email, success: false, message: "Failed to share note" });
        continue;
      }

      // Log history asynchronously (don't await)
      exports.logNoteHistory(noteId, ownerId, "shared", {
        shared_with: email,
        permission: permission,
      }).catch(console.error);

      results.push({ email, success: true, message: "Share created" });
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? "Note shared with all users" : "Note shared with some users. See details.",
    };
  } catch (err) {
    console.error("Error sharing note with multiple users:", err);
    return { success: false, message: "Internal server error" };
  }
};
// Share collection with users (now inserts into shared_collections + shares notes)
exports.shareCollectionWithUsers = async (collectionId, emails, permission = 'view', ownerId) => {
  try {
    const collections = await this.getUserCollections(ownerId);
    const collection = collections.find(c => c.id == collectionId);
    if (!collection) return { success: false, message: 'Collection not found' };

    const results = [];
    for (const email of emails) {
      let user = await userQueries.selectOne({ email });
      if (!user || user.length === 0) {
        // Create invited user (same as before)
        const expiresAt = new Date(Date.now() + Number(process.env.INVITATION_EXPIRE_Minutes) * 60 * 1000);
        const newUser = {
          id: Date.now().toString(),
          name: email.split('@')[0],
          email,
          role: 'user',
          password: null,
          phone: null,
          is_active: 0,
          registration_id: Date.now().toString(),
          expires_at: expiresAt,
          invited_by: ownerId,
        };
        const inserted = await userQueries.insert(newUser);
        if (!inserted) {
          results.push({ email, success: false, message: 'Failed to create user' });
          continue;
        }
        user = [newUser];
        const invitationLink = `${process.env.FRONTEND_URL}/register?reg=${newUser.registration_id}`;
        emailService.sendInvitation(email, invitationLink).catch(console.error);
      }

      const sharedUserId = user[0].id;
      if (sharedUserId === ownerId) {
        results.push({ email, success: false, message: 'Cannot share with yourself' });
        continue;
      }

      // Insert collection share
      const collectionShareData = {
        collection_id: collectionId,
        shared_with_user_id: sharedUserId,
        permission,
        status: 'pending'
      };
      const collectionShareInserted = await noteQueries.insertCollectionShare(collectionShareData);
      if (!collectionShareInserted) {
        results.push({ email, success: false, message: 'Failed to share collection' });
        continue;
      }

      // Share all notes in the collection (existing logic)
      const notesInCollection = await noteQueries.getNotesInCollection(collectionId);
      for (const note of notesInCollection) {
        const existingShare = await noteQueries.getShareByNoteAndUser({ note_id: note.id, shared_with_user_id: sharedUserId });
        if (!existingShare) {
          const shareData = {
            note_id: note.id,
            shared_with_user_id: sharedUserId,
            permission,
            status: 'pending',
            owner_id: ownerId,
          };
          await noteQueries.insertShare(shareData);
          await this.logNoteHistory(note.id, ownerId, 'shared', { shared_with: email, permission });
        }
      }

      results.push({ email, success: true, message: 'Collection and notes shared' });
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? 'Collection shared with all users' : 'Collection sharing partially succeeded'
    };
  } catch (err) {
    console.error('Error sharing collection with users:', err);
    return { success: false, message: 'Server error' };
  }
};
// Accept collection share (accepts collection + all its notes)
exports.acceptCollectionShare = async (shareId, userId) => {
  const share = await noteQueries.getCollectionShareById(shareId);
  if (!share || share.shared_with_user_id !== userId) return { success: false, message: 'Unauthorized' };

  const updated = await noteQueries.updateCollectionShareStatus(shareId, 'accepted');
  if (!updated) return { success: false, message: 'Failed to accept' };

  // Accept all note shares in the collection
  const notesInCollection = await noteQueries.getNotesInCollection(share.collection_id);
  for (const note of notesInCollection) {
    const noteShare = await noteQueries.getShareByNoteAndUser({ note_id: note.id, shared_with_user_id: userId });
    if (noteShare && noteShare.status === 'pending') {
      await noteQueries.updateShareStatus(noteShare.id, 'accepted');
    }
  }

  return { success: true, message: 'Collection share accepted' };
};
// Reject collection share (rejects collection + all its notes)
exports.rejectCollectionShare = async (shareId, userId) => {
  const share = await noteQueries.getCollectionShareById(shareId);
  if (!share || share.shared_with_user_id !== userId) return { success: false, message: 'Unauthorized' };

  const updated = await noteQueries.updateCollectionShareStatus(shareId, 'rejected');
  if (!updated) return { success: false, message: 'Failed to reject' };

  // Reject all note shares in the collection
  const notesInCollection = await noteQueries.getNotesInCollection(share.collection_id);
  for (const note of notesInCollection) {
    const noteShare = await noteQueries.getShareByNoteAndUser({ note_id: note.id, shared_with_user_id: userId });
    if (noteShare && noteShare.status === 'pending') {
      await noteQueries.updateShareStatus(noteShare.id, 'rejected');
    }
  }

  return { success: true, message: 'Collection share rejected' };
};
// Revoke collection share (revokes collection + all its notes)
exports.revokeCollectionShare = async (shareId, userId, isAdmin = false) => {
  const share = await noteQueries.getCollectionShareById(shareId);
  if (!share) return { success: false, message: 'Share not found' };

  const collection = await this.getCollectionById(share.collection_id);
  if (!isAdmin && collection.user_id !== userId) {
    return { success: false, message: 'Unauthorized' };
  }

  const updated = await noteQueries.updateCollectionShareStatus(shareId, 'revoked');
  if (!updated) return { success: false, message: 'Failed to revoke' };

  // Revoke all note shares in the collection
  const notesInCollection = await noteQueries.getNotesInCollection(share.collection_id);
  for (const note of notesInCollection) {
    const noteShare = await noteQueries.getShareByNoteAndUser({ note_id: note.id, shared_with_user_id: share.shared_with_user_id });
    if (noteShare) {
      const updated = await noteQueries.updateShareStatus(noteShare.id, 'revoked');
      if (updated) {
        // Log the revocation for each note
        await exports.logNoteHistory(note.id, userId, "revoked", {
          revoked_by: userId,
          previous_status: noteShare.status,
          shared_with: (await userService.getById(share.shared_with_user_id))?.email || "unknown"
        }).catch(console.error);
      }
    }
  }

  return { success: true, message: 'Collection share revoked' };
};
// Get collection shares by user
exports.getCollectionSharesByUser = async (userId) => {
  return await noteQueries.getCollectionSharesByUser(userId);
};
// Revoke collection sharing from multiple users
exports.revokeCollectionSharing = async (collectionId, emails, ownerId) => {
  try {
    // Check if the user owns the collection
    const collections = await this.getUserCollections(ownerId);
    const collection = collections.find(c => c.id == collectionId);
    if (!collection) {
      return { success: false, message: 'Collection not found or access denied' };
    }

    // 1. Get all notes in the collection
    const notesInCollection = await noteQueries.getNotesInCollection(collectionId);
    if (!notesInCollection.length) {
      return { success: false, message: 'Collection is empty or not found' };
    }

    // 2. Process each email
    const results = [];

    for (const email of emails) {
      let user = await userQueries.selectOne({ email });
      if (!user || user.length === 0) {
        results.push({ email, success: false, message: 'User not found' });
        continue;
      }

      const sharedUserId = user[0].id;

      // 3. Revoke shares for each note in the collection
      const noteResults = [];
      for (const note of notesInCollection) {
        const noteId = note.id;

        // Find and update the share status to 'revoked'
        const share = await noteQueries.getShareByNoteAndUser({ note_id: noteId, shared_with_user_id: sharedUserId });
        if (!share) {
          noteResults.push({ noteId, success: false, message: 'No share found' });
          continue;
        }

        const updated = await noteQueries.updateShareStatus(share.id, 'revoked');
        if (updated) {
          // Log revocation
          await exports.logNoteHistory(noteId, ownerId, "revoked", { revoked_by: ownerId, previous_status: share.status, shared_with: email }).catch(console.error);
          noteResults.push({ noteId, success: true });
        } else {
          noteResults.push({ noteId, success: false, message: 'Failed to revoke share' });
        }
      }

      results.push({ email, notes: noteResults, success: noteResults.every(r => r.success) });
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? 'Collection sharing revoked for all users' : 'Revocation partially succeeded'
    };

  } catch (err) {
    console.error('Error revoking collection sharing:', err);
    return { success: false, message: 'Server error' };
  }
};
// Revoke all shares for a specific note
exports.revokeAllSharesForNote = async (noteId, ownerId) => {
  try {
    // Check if user owns the note
    const note = await exports.getById(noteId);
    if (!note || note.user_id !== ownerId) {
      return { success: false, message: 'Unauthorized or note not found' };
    }

    // Get all shares for this note
    const shares = await noteQueries.getSharesByNote(noteId);
    if (!shares.length) {
      return { success: false, message: 'No shares found for this note' };
    }

    // Revoke each share
    const results = [];
    for (const share of shares) {
      const updated = await noteQueries.updateShareStatus(share.id, 'revoked');
      if (updated) {
        await exports.logNoteHistory(noteId, ownerId, "revoked_all", { revoked_by: ownerId, shared_with: share.recipient_email }).catch(console.error);
        results.push({ shareId: share.id, success: true });
      } else {
        results.push({ shareId: share.id, success: false });
      }
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? 'All shares for note revoked' : 'Some revocations failed'
    };

  } catch (err) {
    console.error('Error revoking all shares for note:', err);
    return { success: false, message: 'Server error' };
  }
};
// Revoke all shares for all notes in a collection
/*exports.revokeAllSharesForCollection = async (collectionId, ownerId) => {
  try {
    // Get all notes in the collection
    const notes = await noteQueries.getNotesInCollection(collectionId);
    if (!notes.length) {
      return { success: false, message: 'Collection is empty or not found' };
    }

    // Revoke shares for each note
    const results = [];
    for (const note of notes) {
      const noteShares = await noteQueries.getSharesByNote(note.id);
      for (const share of noteShares) {
        const updated = await noteQueries.updateShareStatus(share.id, 'revoked');
        if (updated) {
          await exports.logNoteHistory(note.id, ownerId, "revoked_all", { revoked_by: ownerId, shared_with: share.recipient_email }).catch(console.error);
          results.push({ noteId: note.id, shareId: share.id, success: true });
        } else {
          results.push({ noteId: note.id, shareId: share.id, success: false });
        }
      }
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? 'All shares for collection revoked' : 'Some revocations failed'
    };

  } catch (err) {
    console.error('Error revoking all shares for collection:', err);
    return { success: false, message: 'Server error' };
  }
};*/
//test:
exports.revokeAllSharesForCollection = async (collectionId, ownerId) => {
  try {
    // Get all notes in the collection
    const notes = await noteQueries.getNotesInCollection(collectionId);

    
    await noteQueries.revokeAllCollectionShares(collectionId);

    if (!notes.length) {
      return { success: true, details: [], message: 'All shares for collection revoked' };
    }

    // Revoke shares for each note
    const results = [];
    for (const note of notes) {
      const noteShares = await noteQueries.getSharesByNote(note.id);

      for (const share of noteShares) {
        const updated = await noteQueries.updateShareStatus(share.id, 'revoked');

        if (updated) {
          await exports.logNoteHistory(
            note.id,
            ownerId,
            "revoked_all",
            { revoked_by: ownerId, shared_with: share.recipient_email }
          ).catch(console.error);

          results.push({ noteId: note.id, shareId: share.id, success: true });
        } else {
          results.push({ noteId: note.id, shareId: share.id, success: false });
        }
      }
    }

    const allSuccess = results.every(r => r.success);
    return {
      success: allSuccess,
      details: results,
      message: allSuccess ? 'All shares for collection revoked' : 'Some revocations failed'
    };

  } catch (err) {
    console.error('Error revoking all shares for collection:', err);
    return { success: false, message: 'Server error' };
  }
};
// Get a user's favorite by item
exports.getUserFavorite = async (user_id, item_type, item_id) => {
  try {
    const result = await noteQueries.getUserFavorite(user_id, item_type, item_id);
    return result && result[0] ? result[0] : null;
  } catch (err) {
    console.error('Error getting user favorite:', err);
    return null;
  }
};
// Create a user favorite
exports.createUserFavorite = async (data) => {
  try {
    const result = await noteQueries.createUserFavorite(data);
    return result ? true : false;
  } catch (err) {
    console.error('Error creating user favorite:', err);
    return false;
  }
};
// Update a user favorite (like: soft delete)
exports.updateUserFavorite = async (id, updates) => {
  try {
    const result = await noteQueries.updateUserFavorite(id, updates);
    return result ? true : false;
  } catch (err) {
    console.error('Error updating user favorite:', err);
    return false;
  }
};
// Get all user favorites
exports.getUserFavorites = async (user_id) => {
  try {
    const result = await noteQueries.getUserFavorites(user_id);
    return result || [];
  } catch (err) {
    console.error('Error getting user favorites:', err);
    return [];
  }
};
// Get collection by ID
exports.getCollectionById = async (id) => {
  try {
    const result = await noteQueries.getCollectionById(id);
    return result && result[0] ? result[0] : null;
  } catch (err) {
    console.error('Error getting collection by ID:', err);
    return null;
  }
};
//Get ANY user favorite by item (including soft-deleted)
exports.getUserFavoriteAny = async (user_id, item_type, item_id) => {
  try {
    const result = await noteQueries.getUserFavoriteAny(user_id, item_type, item_id);  // NEW query method
    return result && result[0] ? result[0] : null;
  } catch (err) {
    console.error('Error getting any user favorite:', err);
    return null;
  }
};
// Check if a collection is shared with a specific user
exports.isCollectionSharedWithUser = async (collectionId, userId) => {
  try {
    return await noteQueries.isCollectionSharedWithUser(collectionId, userId);
  } catch (err) {
    console.error('Error checking if collection is shared with user:', err);
    return false;
  }
};
