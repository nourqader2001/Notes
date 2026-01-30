import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NoteCardComponent } from '../note-card/note-card';
import { Note } from '../../../../models/note.model';
import { NoteFormComponent } from '../note-form/note-form';

@Component({
  selector: 'app-notes-list',
  standalone: true, // important
  imports: [CommonModule , NoteCardComponent ,NoteFormComponent], // ✅ allows use of date pipe, ngIf, ngFor
  templateUrl: './notes-list.html',
  styleUrls: ['./notes-list.scss']
})
export class NotesListComponent {
  @Input() notes: Note[] = [];
  @Output() edit = new EventEmitter<Note>();
  @Output() delete = new EventEmitter<string>();
  @Output() viewHistory = new EventEmitter<Note>();
  @Output() share = new EventEmitter<Note>();
  @Input() currentUser: any; 
  @Input() activeSection!: string;
  @Input() emptyMessage: string = 'Start by creating your first note';
  @Input() searchTerm: string = '';
  @Output() create = new EventEmitter<Note>();
  @Output() view = new EventEmitter<Note>();
  @Output() addToCollection = new EventEmitter<Note>();
  @Output() toggleFavoriteEvent = new EventEmitter<Note>();
  @Output() revokeAllSharesEvent = new EventEmitter<Note>();




  showAddForm = false; 
  notesList = true;  
    

  onEdit(note: Note) {
    this.edit.emit(note);
  }

  onDelete(id: string) {
    this.delete.emit(id);
  }
  onShare(note: Note) {
  this.share.emit(note);
  }

  onViewHistory(note: Note) {
    this.viewHistory.emit(note);
  }

newNote: Note = { id: '', title: '', content: '', createdAt: new Date(), updatedAt: new Date() };

onAddNote() {
  if (!this.newNote.title || !this.newNote.content) return;
  this.create.emit(this.newNote);
  this.newNote = { id: '', title: '', content: '', createdAt: new Date(), updatedAt: new Date() };
  this.showAddForm = false;
}
 onView(note: Note) {
    this.view.emit(note); 
  }
  onAddToCollection(note: Note) {
    this.addToCollection.emit(note);
  }


toggleFavorite(note: Note) {
  this.toggleFavoriteEvent.emit(note);
}


onRevokeAllShares(note: Note) {
  this.revokeAllSharesEvent.emit(note);
}


}
