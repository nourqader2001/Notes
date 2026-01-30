# TODO: Fix Note History Logging

## Completed Tasks
- [x] Fix action to "updated_by_owner" when owner updates their own note
  - Updated `updateSharedNote` function to check if user is owner and set action accordingly
  - Updated `update` function to check if user is owner and set action accordingly
- [x] Fix changes to show actual differences instead of "[object Object]"
  - Modified `logNoteHistory` to use JSON.stringify for complex objects in changes

## Summary
The history logging for note updates has been fixed. When the owner updates their own note, the action will now be logged as "updated_by_owner" instead of "updated_by_admin", and the changes will display the actual old/new values as JSON instead of "[object Object]".

## New Task: Toggle Shared Collections in Favorites
- [x] Add `isCollectionSharedWithUser` function in db/queries/note.js
- [x] Add `isCollectionSharedWithUser` function in services/notes.js
- [x] Update `toggleFavorite` in controllers/notes.js to allow favoriting shared collections

## Completed: Fix Getting Collections to Include Shared Collections
- [x] Add `getSharedCollectionsForUser` function in db/queries/note.js
- [x] Update `getUserCollections` in services/notes.js to include shared collections

## Completed: Fix Collection Sharing Issue - New Notes Not Appearing for Recipients
- [x] Modified `addNoteToCollection` in services/notes.js to automatically share new notes with existing accepted recipients of the collection
- [x] Added logic to get accepted collection shares and create note shares for new notes
- [x] Added logging for the auto-sharing action

## Completed: Add Missing History Logs for Notes
- [x] Added logging for "share_accepted" and "share_rejected" in `updateShareStatus` function in services/notes.js
- [x] Added logging for "added_to_collection" in `addNoteToCollection` function in services/notes.js
- [x] Added logging for "removed_from_collection" in `removeNoteFromCollection` function in services/notes.js (updated function signature to accept userId)
- [x] Updated `removeNoteFromCollection` controller to pass userId
- [x] Updated `formatHistoryMessage` in controllers/notes.js to handle new action types: "share_accepted", "share_rejected", "added_to_collection", "removed_from_collection"

## Completed: Fix Revoke Share History Logging Issue
- [x] Fixed revokeShare function to handle null userId by using note owner as fallback
- [x] Added debug logging to logNoteHistory function to diagnose logging issues
- [x] Updated revokeCollectionShare to log individual note share revocations
- [x] Ensured revoke share actions now appear in history logs

## Completed: Fix Revoke Share History Logging Issue
- [x] Added logging for individual note share revocations in `revokeCollectionShare` function in services/notes.js
- [x] Added error handling with `.catch(console.error)` to `logNoteHistory` calls in `revokeShare` and `revokeCollectionShare` functions
