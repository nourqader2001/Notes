const sqlFun = require("../config/sql-fun");
const { notesTableName, shared_notesTableName, historyLogsTableName } = require("../../util/db-tablesName");
const knex = require("../config/connection"); 

// Insert note
exports.insert = async (note) => {
  let result = false;
  await sqlFun
    .insert(notesTableName, {
      id: note.id,
      title: note.title,
      content: note.content,
      user_id: note.user_id
    })
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Get one note by where clause
exports.selectOne = async (whereClause) => {
  let result = false;
  await sqlFun
    .limitedSelect(notesTableName, ["*"], whereClause, 1)
    .then((data) => (result = data))
    .catch((err) => console.log(err));
  return result;
};
// Get all notes (not deleted, active)
exports.selectNotes = async () => {
  let result = [];
  await sqlFun
    .select(notesTableName, ["id", "title", "content"], {
      is_deleted: "0",
      is_active: "1",
    })
    .then((data) => (result = data))
    .catch((err) => console.log(err));
  return result;
};
// Get notes shared with a specific user
exports.getSharedNotesForUser = async (userId) => {
  console.log('Fetching shared notes for userId:', userId);
  try {
    const notes = await sqlFun.knex
      .select(
        'n.*',
        's.permission',
        'u.id as owner_id',
        'u.name as owner_name',
        'u.email as owner_email'
      )
      .from(`${notesTableName} as n`)
      .join('shared_notes as s', 'n.id', 's.note_id')
      .join('user as u', 'n.user_id', 'u.id')
      .where('s.shared_with_user_id', userId)
      .andWhere('s.status', 'accepted')
      .andWhere('n.is_deleted', '0')
      .andWhere('n.is_active', '1');

    console.log('Shared notes fetched:', notes);
    return notes;
  } catch (err) {
    console.error('Error fetching shared notes:', err);
    return [];
  }
};
// Get notes owned by user
exports.selectNotesByUser = async (userId) => {
  try {
    const notes = await sqlFun.knex(notesTableName)
      .select('id', 'title', 'content', 'user_id', 'is_deleted', 'is_active')
      .where({
        user_id: userId,
        is_deleted: 0,
        is_active: 1
      });

    console.log('Owned notes fetched:', notes);
    return notes;
  } catch (err) {
    console.error('Error fetching owned notes:', err);
    return [];
  }
};
// Update note
exports.update = async (note) => {
  let result = false;
  await sqlFun
    .update(
      notesTableName,
      { 
        title: note.title, 
        content: note.content,
        //user_id: note.user_id  
      },
      { id: note.id }
    )
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Soft delete
exports.delete = async (noteId) => {
  let result = false;
  await sqlFun
    .delete(notesTableName, { id: noteId })
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Restore a soft-deleted note
exports.restore = async (noteId) => {
  let result = false;
  await sqlFun
    .restore(notesTableName, { id: noteId })
    .then(() => (result = true))
    .catch((err) => console.log(err));
  return result;
};
// Get shares by user (for listing)
exports.getSharesByUser = async (userId) => {
  try {
    const shares = await knex('shared_notes as s')
      .join('notes as n', 's.note_id', 'n.id')
      .join('user as u', 's.shared_with_user_id', 'u.id')   // recipient
      .join('user as o', 'n.user_id', 'o.id')               // owner
      .where(function() {
        this.where('n.user_id', userId)
            .orWhere('s.shared_with_user_id', userId);
      })
      .andWhere('n.is_deleted', 0)
      .andWhere('n.is_active', 1)
      .select(
        's.id as share_id',
        'n.id as note_id',
        's.status',
        'n.title',
        'n.content',
        's.permission',
        'u.email as recipient_email',
        'o.name as owner_name'
      );

    return shares;
  } catch (err) {
    console.error('Error fetching shares:', err);
    return [];
  }
};
// Get all shares (for admin access)
exports.getAllShares = async () => {
  try {
    const shares = await knex('shared_notes as s')
      .join('notes as n', 's.note_id', 'n.id')
      .join('user as u', 's.shared_with_user_id', 'u.id')   // recipient
      .join('user as o', 'n.user_id', 'o.id')               // owner
      .select(
        's.id as share_id',
        's.status',
        'n.title',
        'n.content', 
        's.permission',  
        'u.email as recipient_email',
        'o.name as owner_name'
      );

    return shares;
  } catch (err) {
    console.error('Error fetching all shares:', err);
    return [];
  }
};
// Update share status
exports.updateShareStatus = async (shareId, status) => {
  return await knex('shared_notes').where({ id: shareId }).update({ status }) > 0;
};
// Get share by ID
exports.getShareById = async (shareId) => {
  return await knex('shared_notes').where({ id: shareId }).first();
};
// Delete share by ID
exports.deleteShare = async (shareId) => {
  await knex('shared_notes').where({ id: shareId }).del();
};
// Get share by note ID and user ID
exports.getShareByNoteAndUser = async (data) => {
  const noteId = data.note_id;
  const userId = data.shared_with_user_id;

  if (!noteId || !userId) {
    console.error("Invalid noteId or userId:", noteId, userId);
    return null;
  }

  try {
    const share = await knex('shared_notes')
      .where('note_id', noteId)
      .andWhere('shared_with_user_id', userId)
      .first();

    return share || null;
  } catch (err) {
    console.error('Error fetching share:', err);
    return null;
  }
};
// Update shared note content
exports.updateSharedNote = async (noteData) => {
  try {
    const result = await knex('notes')
      .where('id', noteData.id)
      .update({
        title: noteData.title,
        content: noteData.content
      });
    return result;
  } catch (err) {
    console.error('Error updating shared note:', err);
    return null;
  }
};
// Insert shared note record
exports.insertShare = async (share) => {
  try {
    await sqlFun.insert(shared_notesTableName, {
      note_id: String(share.note_id),
      shared_with_user_id: String(share.shared_with_user_id),
      permission: share.permission,
      status: share.status
    });
    return true;
  } catch (err) {
    console.error("Error inserting shared note:", err);
    return false;
  }
};
// Insert note history log
exports.insertNoteHistory = async (historyData) => {
  try {
    await sqlFun.insert(historyLogsTableName, {
      note_id: historyData.note_id,
      user_id: historyData.user_id,
      user_name: historyData.user_name,
      user_email: historyData.user_email,
      action: historyData.action,
      changes: JSON.stringify(historyData.changes),
      created_at: new Date()
    });
    return true;
  } catch (err) {
    console.error("Error inserting history log:", err);
    return false;
  }
};
// Get note history logs
exports.getNoteHistory = async (noteId) => {
  try {
    // Convert noteId to string to avoid binding issues
    const safeNoteId = String(noteId);
    console.log('Fetching note history for noteId:', safeNoteId);

    const data = await sqlFun.knex('history_logs')
      .select('*')
      .where({ note_id: safeNoteId })
      .orderBy('created_at', 'desc');

    console.log('Raw history logs fetched:', data.length);

    data.forEach(log => {
      if (log.changes && typeof log.changes === 'string') {
        try {
          log.changes = JSON.parse(log.changes);
        } catch (parseErr) {
          console.error('Error parsing changes JSON for log ID:', log.id, parseErr);
          log.changes = {};  // Fallback if parsing fails
        }
      } else {
        log.changes = log.changes || {};
      }
    });

    console.log('Parsed history logs:', data);
    return data;
  } catch (error) {
    console.error('Error fetching note history logs:', error);
    return [];
  }
};
// Create a new collection
exports.createCollection = async (userId, name, isFavorites = false) => {
  try {
    const result = await sqlFun.insert('user_collections', {
      user_id: userId,
      name,
      is_favorites: isFavorites
    });
    return result;
  } catch (err) {
    console.error('Error creating collection:', err);
    return false;
  }
};
// Get all collections for a user
exports.getUserCollections = async (userId) => {
  try {
    return await sqlFun.select(
      'user_collections',
      ['*'],
      { 
        user_id: userId,
        is_deleted: 0,
        is_active: 1
      }
    );
  } catch (err) {
    console.error('Error fetching collections:', err);
    return [];
  }
};
// Add note to collection (with duplicate check)
exports.addNoteToCollection = async (noteId, collectionId, createdInCollection = 0) => {
  try {
    // Check if the note is already in the collection (active and not deleted)
    const existing = await knex('note_collections')
      .where({
        note_id: noteId,
        collection_id: collectionId,
        is_deleted: 0,
        is_active: 1
      })
      .first();

    if (existing) {
      return { success: false, reason: 'duplicate' };
    }

    // Insert if not duplicate
    await sqlFun.insert('note_collections', { note_id: noteId, collection_id: collectionId, created_in_collection: createdInCollection });
    return { success: true };
  } catch (err) {
    console.error('Error adding note to collection:', err);
    return { success: false, reason: 'error' };
  }
};
// Remove note from collection
exports.removeNoteFromCollection = async (noteId, collectionId) => {
  try {
    await knex('note_collections')
      .where({ note_id: noteId, collection_id: collectionId })
       .update({ is_deleted: 1, is_active: 0 });
      //.del();  // Hard delete
    return true;
  } catch (err) {
    console.error('Error removing note from collection:', err);
    return false;
  }
};
// Get notes in a specific collection
exports.getNotesInCollection = async (collectionId) => {
  try {
    return await sqlFun.knex('note_collections as nc')
      .join('notes as n', 'nc.note_id', 'n.id')
      .where('nc.collection_id', collectionId)
      .andWhere('nc.is_deleted', 0)
      .andWhere('nc.is_active', 1)
      .select('n.*');
  } catch (err) {
    console.error('Error fetching notes in collection:', err);
    return [];
  }
};
// Update collection details
exports.updateCollection = async (collectionId, userId, newName) => {
  try {
    const result = await knex('user_collections')
      .where({ id: collectionId, user_id: userId })
      .update({ name: newName });
    return result > 0;
  } catch (err) {
    console.error('Error updating collection:', err);
    return false;
  }
};
// Delete collection and associated notes if applicable
exports.deleteCollection = async (collectionId, userId) => {
  try {
    const collection = await sqlFun.select('user_collections', ['*'], { id: collectionId, user_id: userId });
    if (!collection || collection.length === 0) return false;

    console.log('Deleting collection:', collectionId, 'for user:', userId);

    // Get notes created in this collection (created_in_collection = 1)
    const notesCreatedInCollection = await knex('note_collections as nc')
      .join('notes as n', 'nc.note_id', 'n.id')
      .where('nc.collection_id', collectionId)
      .andWhere('nc.created_in_collection', 1)
      .andWhere('nc.is_deleted', 0)
      .andWhere('nc.is_active', 1)
      .select('n.id');

    console.log('Notes created in collection:', notesCreatedInCollection);

    // Soft delete notes that were created in this collection
    for (const note of notesCreatedInCollection) {
      console.log('Deleting note:', note.id);
      await sqlFun.delete('notes', { id: note.id });
    }

    await sqlFun.delete('note_collections', { collection_id: collectionId });
    await sqlFun.delete('user_collections', { id: collectionId });
    return true;
  } catch (err) {
    console.error('Error deleting collection:', err);
    return false;
  }
};
// Get shares by note ID
exports.getSharesByNote = async (noteId) => {
  try {
    const shares = await knex('shared_notes as s')
      .join('user as u', 's.shared_with_user_id', 'u.id')
      .where('s.note_id', noteId)
      .select('s.id', 's.status', 'u.email as recipient_email');
    return shares;
  } catch (err) {
    console.error('Error fetching shares by note:', err);
    return [];
  }
};
// Get a user's favorite by item (for checking existence)
exports.getUserFavorite = async (user_id, item_type, item_id) => {
  try {
    const result = await knex('user_favorites')
      .where({ user_id, item_type, item_id, is_deleted: 0, is_active: 1 })
      .first();
    return result ? [result] : [];  // Match your existing return format (array with one item or empty)
  } catch (err) {
    console.error('Error in getUserFavorite:', err);
    return [];
  }
};
// Create a user favorite
exports.createUserFavorite = async (data) => {
  try {
    const [id] = await knex('user_favorites').insert({
      user_id: data.user_id,
      item_type: data.item_type,
      item_id: data.item_id,
      created_at: knex.fn.now(),
      is_active: 1
    });
    return id ? true : false;  // Return boolean as per your insert methods
  } catch (err) {
    console.error('Error in createUserFavorite:', err);
    return false;
  }
};
// Update a user favorite (e.g., soft delete)
exports.updateUserFavorite = async (id, updates) => {
  try {
    const result = await knex('user_favorites')
      .where({ id })
      .update(updates);
    return result > 0;  // Return boolean (true if rows affected)
  } catch (err) {
    console.error('Error in updateUserFavorite:', err);
    return false;
  }
};
// Get all user favorites
exports.getUserFavorites = async (user_id) => {
  try {
    const result = await knex('user_favorites')
      .where({ user_id, is_deleted: 0, is_active: 1 })
      .orderBy('created_at', 'desc');
    return result || [];  // Return array
  } catch (err) {
    console.error('Error in getUserFavorites:', err);
    return [];
  }
};
// Get collection by ID (if not already present; used in favorites)
exports.getCollectionById = async (id) => {
  try {
    const result = await knex('user_collections')
      .where({ id, is_deleted: 0, is_active: 1 })
      .first();
    return result ? [result] : [];  // Match your selectOne format
  } catch (err) {
    console.error('Error in getCollectionById:', err);
    return [];
  }
};
//Get ANY user favorite by item (including soft-deleted)
exports.getUserFavoriteAny = async (user_id, item_type, item_id) => {
  try {
    const result = await knex('user_favorites')
      .where({ user_id, item_type, item_id })
      .first();  // No filter on is_deleted/is_active
    return result ? [result] : [];
  } catch (err) {
    console.error('Error in getUserFavoriteAny:', err);
    return [];
  }
};
// Insert collection share
exports.insertCollectionShare = async (share) => {
  try {
    await sqlFun.insert('shared_collections', {
      collection_id: share.collection_id,
      shared_with_user_id: share.shared_with_user_id,
      permission: share.permission,
      status: share.status
    });
    return true;
  } catch (err) {
    console.error("Error inserting collection share:", err);
    return false;
  }
};
// Get collection share by ID
exports.getCollectionShareById = async (shareId) => {
  try {
    const result = await knex('shared_collections').where({ id: shareId }).first();
    return result || null;
  } catch (err) {
    console.error('Error fetching collection share:', err);
    return null;
  }
};
// Update collection share status
exports.updateCollectionShareStatus = async (shareId, status) => {
  try {
    const result = await knex('shared_collections').where({ id: shareId }).update({ status });
    return result > 0;
  } catch (err) {
    console.error('Error updating collection share status:', err);
    return false;
  }
};
// Get collection shares by user (for listing)
exports.getCollectionSharesByUser = async (userId) => {
  try {
    const shares = await knex('shared_collections as sc')
      .join('user_collections as uc', 'sc.collection_id', 'uc.id')
      .join('user as u', 'sc.shared_with_user_id', 'u.id')
      .join('user as o', 'uc.user_id', 'o.id')  // Owner
      .where(function() {
        this.where('uc.user_id', userId).orWhere('sc.shared_with_user_id', userId);
      })
      .select(
        'sc.id as share_id',
        'sc.status',
        'uc.name as collection_name',
         'sc.collection_id as collection_id',   // added by nour
        'sc.permission',
        'u.email as recipient_email',
        'o.name as owner_name'
      );
    return shares;
  } catch (err) {
    console.error('Error fetching collection shares:', err);
    return [];
  }
};

// Get accepted collection shares for a specific collection
exports.getAcceptedCollectionSharesForCollection = async (collectionId) => {
  try {
    const shares = await knex('shared_collections as sc')
      .join('user as u', 'sc.shared_with_user_id', 'u.id')
      .where('sc.collection_id', collectionId)
      .andWhere('sc.status', 'accepted')
      .select(
        'sc.shared_with_user_id',
        'sc.permission',
        'u.email'
      );
    return shares;
  } catch (err) {
    console.error('Error fetching accepted collection shares:', err);
    return [];
  }
};

/*exports.getAcceptedCollectionShare = async (collectionId, userId) => {
  try {
    return await knex('shared_collections')
      .where({
        collection_id: collectionId,
        shared_with_user_id: userId,
        status: 'accepted'
      })
      .first();
  } catch (err) {
    console.error('Error fetching accepted collection share:', err);
    return null;
  }
};*/

// test:
exports.revokeAllCollectionShares = async (collectionId) => {
  try {
    const result = await knex('shared_collections')
      .where({ collection_id: collectionId })
      .whereIn('status', ['pending', 'accepted'])
      .update({ status: 'revoked' });

    return result > 0;
  } catch (err) {
    console.error('Error revoking all collection shares:', err);
    return false;
  }
};
// Get shared collections for a user
exports.getSharedCollectionsForUser = async (userId) => {
  try {
    const collections = await knex('shared_collections as sc')
      .join('user_collections as uc', 'sc.collection_id', 'uc.id')
      .where('sc.shared_with_user_id', userId)
      .andWhere('sc.status', 'accepted')
      .andWhere('uc.is_deleted', 0)
      .andWhere('uc.is_active', 1)
      .select('uc.*');
    return collections;
  } catch (err) {
    console.error('Error fetching shared collections:', err);
    return [];
  }
};
// Check if a collection is shared with a specific user
exports.isCollectionSharedWithUser = async (collectionId, userId) => {
  try {
    const share = await knex('shared_collections')
      .where({
        collection_id: collectionId,
        shared_with_user_id: userId,
        status: 'accepted'
      })
      .first();
    return !!share;
  } catch (err) {
    console.error('Error checking if collection is shared with user:', err);
    return false;
  }
};
