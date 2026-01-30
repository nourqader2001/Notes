import { Component, OnInit, Input, Output ,EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Favorites } from '../services/favorites';
import { NoteCardComponent } from '../notes/components/note-card/note-card';
import { Note } from '../../models/note.model';
import { ChangeDetectorRef } from '@angular/core';
import { CollectionCard } from '../collections/components/collection-card/collection-card';
import { CollectionsService } from '../services/collections';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-favorites',
  standalone: true,
  imports: [CommonModule, NoteCardComponent,CollectionCard],
  templateUrl: './favorites.html',
  styleUrls: ['./favorites.scss']
})
export class FavoritesComponent implements OnInit {
  @Input() currentUser: any;
  @Input() notes: Note[] = [];
  @Output() toggleFavoriteEvent = new EventEmitter<Note>();
  @Output() toggleCollectionFavoriteEvent = new EventEmitter<any>();


  favoriteCollections: any[] = [];
  favoriteNotes: Note[] = [];
  isLoading = false;
  favFilterType: 'notes' | 'collections' = 'notes';
  error = '';

  constructor(private favoritesService: Favorites, 
    private cdr: ChangeDetectorRef,
    private collectionsService: CollectionsService,
  ) {}

  ngOnInit(): void {
    this.loadFavorites();
  }

  loadFavorites() {
  this.isLoading = true;

  this.favoritesService.getFavorites().subscribe({
    next: (res: any[]) => {
      console.log('FAV RAW RES =>', res);

      const collectionFavs = (res || []).filter(f => f.item_type === 'collection');
      console.log('COLLECTION FAVS ONLY =>', collectionFavs);

      // Notes
      this.favoriteNotes = (res || [])
        .filter(f => f.item_type === 'note')
        .map(f => ({ ...(f.item ?? f.note ?? f), isFavorite: true }));

      // Collections (supports multiple shapes)
      this.favoriteCollections = (collectionFavs || [])
        .map(f => {
          const item = f.item ?? f.collection ?? f;   // ✅ fallback
          const id = String(item.id ?? item.collection_id ?? f.item_id ?? f.collection_id ?? f.id);

          return {
            ...item,
            id: item.id ?? id,
            collection_id: item.collection_id ?? item.id ?? id,
            name: item.name ?? item.collection_name ?? f.collection_name ?? 'Collection',
            notesCount: item.notesCount ?? item.notes_count ?? 0,
            is_favorited: true,
            is_shared: item.is_shared ?? false,
          };
        })
        .filter(c => !!(c.collection_id ?? c.id)); 

      console.log('favoriteCollections MAPPED =>', this.favoriteCollections);
      // ✅ load notesCount for each favorite collection
   const reqs = (this.favoriteCollections || []).map(col => {
   const id = Number(col.collection_id ?? col.id);
   if (!id) return of({ id: String(col.collection_id ?? col.id), count: 0 });

   return this.collectionsService.getNotesInCollection(id).pipe(
    map(res => ({ id: String(id), count: (res?.notes || []).length })),
    catchError(() => of({ id: String(id), count: 0 }))
    );
   });

  if (reqs.length) {
  forkJoin(reqs).subscribe(list => {
    const counts = new Map(list.map(x => [String(x.id), x.count]));

    this.favoriteCollections = (this.favoriteCollections || []).map(col => {
      const key = String(col.collection_id ?? col.id);
      return { ...col, notesCount: counts.get(key) ?? 0 };
    });

    this.cdr.detectChanges();
  });
  }


  this.isLoading = false;
  this.cdr.detectChanges();
  },
    error: (err) => {
      console.error(err);
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  });
}

toggleFavorite(note: Note) {
  const itemId = String((note as any).note_id ?? note.id);
  this.favoriteNotes = (this.favoriteNotes || []).filter(n => {
    const nId = String((n as any).note_id ?? n.id);
    return nId !== itemId;
  });

  this.cdr.detectChanges();
  this.toggleFavoriteEvent.emit(note);
  }

 private attachOwnerFromInputNotes() {
  const m = new Map<string, string>();

  (this.notes || []).forEach((n: any) => {
    const key = String(n.note_id ?? n.id);
    if (key && n.owner_name) m.set(key, String(n.owner_name));
  });

  this.favoriteNotes = (this.favoriteNotes || []).map((n: any) => {
    const key = String(n.note_id ?? n.id);
    return { ...n, owner_name: n.owner_name || m.get(key) || null };
  });
  }



 toggleCollectionFavorite(payload: { id: string }) {
  const id = String(payload.id);

  // remove instantly
  this.favoriteCollections = this.favoriteCollections.filter(c =>
    String(c.collection_id ?? c.id) !== id
  );
  this.cdr.detectChanges();

  // notify parent
  this.toggleCollectionFavoriteEvent.emit({ id });
}
}
