import { Component, Input, OnInit, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CollectionsService } from '../../../services/collections';
import { Note } from '../../../../models/note.model';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-collection-notes',
  standalone: true,
  imports: [CommonModule , FormsModule],
  templateUrl: './collection-notes.html',
  styleUrls: ['./collection-notes.scss'],
})
export class CollectionNotes implements OnInit {
  
 @Input() collection!: {
  id: any;               
  name: string;
  is_shared?: boolean;
  collection_id?: number;  
  permission?: 'view' | 'edit';
  };

 @Output() close = new EventEmitter<void>();
 @Output() collectionsChanged = new EventEmitter<{ collectionId: number; notesCount: number }>();
 @Output() refreshAllNotes = new EventEmitter<void>();
  notes: Note[] = [];
  isLoading = false;
  error = '';
  newTitle = '';
  newContent = '';
  isCreating = false;
  isPopupOpen: boolean = false;
  

 constructor(private collectionsService: CollectionsService , private cdr:ChangeDetectorRef) {}

ngOnInit(): void {
  const realId = this.getRealCollectionId();
  if (!realId) return;
  this.loadNotes();
  console.log('Collection received:', this.collection);
  console.log('is_shared:', this.collection?.is_shared);

}


loadNotes() {
  this.isLoading = true;
  this.error = '';
  const collectionId = this.getRealCollectionId();
  this.collectionsService.getNotesInCollection(collectionId).subscribe({
    next: (res) => {
      this.notes = res.notes || [];
      this.isLoading = false;

      this.collectionsChanged.emit({
        collectionId,
        notesCount: this.notes.length
      });
      console.log(res)
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.error = err.error?.message || 'Failed to load notes';
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  });
}



private getRealCollectionId(): number {
  return this.collection?.is_shared ? Number(this.collection.collection_id) : Number(this.collection.id);
}

goBack() {
  const collectionId = this.getRealCollectionId();

  this.collectionsChanged.emit({
    collectionId,
    notesCount: this.notes?.length ?? 0
  });

  this.close.emit();
}



removeNote(noteId: string) {
  if (!this.collection?.id) return;
  if (!confirm('Are you sure you want to remove this note from the collection?')) return;

  const collectionId = this.getRealCollectionId();

  this.collectionsService.removeNoteFromCollection(noteId, collectionId).subscribe({
    next: () => {
      this.notes = this.notes.filter(n => n.id !== noteId);

      this.collectionsChanged.emit({
        collectionId,
        notesCount: this.notes.length
      });
      this.refreshAllNotes.emit();
      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error('Failed to remove note:', err);
    }
  });
}

get canCreateNote(): boolean {
  return !this.collection?.is_shared; 
}


createNoteInCollection() {
  if (!this.canCreateNote) return;

  const collectionId = this.getRealCollectionId();

  const title = (this.newTitle || '').trim();
  const content = (this.newContent || '').trim();

  if (!title && !content) {
    alert('Write a title or content first');
    return;
  }

  this.isCreating = true;

  this.collectionsService.createNoteInCollection(collectionId, { title, content }).subscribe({
    next: () => {
      this.newTitle = '';
      this.newContent = '';
      this.isCreating = false;
      this.loadNotes(); 
      this.refreshAllNotes.emit(); 
    },
    error: (err) => {
      this.isCreating = false;
      alert(err?.error?.message || 'Failed to create note');
    }
  });
}



togglePopup() {
  this.isPopupOpen = !this.isPopupOpen;
  if(!this.isPopupOpen) {
    this.newTitle = '';
    this.newContent = '';
  }
}

}
