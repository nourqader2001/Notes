import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Note } from '../../../../models/note.model';
@Component({
  selector: 'app-pending-shared-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pending-shared-card.html',
  styleUrls: ['./pending-shared-card.scss']
})
export class PendingSharedCard {
  @Input() note!: Note; // The note to show
  @Output() accept = new EventEmitter<string>(); // Emits share_id
  @Output() reject = new EventEmitter<string>(); // Emits share_id

  onAccept() {
    if (this.note.share_id) this.accept.emit(this.note.share_id);
  }

  onReject() {
    if (this.note.share_id) this.reject.emit(this.note.share_id);
  }
}
