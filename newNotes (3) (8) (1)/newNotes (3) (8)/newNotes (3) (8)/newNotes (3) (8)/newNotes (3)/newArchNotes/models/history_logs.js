class HistoryLog {
  constructor(note_id, user_id, user_name, user_email, action, changes = null, created_at = new Date()) {
    this.note_id = note_id;
    this.user_id = user_id;
    this.user_name = user_name;
    this.user_email = user_email;
    this.action = action;
    this.changes = changes;
    this.created_at = created_at;
  }
}

module.exports = HistoryLog;