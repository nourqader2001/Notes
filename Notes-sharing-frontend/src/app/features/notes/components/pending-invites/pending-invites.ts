import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PendingUser {
  registration_id: string;
  name: string;
  email: string;
  invite_send_count: number;
}

@Component({
  selector: 'app-pending-invites',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pending-invites.html',
  styleUrls: ['./pending-invites.scss']
})
export class PendingInvitesComponent {
  @Input() pendingInvites: PendingUser[] = [];
  @Output() resend = new EventEmitter<string>();
  @Output() close = new EventEmitter<void>();

  selectedUser: PendingUser | null = null;

  selectUser(user: PendingUser) {
    this.selectedUser = this.selectedUser === user ? null : user;
  }

  resendInvite() {
    if (this.selectedUser) {
      this.resend.emit(this.selectedUser.registration_id);
      this.selectedUser = null; 
    }
  }

  closeModal() {
    this.close.emit();
  }
}
