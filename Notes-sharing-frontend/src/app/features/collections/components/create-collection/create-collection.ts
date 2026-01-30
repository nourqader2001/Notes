import { Component, EventEmitter, Output , ChangeDetectorRef ,NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CollectionsService } from '../../../services/collections';

@Component({
  selector: 'app-create-collection',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-collection.html',
  styleUrls: ['./create-collection.scss']
})
export class CreateCollection {

 name = '';
 loading = false;
 error = '';
 showDuplicateModal = false;
 duplicateName = '';
 isSubmitting = false;

@Output() created = new EventEmitter<any>();
@Output() close = new EventEmitter<void>();

constructor(private collectionsService: CollectionsService ,
     private cdr: ChangeDetectorRef,
     private zone: NgZone
  ) {}

create() {
  const trimmed = (this.name || '').trim();
  if (!trimmed || this.isSubmitting) return;

  this.loading = true;
  this.error = '';
  this.isSubmitting = true;

  this.collectionsService
    .createCollection({ name: trimmed, isFavorites: false })
    .subscribe({
      next: (res: any) => {
        this.loading = false;
        this.isSubmitting = false;

        const msg = String(res?.message || '').toLowerCase();
        const isDup =
          res?.status === 409 ||
          msg.includes('duplicate');

        if (isDup) {
          this.zone.run(() => {
          this.duplicateName = trimmed;
          this.showDuplicateModal = true;
          this.error = '';
          this.cdr.detectChanges();
        });
        return;
        }


       
        this.showDuplicateModal = false;
        this.name = '';
        this.cdr.detectChanges();  
        this.created.emit(res);
      },

      error: (err) => {
        this.loading = false;
        this.isSubmitting = false;

        const httpStatus = err?.status;
        const bodyStatus = err?.error?.status;
        const msg = String(err?.error?.message || '').toLowerCase();

        if (httpStatus === 409 || bodyStatus === 409 || msg.includes('duplicate')) {
        this.zone.run(() => {
          this.duplicateName = trimmed;
          this.showDuplicateModal = true;
          this.error = '';
          this.cdr.detectChanges();
        });
          return;
        }


        this.error = err?.error?.message || 'Failed to create collection';
      }
    });
}


closeDuplicate() {
  this.showDuplicateModal = false;
   this.cdr.detectChanges();
}
}
