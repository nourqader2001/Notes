import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-pending-collection-shared-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pending-collection-shared-card.html',
  styleUrls: ['./pending-collection-shared-card.scss']
})
export class PendingCollectionSharedCard {
  @Input() invite!: any; // share object from /collections/shares

  @Output() accept = new EventEmitter<number>();
  @Output() reject = new EventEmitter<number>();

  onAccept() {
    if (this.invite?.share_id) this.accept.emit(Number(this.invite.share_id));
  }

  onReject() {
    if (this.invite?.share_id) this.reject.emit(Number(this.invite.share_id));
  }
}
