import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; 
import { Note } from '../../../../models/note.model';

@Component({
  selector: 'app-share-card',
  standalone: true,
  templateUrl: './share-card.html',
   imports: [FormsModule , CommonModule], 
   styleUrls: ['./share-card.scss']
})
export class ShareCardComponent {
  @Input() note!: Note;
  @Output() share = new EventEmitter<{ note: Note; emails: string[]; permission: 'view' | 'edit' }>();
  @Output() close = new EventEmitter<void>();
  email: string = '';
  permission: 'view' | 'edit' = 'view';

 onShare() {
    if (!this.emailsList.length) return;

    this.share.emit({
      note: this.note,
      emails: this.emailsList,
      permission: this.permission
    });

    // reset
    this.emailsList = [];
    this.currentEmail = '';
    this.permission = 'view';
  }

  emailsList: string[] = [];
  currentEmail: string = '';

  addEmail() {
    const email = this.currentEmail.trim();
    if (email && email.includes('@') && !this.emailsList.includes(email)) {
      this.emailsList.push(email);
      this.currentEmail = ''; 
    }
  }

  removeEmail(index: number) {
    this.emailsList.splice(index, 1);
  }



addEmailFromInput(event: Event) {
  event.preventDefault();

  const keyboardEvent = event as KeyboardEvent;

  const value = (this.currentEmail || '').trim().toLowerCase();
  if (!value) return;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) return;

  if (!this.emailsList.includes(value)) {
    this.emailsList.push(value);
  }

  this.currentEmail = '';
}


  removeEmailByValue(email: string, event?: MouseEvent) {
    event?.stopPropagation();
    this.emailsList = this.emailsList.filter(e => e !== email);
  }
}




