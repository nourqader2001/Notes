import { Component, Input, Output, EventEmitter } from '@angular/core';
import { NoteHistory } from '../../../../models/note.model';
import { CommonModule, DatePipe } from '@angular/common';

@Component({
  selector: 'app-history-modal',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './history-modal.html',
  styleUrls: ['./history-modal.scss'],
})
export class HistoryModalComponent {
  @Input() history: NoteHistory[] = [];
  @Input() show: boolean = false;
  @Input() isHistoryLoading = false;
  @Output() close = new EventEmitter<void>();

  getHistoryTitle(h: any): string {
    const name = h?.user_name || 'Unknown';
    const action = (h?.action || '').toLowerCase();

    switch (action) {
      case 'created': return `Note Created`;
      case 'updated': case 'updated_by_owner': return `Note Updated`;
      case 'shared': return `Note Shared`;
      case 'accepted': return `Share Accepted`;
      case 'added_to_collection': return `Added to Collection`;
      case 'removed_from_collection': return `Removed from Collection`;
      default: return action.replace(/_/g, ' ');
    }
  }

  getHistoryChanges(h: any): string[] {
    const ch = h?.changes || {};
    const out: string[] = [];
    const action = (h?.action || '').toLowerCase();

    ['title', 'content'].forEach(key => {
      if (ch[key]) {
        try {
          const data = typeof ch[key] === 'string' ? JSON.parse(ch[key]) : ch[key];
          out.push(`${key.charAt(0).toUpperCase() + key.slice(1)}: "${data.old || '—'}" → "${data.new}"`);
        } catch {
          out.push(`${key}: ${ch[key]}`);
        }
      }
    });

    if (action === 'shared') {
      if (ch.shared_with) out.push(`With: ${ch.shared_with}`);
      if (ch.permission) out.push(`Permission: ${ch.permission}`);
    }

    if (ch.collection_name) out.push(`Collection: ${ch.collection_name}`);

    if (out.length === 0) {
      Object.keys(ch).forEach(k => {
        if (k !== 'reason' && k !== 'accepted_by') out.push(`${k}: ${ch[k]}`);
      });
    }
    return out;
  }
}
