  class SharedNote {
  constructor(note_id, shared_with_user_id, permission, status = 'pending', is_deleted = 0, is_active = 1, created_at = new Date()) {
    this.note_id = note_id;
    this.shared_with_user_id = shared_with_user_id;
    this.permission = permission;
    this.status = status;
    this.is_deleted = is_deleted;
    this.is_active = is_active;
    this.created_at = created_at;
  }
}

module.exports = SharedNote;