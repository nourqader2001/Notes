import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environments';
import { AuthService } from '../../core/services/auth.service';

@Injectable({
  providedIn: 'root',
})
export class Favorites {
   private apiUrl = `${environment.apiUrl}/note`;

  constructor(private http: HttpClient, private authService: AuthService) {}

getFavorites(): Observable<any[]> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<any[]>(`${this.apiUrl}/favorites`, { headers });
  }

toggleFavorite(noteId: string) {
  const url = `${this.apiUrl}/favorites/toggle`;
  console.log('TOGGLE URL =', url);
  const headers = this.authService.getAuthHeaders();
  return this.http.post<{ message: string; favorited: boolean }>(
    url,
    { item_type: 'note', item_id: noteId },
    { headers }
  );
}

  toggleCollectionFavorite(collectionId: string): Observable<{ message: string; favorited: boolean }> {
  const headers = this.authService.getAuthHeaders();
  return this.http.post<{ message: string; favorited: boolean }>(
    `${this.apiUrl}/favorites/toggle`,
    { item_type: 'collection', item_id: collectionId },
    { headers }
  );
}
  
}
