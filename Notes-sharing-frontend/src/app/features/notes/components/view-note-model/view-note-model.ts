import { CommonModule } from '@angular/common';
import { Component , Input, Output, EventEmitter } from '@angular/core';
import { Note } from '../../../../models/note.model';
@Component({
  selector: 'app-view-note-model',
  imports: [CommonModule],
  templateUrl: './view-note-model.html',
  styleUrl: './view-note-model.scss',
})
export class ViewNoteModel {
  @Input() note: Note | null = null;
  @Output() close = new EventEmitter<void>();

}
