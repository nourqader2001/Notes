import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, forkJoin, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { Note } from '../../models/note.model';
import { environment } from '../../../environments/environments';
import { map, tap, catchError } from 'rxjs/operators';


@Injectable({ providedIn: 'root' })
export class NotesService {
  private apiUrl = `${environment.apiUrl}/note`;
  private notesSubject = new BehaviorSubject<Note[]>([]);
  notes$ = this.notesSubject.asObservable();
  

  private pendingInvitesSubject = new BehaviorSubject<any[]>([]);
  pendingInvites$ = this.pendingInvitesSubject.asObservable();

  private sharesListSubject = new BehaviorSubject<any[]>([]);
  sharesList$ = this.sharesListSubject.asObservable();


  constructor(private http: HttpClient, private authService: AuthService) {}

  // Load notes + shared

loadNotes(): void {
  const currentUser = this.authService.getCurrentUser();
  const headers = this.authService.getAuthHeaders();

  const userNotes$ = this.http.get<any>(this.apiUrl, { headers });
  const sharedNotes$ = this.http.get<any>(`${this.apiUrl}/shares`, { headers });

  forkJoin([userNotes$, sharedNotes$]).subscribe({
    next: ([userNotesData, sharedNotesData]) => {

      // --- Notes of current user ---
      const userNotes: Note[] = (userNotesData.notes || userNotesData)
        .filter((n: any) => n.user_id === currentUser?.id)
        .map((n: any) => {
          const relatedShares = (sharedNotesData || []).filter((s:any) => s.note_id === n.id);
          return {
            ...n,
            permission: 'edit',
            user_can_delete: true,
            shares: relatedShares.map((s: any) => ({
              shared_with_user_email: s.recipient_email,
              status: s.status || 'pending',
              permission: s.permission || 'view'
            }))
          };
        });

      // --- Shared notes where user is recipient ---
      const sharedNotes: Note[] = (sharedNotesData || [])
  .filter((s: any) =>
    s.recipient_email?.trim().toLowerCase() === currentUser?.email?.trim().toLowerCase() &&
    (s.status?.toLowerCase() !== 'rejected')
  )
  .filter((s: any) => !this.isViaCollectionShare(s))
  .map((s: any) => ({
    id: `share-${s.share_id}`,
    note_id: s.note_id,
    title: s.title || 'No title',
    content: s.content || '',
    permission: s.permission || 'view',
    user_can_delete: false,
    status: s.status?.toLowerCase() || 'pending',
    owner_name: s.owner_name || 'Unknown',
    share_id: s.share_id,
    shared_with_user_email: s.recipient_email
  }));


      // --- Merge and remove duplicates ---
      const mergedNotes = [...userNotes, ...sharedNotes].filter(
        (note, index, self) =>
          index === self.findIndex(
            n =>
              (n.share_id && note.share_id && n.share_id === note.share_id) ||
              (n.id && note.id && n.id === note.id)
          )
      );

      // --- Pending shared notes only ---
      const pendingSharedNotes = mergedNotes.filter(
        n => n.share_id && n.status === 'pending'
      );

      // --- Emit to subjects ---
      this.notesSubject.next(mergedNotes);
      this.pendingInvitesSubject.next(pendingSharedNotes);

      console.log('=== All notes ===', mergedNotes);
      console.log('=== Pending shared notes ===', pendingSharedNotes);
      // this.cdr.detectChanges();
      console.log(
  'share candidates:',
  mergedNotes.filter(n => (n as any).share_id).map(n => ({
    id: n.id,
    share_id: (n as any).share_id,
    status: (n as any).status
  }))
);

    },
    error: err => console.error('Error loading notes', err)
  });
}


  // Create note (supports addAnyway)
createNote(note: Partial<Note>, addAnyway: boolean = false): Observable<any> {
  const headers = this.authService.getAuthHeaders();
  const url = addAnyway ? `${this.apiUrl}?addAnyway=true` : this.apiUrl;

  return this.http.post(url, note, { headers }).pipe(
    tap(() => this.loadNotes())
  );
}

// Update note (supports addAnyway)
updateNote(note: Note, addAnyway: boolean = false): Observable<any> {
  const headers = this.authService.getAuthHeaders();
  const url = addAnyway
    ? `${this.apiUrl}/${note.id}?addAnyway=true`
    : `${this.apiUrl}/${note.id}`;

  return this.http.put(url, note, { headers }).pipe(
    tap(() => this.loadNotes())
  );
}


