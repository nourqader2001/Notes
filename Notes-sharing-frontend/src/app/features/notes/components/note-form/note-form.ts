import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Note } from '../../../../models/note.model';

type DuplicateMode = 'create' | 'update';

@Component({
  selector: 'app-note-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './note-form.html',
  styleUrl: './note-form.scss'
})
export class NoteFormComponent {

  @Input() newNote!: Note;
  @Input() editingNote: Note | null = null;
  @Input() showAddForm = false;
  @Input() showDuplicateCard = false;
  @Input() duplicateMode: DuplicateMode = 'create';
  @Output() create = new EventEmitter<boolean>(); 
  @Output() update = new EventEmitter<boolean>(); 
  @Output() cancel = new EventEmitter<void>();
  @Output() toggleForm = new EventEmitter<void>();

  @Output() closeDuplicate = new EventEmitter<void>();  // Change name
  @Output() addAnyway = new EventEmitter<void>();       // Add anyway

  isFormLocked = true;

  onUnlock() {
    this.isFormLocked = false;
  }

  onCreate() {
    this.create.emit(false);        
    this.isFormLocked = true;
  }

  onUpdate() {
    this.update.emit(false);       
    this.isFormLocked = true;
  }

  onAddAnywayClick() {
  if (this.duplicateMode === 'create') this.create.emit(true);
  else this.update.emit(true);
  }

  onChangeNameClick() {
    this.closeDuplicate.emit();
  }

  onCancel() {
    this.cancel.emit();
    this.isFormLocked = true;
  }

  onToggleForm() {
    this.toggleForm.emit();
    this.isFormLocked = true;
  }
}
