import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-share-collection-modal',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './share-collection-modal.html',
  styleUrls: ['./share-collection-modal.scss']
})
export class ShareCollectionModal {

  @Input() collection: any;

  @Output() share = new EventEmitter<{
    emails: string[];
    permission: 'view' | 'edit';
  }>();

  @Output() close = new EventEmitter<void>();

  emails: string[] = [];
  emailInput = '';
  permission: 'view' | 'edit' = 'view';
  errorMessage = '';

  /* ================= Emails Chips ================= */

addEmailFromInput(event?: Event) {
  if (event) event.preventDefault();

  const value = this.emailInput.trim().replace(',', '');
  if (!value) return;

  if (!this.isValidEmail(value)) return;

  if (!this.emails.includes(value)) {
    this.emails.push(value);
  }

  this.emailInput = '';
}


  removeEmail(email: string) {
    this.emails = this.emails.filter(e => e !== email);
  }

  isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /* ================= Share ================= */

  onShare() {
    if (!this.emails.length) {
      this.errorMessage = 'Please add at least one email';
      return;
    }

    this.share.emit({
      emails: this.emails,
      permission: this.permission
    });

    // reset
    this.emails = [];
    this.emailInput = '';
    this.permission = 'view';
    this.errorMessage = '';
  }




}
