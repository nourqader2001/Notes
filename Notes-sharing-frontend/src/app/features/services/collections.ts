import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environments';
import { AuthService } from '../../core/services/auth.service';
import { tap } from 'rxjs/operators';
import { map } from 'rxjs/operators';


@Injectable({
  providedIn: 'root'
})
export class CollectionsService {
  private apiUrl = `${environment.apiUrl}/note`;

  // ✅ merged collections (my + shared accepted)
  private collectionsSubject = new BehaviorSubject<any[]>([]);
  collections$ = this.collectionsSubject.asObservable();

  // ✅ pending collection invites (shared pending)
  private pendingCollectionInvitesSubject = new BehaviorSubject<any[]>([]);
  pendingCollectionInvites$ = this.pendingCollectionInvitesSubject.asObservable();


  getPendingCollectionIds$(): Observable<Set<string>> {
  return this.pendingCollectionInvites$.pipe(
    tap(() => {}), // optional
    map((invites: any[]) => {
      const ids = (invites || []).map(i => String(i.collection_id ?? i.id));
      return new Set(ids);
    })
  );
}


  constructor(private http: HttpClient, private authService: AuthService) {}

  /* ================= Raw APIs ================= */

  getCollections(): Observable<any[]> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<any[]>(`${this.apiUrl}/collections`, { headers });
  }

  getCollectionShares(): Observable<any[]> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<any[]>(`${this.apiUrl}/collections/shares`, { headers });
  }

  /* ================= Merge Loader (LIKE Notes) ================= */

  // ✅ Call this once on init + after accept/reject/share/revoke
  loadCollectionsMerged(): void {
    const headers = this.authService.getAuthHeaders();
    const currentUser = this.authService.getCurrentUser();
    const myEmail = (currentUser?.email || '').trim().toLowerCase();

    const myCollections$ = this.http.get<any[]>(`${this.apiUrl}/collections`, { headers });
    const shares$ = this.http.get<any[]>(`${this.apiUrl}/collections/shares`, { headers });

    forkJoin([myCollections$, shares$]).subscribe({
      next: ([collections, shares]) => {
        const myCollections = (collections || [])
        .filter((c: any) => String(c.user_id) === String(currentUser?.id)) 
        .map((c: any) => ({
          ...c,
          is_shared: false,
          user_can_delete: true,
          permission: 'edit',
          status: 'accepted'
        }));


        const sharedAccepted = (shares || [])
          .filter((s: any) =>
            (s.recipient_email || '').trim().toLowerCase() === myEmail &&
            (s.status || '').toLowerCase() === 'accepted'
          )
          .map((s: any) => ({
            id: `share-${s.share_id}`,              // unique for UI
            share_id: Number(s.share_id),
            collection_id: s.collection_id,         // real collection id
            name: s.collection_name || 'Shared Collection',
            is_shared: true,
            user_can_delete: false,
            permission: s.permission || 'view',
            owner_name: s.owner_name,
            status: 'accepted'
          }));

        const pendingInvites = (shares || [])
          .filter((s: any) =>
            (s.recipient_email || '').trim().toLowerCase() === myEmail &&
            (s.status || '').toLowerCase() === 'pending'
          );

        // ✅ Update subjects
        this.collectionsSubject.next([...myCollections, ...sharedAccepted]);
        
        this.pendingCollectionInvitesSubject.next(pendingInvites);
        this.loadSharedCollectionsNoteIds(sharedAccepted);


        console.log('=== merged collections ===', [...myCollections, ...sharedAccepted]);
        console.log('=== pending collection invites ===', pendingInvites);
        
      },
      error: (err) => console.error('Error loadCollectionsMerged', err)
    });
  }

  /* ================= Collections CRUD ================= */


  createCollection(payload: { name: string; isFavorites?: boolean }): Observable<any> {
  const headers = this.authService.getAuthHeaders();
  return this.http.post(`${this.apiUrl}/collections`, payload, { headers }).pipe(
    tap(() => this.loadCollectionsMerged())
  );
}


  deleteCollection(collectionId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.delete(`${this.apiUrl}/collections/${collectionId}`, { headers }).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }

  getNotesInCollection(collectionId: number): Observable<{ success: boolean; notes: any[] }> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<{ success: boolean; notes: any[] }>(
      `${this.apiUrl}/collections/${collectionId}/notes`,
      { headers }
    );
  }

  addNoteToCollection(noteId: string, collectionId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.post(`${this.apiUrl}/collections/add-note`, { noteId, collectionId }, { headers });
  }

  removeNoteFromCollection(noteId: string, collectionId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.delete(`${this.apiUrl}/collections/remove-note`, {
      headers,
      body: { noteId, collectionId }
    });
  }

  /* ================= Sharing ================= */

  shareCollection(collectionId: number, emails: string[], permission: 'view' | 'edit' = 'view'): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.post(
      `${this.apiUrl}/share/collection`,
      { collection_id: collectionId, emails, permission },
      { headers }
    ).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }

  acceptCollectionShare(shareId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.put(
      `${this.apiUrl}/collections/shares/${shareId}/accept`,
      {},
      { headers }
    ).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }

  rejectCollectionShare(shareId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.put(
      `${this.apiUrl}/collections/shares/${shareId}/reject`,
      {},
      { headers }
    ).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }

  revokeCollectionShareById(shareId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.delete(
      `${this.apiUrl}/collections/shares/${shareId}/revoke`,
      { headers }
    ).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }

  revokeAllShares(collectionId: number): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.post(
      `${this.apiUrl}/revoke/all-shares/collection`,
      { collection_id: collectionId },
      { headers }
    ).pipe(
      tap(() => this.loadCollectionsMerged())
    );
  }
  createNoteInCollection(collectionId: number, payload: { title?: string; content?: string }) {
  const headers = this.authService.getAuthHeaders();
  return this.http.post(
    `${this.apiUrl}/collections/${collectionId}/notes`,
    payload,
    { headers }
  );
}

