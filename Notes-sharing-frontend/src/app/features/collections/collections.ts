import { ChangeDetectorRef, Component, OnInit, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CollectionsService } from '../services/collections';
import { CreateCollection } from './components/create-collection/create-collection';
import { CollectionCard } from './components/collection-card/collection-card';
import { CollectionNotes } from './components/collection-notes/collection-notes';
import { ShareCollectionModal } from './components/share-collection-modal/share-collection-modal';

@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [
    CommonModule,
    CreateCollection,
    CollectionCard,
    CollectionNotes,
    ShareCollectionModal,

  ],
  templateUrl: './collections.html',
  styleUrls: ['./collections.scss']
})
export class Collections implements OnInit {

  @Output() collectionsChanged = new EventEmitter<any[]>();
  @Output() openCollection = new EventEmitter<{ id: number; name: string }>();
  @Output() toggleFavorite = new EventEmitter<{ id: string }>();
  @Input() favoriteIds: string[] = [];
  @Output() shared = new EventEmitter<void>();
  @Output() refreshAllNotes = new EventEmitter<void>();
  @Output() sharesChanged = new EventEmitter<void>();


  collections: any[] = [];
  pendingCollectionInvites: any[] = [];
  showCollectionDuplicate = false;
  duplicateCollectionName = '';
  isCreatingCollection = false;
  duplicateRenameForId: string | null = null;
  duplicateRenameName = '';



  showCreate = false;
  isInsideCollection = false;

  // Share modal
  showShareModal = false;
  collectionToShare: any = null;

  // Selected collection to view notes
  selectedCollection: {
  id: number;
  name: string;
  is_shared?: boolean;
  permission?: 'view' | 'edit';
  collection_id?: number;
} | null = null;


  constructor(
    private collectionsService: CollectionsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // ✅ Load merged (my + shared accepted) + pending
  this.collectionsService.loadCollectionsMerged();

    // ✅ Subscribe to merged collections list
  this.collectionsService.collections$.subscribe(cols => {
  const prevMap = new Map((this.collections || []).map(x => [String(x.id), x]));


  this.collections = (cols || []).map(c => {
  const key = String(c.id);          
  const prev = prevMap.get(key);

  return {
    ...c,
    notesCount: c.notesCount ?? prev?.notesCount ?? null,
    is_favorited: prev?.is_favorited ?? this.favoriteIds.includes(String(c.collection_id ?? c.id))
  };
  });

  this.loadNotesCountsForCollections();

  this.collectionsChanged.emit(this.collections);
  this.cdr.detectChanges();
  });
    // ✅ Subscribe to pending invites
    this.collectionsService.pendingCollectionInvites$.subscribe(invites => {
      this.pendingCollectionInvites = invites || [];
      this.cdr.detectChanges();
    });
  }

  private getRealCollectionId(col: any): number | null {
  const id = col.is_shared ? (col.collection_id ?? col.collectionId) : col.id;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? n : null;
  }

  private isAcceptedShared(col: any): boolean {
  if (!col.is_shared) return true;
  return String(col.status || '').toLowerCase() === 'accepted';
  }

  private loadNotesCountsForCollections() {
  this.collections.forEach(col => {
    if (!this.isAcceptedShared(col)) {
      col.notesCount = 0;
      return;
    }

    const realId = this.getRealCollectionId(col);
    if (!realId) {
      col.notesCount = 0;
      return;
    }

    if (col.notesCount != null) return;

    this.collectionsService.getNotesInCollection(realId).subscribe({
      next: (res) => {
        col.notesCount = res?.notes?.length ?? 0;
        this.cdr.detectChanges();
      },
      error: () => {
        col.notesCount = 0;
        this.cdr.detectChanges();
      }
    });
  });
}
  /* ================= UI Controls ================= */

  openCreate() {
    this.showCreate = true;
  }

  onCreated(newCollection: any) {
    this.showCreate = false;
    // ✅ refresh merged list
    this.collectionsService.loadCollectionsMerged();
  }

  /* ================= Collection Actions ================= */

  editCollection(collectionId: number) {
    console.log('Edit collection', collectionId);
  }

  deleteCollection(collectionId: any) {
    // Prevent deleting shared collections
    const col = this.collections.find(c => c.id === collectionId || c.collection_id === collectionId);
    if (col?.is_shared) {
      alert('You cannot delete a shared collection.');
      return;
    }

    this.collectionsService.deleteCollection(Number(collectionId)).subscribe({
      next: () => {
        this.collectionsService.loadCollectionsMerged();
      },
      error: (err) => console.error(err)
    });
  }

