import { Component, Input, Output, EventEmitter, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 

@Component({
  selector: 'app-collection-card',
  standalone: true,
  imports: [CommonModule,FormsModule],
  templateUrl: './collection-card.html',
  styleUrls: ['./collection-card.scss'],
})
export class CollectionCard {
  @Input() collection!: { 
    id: any; 
    collection_id?: any;
    name: string; 
    notesCount?: number;
    is_favorited?: boolean ;
    is_shared?: boolean;
    owner_name?: string;
    permission?: 'view' | 'edit';

  };

  @Output() open = new EventEmitter<{ id: number; name: string }>();
  @Output() edit = new EventEmitter<number>();
  @Output() delete = new EventEmitter<number>();
  @Output() share = new EventEmitter<void>();
  @Output() toggleFavorite = new EventEmitter<{ id: string }>();
  @Output() rename = new EventEmitter<{ id: string; name: string }>();
  @Output() revokeAllShares = new EventEmitter<any>();
  @Input() showRenameDuplicate = false;
  @Input() duplicateName = '';

  @Output() closeDuplicate = new EventEmitter<void>();
  @Output() renameAnyway = new EventEmitter<{ id: string; name: string }>();

  isRenaming = false;
  renameValue = '';
  isMenuOpen = false;
  showDuplicateModal = false;
  duplicateCollectionId: string | null = null;




constructor(private cdr: ChangeDetectorRef) {}

onCardClick() {
  this.open.emit(this.collection);
}

onDelete() {
  this.delete.emit(this.collection.id);
}

onShare() {
  this.share.emit();
}

get isShared(): boolean {
  return !!this.collection?.is_shared || String(this.collection?.id).startsWith('share-');
}

private lastRename: { id: string; name: string } | null = null;
onFavoriteClick(event?: Event) {
  event?.stopPropagation();
  const realId = String(this.collection.collection_id ?? this.collection.id);

  this.collection.is_favorited = !this.collection.is_favorited;
  this.cdr.detectChanges();

  this.toggleFavorite.emit({ id: realId });
}

onRenameClick(event?: Event) {
  event?.stopPropagation();
  if (this.isShared && this.collection?.permission !== 'edit') return;

  this.isRenaming = true;
  this.renameValue = this.collection.name;
  this.cdr.detectChanges();
}

cancelRename(event?: Event) {
  event?.stopPropagation();
  this.isRenaming = false;
  this.renameValue = this.collection.name;
  this.cdr.detectChanges();
}

clearRename(event?: Event) {
  event?.stopPropagation();
  this.renameValue = '';
  this.cdr.detectChanges();
}


saveRename(event?: Event) {
  event?.stopPropagation();

  const newName = this.renameValue.trim();
  if (!newName || newName === this.collection.name) return;

  const id = String(this.collection.collection_id ?? this.collection.id);

  this.lastRename = { id, name: newName };
  this.isRenaming = false;

  this.isMenuOpen = false;

  this.rename.emit(this.lastRename);
  this.cdr.detectChanges();
}


onCloseDuplicate(e?: Event) {
  e?.stopPropagation();
  this.closeDuplicate.emit();
  this.isRenaming = true;
  if (!this.renameValue) this.renameValue = this.collection.name;
  this.cdr.detectChanges();
}


onRenameAnyway(e?: Event) {
  e?.stopPropagation();

  if (!this.lastRename) return;
  this.isRenaming = false;
  this.closeDuplicate.emit();

  this.cdr.detectChanges();

  this.renameAnyway.emit(this.lastRename);
}




isOwnerCollection(): boolean {
  return !this.collection?.is_shared; 
}

getRealCollectionId(): number {
  return Number(this.collection?.collection_id ?? this.collection?.id);
}

canShowOwnerActions(): boolean {
  return this.isOwnerCollection();
}


onRevokeAllSharesClick(event: Event) {
  event.stopPropagation();
  if (!confirm('Revoke all shares for this collection?')) return;
  this.revokeAllShares.emit({
    collectionId: this.getRealCollectionId(),
    uiId: this.collection?.id
  });
}


toggleMenu(event: MouseEvent) {
  event.stopPropagation();
  this.isMenuOpen = !this.isMenuOpen;
}

@HostListener('document:click')
closeMenu() {
  this.isMenuOpen = false;
}

canShowMenu(): boolean {

  if (!this.collection?.is_shared) {
    return true;
  }

  if (this.collection?.is_shared && this.collection?.permission === 'edit') {
    return true;
  }

  return false;
}


}