renameCollection(collectionId: string, name: string, addAnyway = false) {
  const headers = this.authService.getAuthHeaders();
  const url = addAnyway
    ? `${this.apiUrl}/collections/${collectionId}?addAnyway=true`
    : `${this.apiUrl}/collections/${collectionId}`;

  return this.http.put(url, { name }, { headers }).pipe(
    tap(() => this.loadCollectionsMerged())
  );
}



private sharedCollectionNoteIdsSubject = new BehaviorSubject<Set<string>>(new Set());
sharedCollectionNoteIds$ = this.sharedCollectionNoteIdsSubject.asObservable();

private loadSharedCollectionsNoteIds(sharedAccepted: any[]) {
  const ids = (sharedAccepted || [])
    .map(c => Number(c.collection_id))
    .filter(Boolean);

  if (ids.length === 0) {
    this.sharedCollectionNoteIdsSubject.next(new Set());
    return;
  }

  const headers = this.authService.getAuthHeaders();

  forkJoin(
    ids.map(cid =>
      this.http.get<{ success: boolean; notes: any[] }>(
        `${this.apiUrl}/collections/${cid}/notes`,
        { headers }
      )
    )
  ).subscribe({
    next: (responses) => {
      const set = new Set<string>();
      (responses || []).forEach(r => {
        (r?.notes || []).forEach((n:any) => {
          const nid = String(n.id ?? n.note_id);
          if (nid) set.add(nid);
        });
      });
      this.sharedCollectionNoteIdsSubject.next(set);
      console.log('✅ shared collection note ids', Array.from(set));
    },
    error: (err) => {
      console.error('loadSharedCollectionsNoteIds error', err);
      this.sharedCollectionNoteIdsSubject.next(new Set());
    }
  });
}


}

