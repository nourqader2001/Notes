import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { PendingSharedCard } from '../pending-shared-card/pending-shared-card';
import { Note } from '../../../../models/note.model';

@Component({
  selector: 'app-note-card',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './note-card.html',
  styleUrls: ['./note-card.scss']
})
export class NoteCardComponent {

  @Input() note!: Note;
  @Input() currentUser: any;
  @Output() view = new EventEmitter<Note>();
  @Output() edit = new EventEmitter<Note>();
  @Output() delete = new EventEmitter<string>();
  @Output() share = new EventEmitter<Note>();
  @Output() viewHistory = new EventEmitter<Note>();
  @Output() addToCollection = new EventEmitter<Note>();
  // @Output() toggleFavoriteEvent = new EventEmitter<string>();
  @Output() toggleFavoriteEvent = new EventEmitter<Note>();

  @Output() revokeAllSharesEvent = new EventEmitter<Note>();


  /** ===== Helpers ===== */

isOwner(): boolean {
  if (!this.currentUser) return false;
  if (!this.note) return false;

  return !this.note.share_id &&
         this.note.user_id != null &&
         this.note.user_id === this.currentUser.id;
}


canEdit(): boolean {
  return this.isOwner()
    || (this.note.permission === 'edit' && this.note.status === 'accepted');
}

canDelete(): boolean {
  return this.isOwner();
}

canShare(): boolean {
  return this.isOwner();
}

canSeeHistory(): boolean {
  return this.isOwner();
}

canView(): boolean {
  return this.isOwner()
    || this.note.status === 'accepted'
    || !this.note.share_id; // ✅ normal notes always view
}

showViewButton(): boolean {
  return !!this.note && this.note.content.length > 100;
}
canShowMenu(): boolean {
  return this.showViewButton()
    || this.canEdit()
    || this.canDelete()
    || this.canShare()
    || this.canSeeHistory()
    || this.isOwner(); 
}

toggleFavorite(note: Note) {
  this.toggleFavoriteEvent.emit(note);   
}

openedMenuId: string | null = null;

toggleMenu(id: string) {
  this.openedMenuId = this.openedMenuId === id ? null : id;
}

isOwnerNote(): boolean {
  return this.isOwner();
}

revokeAllShares(note: Note) {
  if (!confirm('Revoke all shares for this note?')) return;
  this.revokeAllSharesEvent.emit(note);
  this.openedMenuId = null; 
}
onAddToCollection(note: Note, event?: Event) {
  event?.stopPropagation();

  this.addToCollection.emit(note);
  this.openedMenuId = null;
}

}
