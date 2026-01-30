import { Component, OnInit , ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotesService } from '../../services/notes.service';
import { AuthService } from '../../../core/services/auth.service';
import { Note, NoteHistory } from '../../../models/note.model';
import { NotesNavbarComponent } from '../components/notes-navbar/notes-navbar';
import { NotesListComponent } from '../components/notes-list/notes-list';
import { NoteFormComponent } from '../components/note-form/note-form';
import { ShareCardComponent } from '../components/share-card/share-card';
import { PendingInvitesComponent } from '../components/pending-invites/pending-invites';
import { HistoryModalComponent } from '../components/history-modal/history-modal';
import { PendingSharedCard } from '../components/pending-shared-card/pending-shared-card';
import { ViewNoteModel } from '../components/view-note-model/view-note-model';
import { filter } from 'rxjs/operators';
import { CollectionsService } from '../../services/collections';
import { Collections } from "../../collections/collections";
import { FavoritesComponent } from '../../favorites/favorites';
import { Favorites } from '../../services/favorites';
import { take } from 'rxjs/operators';
import { combineLatest } from 'rxjs';
import { NgZone } from '@angular/core';
import Swal from 'sweetalert2';
import { PendingCollectionSharedCard } from '../../collections/components/pending-collection-shared-card/pending-collection-shared-card';
@Component({
  selector: 'app-notes-route',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NotesNavbarComponent,
    NotesListComponent,
    NoteFormComponent,
    ShareCardComponent,
    PendingInvitesComponent,
    HistoryModalComponent,
    PendingSharedCard,
    ViewNoteModel,
    Collections,
    FavoritesComponent,
    PendingCollectionSharedCard
  
],
  templateUrl: './notes.html',
  styleUrls: ['./notes.scss']
})
export class NotesRouteComponent implements OnInit {
  notes: Note[] = [];
  newNote: Note = { id: '', title: '', content: '', date: new Date(), history: [] };
  editingNote: Note | null = null;
  showAddForm = false;
  searchTerm = '';
  selectedNoteForShare: Note | null = null;
  showPendingCard = false;
  pendingSharedNotes: Note[] = [];
  pendingInvites: any[] = []; 
  showHistoryModal = false;
  selectedNoteHistory: NoteHistory[] = [];
  currentUser: any = null;
  sharesList: any[] = [];
  filteredNotes: Note[] = [];
  allNotes: Note[] = [];
  collections: any[] = [];
  isHistoryLoading = false;
  currentOpenDropdown: 'shares' | 'invites' | null = null;
  showViewModal = false;
  selectedNoteForView: Note | null = null;
  collectionShares: any[] = [];
  shareFilterType: 'notes' | 'collections' = 'notes';
  pendingCollectionInvites: any[] = [];
  pendingFilterType: 'notes' | 'collections' = 'notes';
  showDuplicateCard = false;
  duplicateMode: 'create' | 'update' = 'create';
  pendingSharedNotesAll: Note[] = [];
  pendingSharedNotesFiltered: Note[] = [];
  sharedColNoteIds: Set<string> = new Set();
  duplicateMessage = '';
  duplicateOptions: any = { edit: true, addAnyway: true };


  
  constructor(
    public notesService: NotesService,
    private authService: AuthService ,
    private collectionsService:CollectionsService,
    private FavoritesService : Favorites,
    private cdr: ChangeDetectorRef,
    private zone: NgZone    
  ) {}

ngOnInit() {
  this.authService.currentUser$
    .pipe(filter(user => !!user), take(1))
    .subscribe(user => {
      this.currentUser = user;
      this.notesService.loadNotes();
      this.collectionsService.loadCollectionsMerged();
      this.loadPendingInvites();
      this.loadShares();
      this.loadCollectionShares();
      this.loadFavoritesFromApi();
       combineLatest([
       this.notesService.notes$,
       this.collectionsService.pendingCollectionInvites$,
       this.collectionsService.collections$,
       this.collectionsService.sharedCollectionNoteIds$
       ]).subscribe(([notes, pendingColInvites, mergedCollections, sharedColNoteIds]) => {
       this.allNotes = notes || [];
       this.pendingCollectionInvites = pendingColInvites || [];
       this.collections = mergedCollections || [];
       this.sharedColNoteIds = sharedColNoteIds || new Set();
      const ownersWithCollectionFlow = new Set(
      ([
        ...(this.pendingCollectionInvites || []),
        ...(this.collections || []).filter((c:any) => c.is_shared)
      ])
      .map((x:any) => String(x.owner_name || x.owner_email || '').trim().toLowerCase())
      .filter(Boolean)
      );

      this.pendingSharedNotes = (this.allNotes || [])
        .filter((n:any) => n.share_id && String(n.status || '').toLowerCase() === 'pending')
        .filter((n:any) => {
          const cid = n.collection_id ?? n.collectionId ?? n.collection_share_id;
          if (cid) return false;

          const noteRealId = String(n.note_id ?? n.id);
          if (this.sharedColNoteIds?.has(noteRealId)) return false;

          const ownerKey = String(n.owner_name || n.owner_email || '').trim().toLowerCase();
          if (ownersWithCollectionFlow.has(ownerKey)) return false;

          return true;
        });

      this.syncFavorites(this.sharedColNoteIds);
      this.attachOwnerNameToFavoriteNotes();
      this.cdr.detectChanges();});
    });
}
apiFavoriteNoteIds: string[] = [];
apiFavoriteCollectionIds: string[] = [];


loadFavoritesFromApi() {
  this.FavoritesService.getFavorites().subscribe(favs => {
    this.apiFavoriteNoteIds = (favs || [])
      .filter(f => f.item_type === 'note')
      .map(f => String(f.item_id));

    this.apiFavoriteCollectionIds = (favs || [])
      .filter(f => f.item_type === 'collection')
      .map(f => String(f.item_id));
    this.favoriteNotes = (favs || [])
      .filter(f => f.item_type === 'note' && f.item)
      .map(f => ({
        ...f.item,
        isFavorite: true,
        status: 'accepted'
      }));
    this.attachOwnerNameToFavoriteNotes();
    this.syncFavorites(this.sharedColNoteIds);         
    this.cdr.detectChanges();
  });
}
syncFavorites(sharedColNoteIds: Set<string> = new Set()) {
  if (!this.allNotes) return;

  this.notes = (this.allNotes || [])
    .map((note: any) => ({
      ...note,
      isFavorite: this.apiFavoriteNoteIds.includes(String(note.note_id || note.id))
    }))
    .filter((n: any) => {
      const nid = String(n.note_id ?? n.id);
      if (sharedColNoteIds?.has(nid)) return false;
      const cid = n.collection_id ?? n.collectionId;
      if (cid) return false;
      if (n.share_id) return String(n.status || '').toLowerCase() === 'accepted';

      return true;
    });

  this.cdr.detectChanges();
}

private attachOwnerNameToFavoriteNotes() {
  const map = new Map<string, string>();

  (this.allNotes || []).forEach((n: any) => {
    const id = String(n.note_id ?? n.id);
    if (id && n.owner_name) map.set(id, String(n.owner_name));
  });

  this.favoriteNotes = (this.favoriteNotes || []).map((n: any) => {
    const id = String(n.note_id ?? n.id);
    return { ...n, owner_name: n.owner_name || map.get(id) || null };
  });
}

onCollectionsChanged(cols: any[]) {
  this.collections = (cols || []).map(col => {
    const colId = String(col.collection_id ?? col.id);
    const isShared = !!col.is_shared || String(col.id).startsWith('share-');

    return {
      ...col,
      is_favorited: !isShared && this.apiFavoriteCollectionIds.includes(colId)
    };
  });

  this.cdr.detectChanges();
}


onSearchNotes(term: string) {
  this.searchTerm = term;
  this.applySearch();
}

applySearch() {
  const value = this.searchTerm.trim().toLowerCase();
  if (!value) {
    this.filteredNotes = [...this.notes]; 
    return;
  }

  this.filteredNotes = this.notes.filter(note =>
    note.title?.toLowerCase().includes(value) ||
    note.content?.toLowerCase().includes(value)
  );
}
  // -----------------------
  // Notes CRUD
  // -----------------------
startEdit(note: Note) {
  this.editingNote = { ...note };
  this.showAddForm = false;
}
  

createNote(addAnyway: boolean = false) {
  if (!this.newNote.title || !this.newNote.content) return;

  this.notesService.createNote(
    { title: this.newNote.title, content: this.newNote.content },
    addAnyway
  ).subscribe({
    next: () => {
      this.newNote = { id: '', title: '', content: '', date: new Date(), history: [] };
      this.showAddForm = false;
      this.showDuplicateCard = false;
    },
    error: (err) => {
  if (err?.status === 409) {
    this.openDuplicateModal('create', err);
    return;
  }
  this.showMessage(err?.error?.message || 'Failed to create note');
}

  });
}

onUpdate(addAnyway: boolean = false) {
  if (!this.editingNote) return;
  if (!this.editingNote.title?.trim()) return this.showMessage('Title cannot be empty');
  if (this.editingNote.share_id) {
    this.notesService.updateSharedNote(this.editingNote).subscribe({
      next: () => {
        this.showMessage('Shared note updated successfully!');
        this.editingNote = null;
        this.showAddForm = false;
      },
     error: (err) => {
  if (err?.status === 409) {
    this.openDuplicateModal('update', err);
    return;
  }
  this.showMessage('Failed to update note.');
}

    });
    return;
  }

  // normal note (supports addAnyway)
  this.notesService.updateNote(this.editingNote, addAnyway).subscribe({
    next: () => {
      this.showMessage('Note updated successfully!');
      this.editingNote = null;
      this.showAddForm = false;
      this.showDuplicateCard = false;
    },
    error: (err) => {
      if (err?.status === 409) {
      this.zone.run(() => {
        this.duplicateMode = 'update';
        this.showDuplicateCard = true;
        this.cdr.detectChanges();
      });
      return;
    }

      this.showMessage('Failed to update note.');
    }
  });
}

onChangeNameClick() {
  this.showDuplicateCard = false;
}

onAddAnywayClick() {
  if (this.duplicateMode === 'create') {
    this.createNote(true);      
  } else {
    this.onUpdate(true);       
  }
}