  /* ================= Open Collection Notes ================= */

openCollectionNotes(payload: any) {
  const col = (payload && typeof payload === 'object')
    ? payload
    : this.collections.find(c => String(c.collection_id ?? c.id) === String(payload));

  if (!col) return;
  const isShared =
    !!col.is_shared ||
    String(col.id || '').startsWith('share-') ||
    !!col.share_id ||
    col.user_can_delete === false;

  if (isShared && String(col.status || '').toLowerCase() !== 'accepted') {
    alert('Invite still pending.');
    return;
  }

  const realId = this.getRealCollectionId(col);
  if (!realId) return;

  this.selectedCollection = {
    ...col,
    id: realId,
    collection_id: col.collection_id ?? realId,
    is_shared: isShared,
    permission: col.permission ?? 'view'
  };

  this.isInsideCollection = true;
}


  closeCollectionNotes() {
    this.selectedCollection = null;
    this.isInsideCollection = false;
  }

  onCollectionNotesChanged(event: { collectionId: number; notesCount: number }) {
    // update notesCount locally
    this.collections = this.collections.map(c => {
      const realId = c.collection_id ?? c.id;
      if (Number(realId) === Number(event.collectionId)) {
        return { ...c, notesCount: event.notesCount };
      }
      return c;
    });

    this.collectionsChanged.emit(this.collections);
    this.cdr.detectChanges();
  }

  /* ================= Share Modal ================= */

  openShareModal(collection: any) {
    this.collectionToShare = collection;
    this.showShareModal = true;
  }

  cancelShare() {
    this.collectionToShare = null;
    this.showShareModal = false;
  }

  shareCollectionHandler(event: { emails: string[]; permission: 'view' | 'edit' }) {
    if (!this.collectionToShare) return;

    // ✅ Share should use real collection id
    const realId = this.collectionToShare.collection_id ?? this.collectionToShare.id;

    this.collectionsService.shareCollection(Number(realId), event.emails, event.permission).subscribe({
      next: () => {
        this.cancelShare();
        
        // ✅ refresh merged list + pending
        this.collectionsService.loadCollectionsMerged();
         this.shared.emit();  
      },
      error: (err) => {
        console.error('Error sharing collection', err);
        alert('Failed to share collection');
      }
    });
  }

  /* ================= Pending Invites Actions ================= */

  acceptCollectionInvite(shareId: number) {
    this.collectionsService.acceptCollectionShare(shareId).subscribe({
      next: () => {
        this.collectionsService.loadCollectionsMerged();
      },
      error: (err) => console.error(err)
    });
  }

  rejectCollectionInvite(shareId: number) {
    this.collectionsService.rejectCollectionShare(shareId).subscribe({
      next: () => {
        this.collectionsService.loadCollectionsMerged();
      },
      error: (err) => console.error(err)
    });
  }

onToggleFavorite(payload: { id: string }) {
  this.toggleFavorite.emit(payload);
}
trackByCollection(index: number, c: any) {
  return String(c.collection_id ?? c.id);
}
onRenameCollection(e: { id: string; name: string }) {
  this.collectionsService.renameCollection(e.id, e.name).subscribe({
    next: () => {
      this.duplicateRenameForId = null;
      this.duplicateRenameName = '';

      this.collections = this.collections.map(c =>
        String(c.collection_id ?? c.id) === e.id ? { ...c, name: e.name } : c
      );
      this.cdr.detectChanges();
    },
    error: (err) => {
      if (err?.status === 409) {
        this.duplicateRenameForId = e.id;
        this.duplicateRenameName = e.name;
        this.cdr.detectChanges();
        return;
      }

      console.error(err);
      alert(err?.error?.message || 'Rename failed');
    }
  });
}
confirmRenameAnyway() {
  if (!this.duplicateRenameForId) return;

  this.collectionsService
    .renameCollection(this.duplicateRenameForId, this.duplicateRenameName, true)
    .subscribe({
      next: () => {
        this.duplicateRenameForId = null;
        this.duplicateRenameName = '';
        this.collectionsService.loadCollectionsMerged();
        this.cdr.detectChanges();
      },
      error: (err) => {
        alert(err?.error?.message || 'Failed to update anyway');
      }
    });
}



onRevokeAllCollectionShares(e: { collectionId: number }) {
  this.collectionsService.revokeAllShares(e.collectionId).subscribe({
    next: (res) => {
      alert(res?.message || 'All shares revoked');

      this.collectionsService.loadCollectionsMerged();

      // ✅ notify parent to refresh shares list
      this.sharesChanged.emit();
    },
    error: (err) => {
      console.error(err);
      alert(err?.error?.message || 'Failed to revoke');
    }
  });
  }


}
