class User {
  constructor(name, phone, email, role, password, id = null, registration_id = null, profile_image = null, expires_at = null, invited_by = null, notifications = null, updated_at = new Date(), failed_attempts = 0, lockout_until = null, invite_send_count = 0, last_invite_sent_at = null) {
    this.id = id;
    this.name = name;
    this.phone = phone;
    this.email = email;
    this.password = password;
   
    this.registration_id = registration_id;
    this.role = role;
    this.profile_image = profile_image;
    this.expires_at = expires_at;
    this.invited_by = invited_by;
    this.notifications = notifications;
    this.updated_at = updated_at;
    this.failed_attempts = failed_attempts;
    this.lockout_until = lockout_until;
  }
}

module.exports = User;