  cancelEdit() {
    this.editingNote = null;
    this.showAddForm = false;
  }

deleteNote(id: string) {
  this.notesService.deleteNote(id).subscribe({
    next: () => {
      this.notes = (this.notes || []).filter(n => String(n.id) !== String(id));
      this.allNotes = (this.allNotes || []).filter(n => String(n.id) !== String(id));
      this.filteredNotes = (this.filteredNotes || []).filter(n => String(n.id) !== String(id));
      this.favoriteNotes = (this.favoriteNotes || []).filter(n => String(n.id) !== String(id));
      this.sharesList = (this.sharesList || []).filter(s =>
        String(s.note_id ?? s.item_id ?? s.id) !== String(id)
      );
      this.loadShares();

      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error(err);
      alert(err?.error?.message || 'Failed to delete note');
    }
  });
}
  showMessage(message: string) {
  alert(message);
}

shareNote(note: Note, emails: string[], permission: 'view' | 'edit' = 'view') {
  this.notesService.shareNote(note.id, emails, permission)
    .subscribe({
      next: (res) => {
        this.selectedNoteForShare = null;
        this.showPendingCard = false;
        if (res?.results) {
          const failed = res.results.filter((r: any) => !r.success);
          if (failed.length) {
            const details = failed
              .map((f: any) => `${f.email}: ${f.err?.error?.message || f.err?.message || 'Failed'}`)
              .join('\n');
            this.showMessage(`${res.message}\n\n${details}`);
          } else {
            this.showMessage(res.message || 'Note shared successfully!');
          }
        } else {
          this.showMessage(res.message || 'Note shared successfully!');
        }

        this.loadShares();
        this.loadPendingInvites();   
      },
      error: (err) => this.showMessage(err?.message || err?.error?.message || 'Failed to share note.')
    });
}

loadShares() {
  this.notesService.getShares().subscribe({
    next: (res: any[]) => {
      this.sharesList = res.filter(
        s =>
          s.owner_name === this.currentUser?.name &&
          (s.status === 'accepted' || s.status === 'pending') 
      );
      console.log('Accepted & Pending shares:', this.sharesList);
      this.cdr.detectChanges();
    },
    error: err => console.error('Failed to load shares', err)
  });
}

resendInvite(registrationId: string) {
  this.notesService.resendInvite(registrationId).subscribe({
    next: (res: any) => {
      this.showMessage(res.message || 'Invite resent successfully!');
    },
    error: (err: any) => {
      this.showMessage(err.error?.error || 'Failed to resend invite');
    }
  });
}
acceptSharedNote(shareId?: string) {
  if (!shareId) return;

  this.notesService.acceptSharedNote(shareId).subscribe({
    next: () => {
      this.notesService.loadNotes();
    },
    error: err => console.error('Failed to accept note', err)
  });
}

rejectSharedNote(shareId?: string) {
  if (!shareId) return;

  this.notesService.rejectSharedNote(shareId).subscribe({
    next: () => {
      
      this.notesService.loadNotes();
    },
    error: err => console.error('Failed to reject note', err)
  });
}
openPendingInvites() {
  this.notesService.loadPendingInvites().subscribe({
    next: (res: any[]) => {
      this.pendingInvites = [...res]; 
      this.cdr.detectChanges();
      this.showPendingCard = true; 
    },
    error: err => console.error('Failed to load pending invites', err)
  });
}

// -----------------------
// History
// -----------------------
openHistory(note: Note) {
  if (!note.id) return this.showMessage('Invalid note');
  this.isHistoryLoading = true; 
  this.showHistoryModal = true; 

  this.notesService.getNoteHistory(note.id).subscribe({
    next: (res: any) => {
     this.selectedNoteHistory = (res.history || []).map((h: any) => ({
      action: h.action,
      user_name: h.user_name,
      user_email: h.user_email,
      timestamp: new Date(h.created_at),
      changes: h.changes || {}  
    }));

      
      this.isHistoryLoading = false; 
      this.cdr.detectChanges(); 
    },
    error: (err) => {
      this.isHistoryLoading = false;
      this.showHistoryModal = false; 
      this.showMessage(err.message || 'Failed to load note history');
    }
  });
}


closeHistoryModal() {
  this.showHistoryModal = false;
  this.selectedNoteHistory = [];
}


logout() {
  this.authService.logout();
}

onRevokeShare(shareId: string) {
  this.notesService.revokeShare(shareId).subscribe({
    next: () => {
    this.sharesList = this.sharesList?.filter(s => s.share_id !== shareId) || [];
    this.cdr.detectChanges();
    console.log('Share revoked:', shareId);
    },
    error: (err) => {
      console.error('Failed to revoke share', err);
      alert(err.error?.error || 'Failed to revoke share');
    }
  });
}
trackByShareId(index: number, note: any) {
  return note.share_id;
}

loadPendingInvites() {
  this.notesService.loadPendingInvites().subscribe({
    next: (res: any[]) => {
      this.pendingInvites = [...res]; 
      console.log('Pending invites:', this.pendingInvites);
      this.cdr.detectChanges();
    },
    error: (err) => console.error('Failed to load pending invites', err)
  });
}
loadCollectionPendingInvites() {
  this.collectionsService.pendingCollectionInvites$.subscribe({
    next: (res: any[]) => { 
      this.pendingCollectionInvites = res;
      this.cdr.detectChanges();
    },
    error: (err: any) => {
      console.error('Failed to load collection invites', err);
    }
  });
}

handleOpenAddNote() {
  this.editingNote = null;
  this.showAddForm = true;   
  
}
activeSection: 'all' | 'my' | 'shared' | 'pending' | 'favorites' | 'shares' | 'invites' | 'collections' = 'all';


onSectionChange(
  section: 'all' | 'my' | 'shared' | 'pending' | 'favorites' | 'shares' | 'invites' | 'collections'
) {
  this.activeSection = section;
}


onToggleForm() {
  this.showAddForm = !this.showAddForm;
}

  
get displayedNotes(): Note[] {
  let notesToShow: Note[] = [];
  switch (this.activeSection) {
  case 'my':
  notesToShow = this.notes.filter(
    n => n.user_id === this.currentUser?.id && !n.share_id
  );
  break;
    case 'shared':
      // Show only accepted shared notes
      notesToShow = this.notes.filter(n => n.share_id && n.status === 'accepted');
      break;
    case 'pending':
      notesToShow = this.pendingSharedNotes;
      break;
    case 'favorites':
       notesToShow = this.favoriteNotes;
     break;
    case 'collections': 
       notesToShow = [];      
     break;
     case 'all': 
     default:
    notesToShow = this.notes.filter(n =>
    !n.share_id || String(n.status).toLowerCase() === 'accepted'
    );

  }

  const value = this.searchTerm.trim().toLowerCase();
  if (!value) return notesToShow;

  return notesToShow.filter(n =>
    n.title?.toLowerCase().includes(value) ||
    n.content?.toLowerCase().includes(value)
  );
}

get activeSectionTitle(): string {
  switch (this.activeSection) {
    case 'all': return 'All Notes';
    case 'my': return 'My Notes';
    case 'shared': return 'Notes / Shared With Me';
    case 'pending': return 'Pending Shared';
    case 'favorites': return 'Favorites';
    case 'shares': return 'Shares';
    case 'invites': return 'Pending Invites';
    case 'collections': return 'collections';
    default: return 'Notes';
  }
}
toggleDropdown(name: 'shares' | 'invites') {
  this.currentOpenDropdown = this.currentOpenDropdown === name ? null : name;
}
get emptyMessage(): string {
  if (this.searchTerm && this.displayedNotes.length === 0) {
    return 'No notes match your search';
  }

  if (this.activeSection === 'shared') {
    return 'No notes have been shared with you yet';
  }

  return 'Start by creating your first note';
}

createNoteFromChild(note: Note) {
 
  this.newNote = note; 
  this.createNote();    
}
openViewNote(note: Note) {
  this.selectedNoteForView = note;
  this.showViewModal = true;
}
loadCollections() {

  this.collectionsService.getCollections().subscribe({
    next: (res) => {
      this.collections = res;
      this.syncFavorites();
    },
    error: (err) => console.error(err)
  });

}

onCollectionCreated(newCollection: any) {
  this.collections.push(newCollection); 
  this.cdr.detectChanges();           
}
get myCollectionsForModal(): any[] {
  return (this.collections || []).filter(c => !c.is_shared);
}


selectedNoteForCollection: Note | null = null; 
showAddToCollectionModal = false; 

openAddToCollectionModal(note: Note) {
  this.selectedNoteForCollection = note;
  this.showAddToCollectionModal = true;
  this.collectionsService.loadCollectionsMerged();
}

addNoteToCollection(collectionId: number) {
  if (!this.selectedNoteForCollection) return;

  this.collectionsService.addNoteToCollection(this.selectedNoteForCollection.id, collectionId)
    .subscribe({
      next: () => {
        this.showAddToCollectionModal = false; 
        this.selectedNoteForCollection = null;
        this.cdr.detectChanges();
        setTimeout(() => {
        alert('Note added to collection!');
        }, 0);
      },
      error: (err) => alert(err.error?.message || 'Failed to add note to collection')
    });
}
selectedCollection: { id: number; name: string } | null = null;

openCollectionNotes(collection: { id: number; name: string }) {
  console.log('Open collection:', collection); 
  this.selectedCollection = collection;
}
onCollectionNotesChanged(event: { collectionId: number; notesCount: number }) {
  const col = this.collections.find(c => c.id === event.collectionId);
  if (col) {
    col.notesCount = event.notesCount;
  }
}

favoriteNotes: Note[] = [];

handleFavoriteToggle(note: any) {
  if (!note) return;

  const itemId = String(note.note_id ?? note.id);
  if (!itemId || itemId === 'undefined') return;

  const getId = (n: any) => String(n.note_id ?? n.id ?? n.item_id);

  this.FavoritesService.toggleFavorite(itemId).subscribe({
    next: (res) => {
      if (res.favorited) {
        if (!this.apiFavoriteNoteIds.includes(itemId)) this.apiFavoriteNoteIds.push(itemId);
      } else {
        this.apiFavoriteNoteIds = this.apiFavoriteNoteIds.filter(x => x !== itemId);
      }

      this.allNotes = (this.allNotes || []).map(n =>
        getId(n) === itemId ? { ...n, isFavorite: res.favorited } : n
      );

      this.notes = (this.notes || []).map(n =>
        getId(n) === itemId ? { ...n, isFavorite: res.favorited } : n
      );

      this.syncFavorites();
      this.loadFavoritesFromApi();
      this.cdr.detectChanges();
    },
    error: (err) => console.error(err)
  });
}


handleCollectionFavoriteToggle(payload: { id: string }) {
  const rawId = String(payload.id);
  const col = (this.collections || []).find(c => String(c.id) === rawId);

  const realId = col?.collection_id ? String(col.collection_id) : rawId;

  this.FavoritesService.toggleCollectionFavorite(realId).subscribe({
    next: (res) => {
      if (res.favorited) {
        if (!this.apiFavoriteCollectionIds.includes(realId)) this.apiFavoriteCollectionIds.push(realId);
      } else {
        this.apiFavoriteCollectionIds = this.apiFavoriteCollectionIds.filter(x => x !== realId);
      }
      this.collections = (this.collections || []).map(c => {
        const idToCompare = String(c.collection_id ?? c.id);
        if (idToCompare === realId) return { ...c, is_favorited: res.favorited };
        return c;
      });

      this.cdr.detectChanges();
    },
    error: (err) => console.error(err)
  });
}

onCollectionShared() {
  this.loadCollectionShares();  
  this.showMessage('Collection shared successfully!');
}
loadCollectionShares() {
  this.collectionsService.getCollectionShares().subscribe({
    next: (res) => {
      this.collectionShares = (res || []).filter((s: any) =>
        s.owner_name === this.currentUser?.name &&               
        (s.status === 'pending' || s.status === 'accepted')     
      );

    },
    error: (err) => console.error(err)
  });
}


onRevokeCollectionShare(share: any) {
  if (!confirm(`Revoke access for ${share.recipient_email}?`)) return;

  this.collectionsService.revokeCollectionShareById(Number(share.share_id)).subscribe({
    next: (res) => {
      console.log('Revoke response:', res);

      this.collectionShares = this.collectionShares.filter(s => s.share_id !== share.share_id);
      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error(err);
      alert(err?.error?.message || 'Failed to revoke');
    }
  });
}


acceptCollection(event: any) {
  const shareId = event?.share_id || event;

  this.collectionsService.acceptCollectionShare(shareId).subscribe({
    next: () => {
      this.showMessage("Collection accepted!");

      this.collectionsService.loadCollectionsMerged(); 
      this.notesService.loadNotes();                   
    },
    error: (err) => console.error('Accept error:', err)
  });
}


rejectCollection(event: any) {
  const shareId = event?.share_id || event;
  this.collectionsService.rejectCollectionShare(shareId).subscribe({
    next: () => {
      this.showMessage("Collection rejected!");
    },
    error: (err) => console.error('Reject error:', err)
  });
}

onRevokeAllShares(note: any) {
  const noteId = String(note?.id ?? note?.note_id);
  if (!noteId) return;

  this.notesService.revokeAllSharesForNote(noteId).subscribe({
    next: (res) => {
      alert(res?.message || 'All shares revoked');
      this.notesService.loadNotes();   // refresh notes/pending
      this.loadShares();               // refresh shares list UI
      this.cdr.detectChanges();
    },
    error: (err) => {
      console.error(err);
      alert(err?.error?.message || 'Failed to revoke shares');
    }
  });
}

private recomputePendingSharedNotes() {
  const pendingOwners = new Set(
    (this.pendingCollectionInvites || []).map((i: any) =>
      String(i.owner_name || i.owner_email || '').toLowerCase()
    )
  );

  this.pendingSharedNotesFiltered = (this.pendingSharedNotesAll || []).filter((n: any) => {
    const cid = n.collection_id ?? n.collectionId;
    if (cid) return false; 
    const ownerKey = String(n.owner_name || n.owner_email || '').toLowerCase();
    if (pendingOwners.has(ownerKey)) return false;

    return true;
  });

  this.pendingSharedNotes = this.pendingSharedNotesFiltered;
  this.cdr.detectChanges();
}
private openDuplicateModal(mode: 'create' | 'update', err: any) {
  this.zone.run(() => {
    this.duplicateMode = mode;
    this.duplicateMessage = err?.error?.message || 'A note with this title already exists.';
    this.duplicateOptions = err?.error?.options || { edit: true, addAnyway: true };
    this.showDuplicateCard = true;
    this.cdr.detectChanges();
  });
}



}