  // Update shared note
updateSharedNote(note: Note): Observable<any> {
  const headers = this.authService.getAuthHeaders();
  const body = {
    id: note.note_id,
    title: note.title,
    content: note.content
  };
  return this.http.put(`${this.apiUrl}/shares/${note.share_id}`, body, { headers }).pipe(
    tap(() => this.loadNotes())
  );
}

  // Delete note
  deleteNote(id: string): Observable<any> {
    const headers = this.authService.getAuthHeaders();
    return this.http.delete(`${this.apiUrl}/${id}`, { headers }).pipe(
      tap(() => this.loadNotes())
    );
  }

  // Share note

shareNote(
  noteId: string,
  emails: string[],
  permission: 'view' | 'edit' = 'view'
): Observable<any> {

  const headers = this.authService.getAuthHeaders();
  const currentUser = this.authService.getCurrentUser();
  const myEmail = currentUser?.email?.trim().toLowerCase();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // 1) clean + unique
  const cleaned = (emails || [])
    .map(e => (e ?? '').trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const e of cleaned) {
    const lower = e.toLowerCase();
    if (!unique.some(x => x.toLowerCase() === lower)) unique.push(e);
  }

  if (unique.length === 0) throw new Error('At least one email is required');

  // 2) validate like backend (and prevent self-share)
  for (const e of unique) {
    if (!emailRegex.test(e)) throw new Error(`Invalid email format: ${e}`);
    if (myEmail && e.toLowerCase() === myEmail) {
      throw new Error('You cannot share a note with yourself');
    }
  }

  // 3) one request per email (same backend contract)
  const requests = unique.map(email => {
    const body = { note_id: noteId, email, permission };

    return this.http.post<any>(`${this.apiUrl}/share`, body, { headers }).pipe(
      map(res => ({ email, success: true, res })),
      catchError(err => of({ email, success: false, err }))
    );
  });

  // 4) forkJoin returns results for all emails (success + failed)
  return forkJoin(requests).pipe(
    tap(() => this.loadNotes()),
    map(results => {
      const ok = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);

      return {
        success: failed.length === 0,
        results,
        message:
          failed.length === 0
            ? `Shared successfully with ${ok.length} user(s)`
            : `Shared with ${ok.length} user(s), failed for ${failed.length}`
      };
    })
  );
}

// Pending invites
loadPendingInvites(): Observable<any[]> {
  
  return this.http.get<any>(
    `${environment.apiUrl}/user/invites/pending`,
    { headers: this.authService.getAuthHeaders() }
  ).pipe(
    tap(res => this.pendingInvitesSubject.next(res.pending || [])),
    map(res => res.pending || [])
  );
}



resendInvite(registrationId: string): Observable<any> {
  return this.http.post<any>(
    `${environment.apiUrl}/user/resend-invite`,
    { registrationId },
    { headers: this.authService.getAuthHeaders() }
  ).pipe(
    tap(() => {
      const invites = this.pendingInvitesSubject.value.map(u => {
        if (u.registration_id === registrationId) {
          u.invite_send_count = (u.invite_send_count || 0) + 1;
        }
        return u;
      });

      this.pendingInvitesSubject.next(
        invites.filter(u => u.invite_send_count < 3)
      );
    })
  );
}
  // Accept / Reject shared notes
  acceptSharedNote(shareId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/shares/${shareId}/accept`, {}, { headers: this.authService.getAuthHeaders() });
  }

  rejectSharedNote(shareId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/shares/${shareId}/reject`, {}, { headers: this.authService.getAuthHeaders() });
  }

getShares(): Observable<any[]> {
  return this.http.get<any[]>(
    `${this.apiUrl}/shares`,
    { headers: this.authService.getAuthHeaders() }
  );
}

revokeShare(shareId: string): Observable<any> {
  return this.http.delete(`${this.apiUrl}/shares/${shareId}/revoke`, {
    headers: this.authService.getAuthHeaders()
  });
}


  // Note history
  getNoteHistory(noteId: string): Observable<any> {
    const token = localStorage.getItem('authToken');
    return this.http.get<any>(`${this.apiUrl}/${noteId}/history`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  revokeAllSharesForNote(noteId: string): Observable<any> {
  return this.http.post<any>(
    `${this.apiUrl}/revoke/note`,
    { note_id: noteId },
    { headers: this.authService.getAuthHeaders() }
  ).pipe(
    tap(() => this.loadNotes())
  );
}

private isViaCollectionShare(s: any): boolean {
  return !!(s?.collection_id || s?.collection_share_id || s?.shared_via === 'collection');
}

  
}
