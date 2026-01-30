class Note {
  constructor(title, content, user_id, is_deleted = 0, is_active = 1) {
    this.title = title;
    this.content = content;
    this.user_id = user_id;
    this.is_deleted = is_deleted;
    this.is_active = is_active;
  }
}

module.exports = Note;
