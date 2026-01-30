import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environments';
import { TokenService } from '../services/token.service';
import { LoaderService } from '../services/loader.service'; // optional, if you use loader UI
import { Share } from '../../models/share.model';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;  // you can create an enum or interface for roles
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  private readonly apiUrl = `${environment.apiUrl}/user`; // adapt your API URL

  constructor(
    private http: HttpClient,
    private tokenService: TokenService,
    private router: Router,
    private loaderService: LoaderService, // optional
  ) {
    this.loadCurrentUser();  // Keep this, but it won't navigate anymore
    this.loaderService.show();  // optionally show loading spinner on init
    setTimeout(() => {
      this.loaderService.hide();
    }, 1000);
  }

  register(userData: any) {
    return this.http.post<User>(`${this.apiUrl}/register`, userData);
  }

  login(credentials: { email: string; password: string; }) {
    return this.http.post<{ token: string; user: User }>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          this.tokenService.save(response.token);
          this.tokenService.saveUser(response.user);
          this.currentUserSubject.next(response.user);
        })
      );
  }

  logout() {
    this.tokenService.clear();
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);  // Keep navigation only here (explicit logout)
  }

  isLoggedIn(): boolean {
    const token = this.tokenService.get();
    if (!token) return false;

    // Removed: No logout call here. Just check expiry.
    return !this.tokenService.isTokenExpired();
  }

  loadCurrentUser() {
    const token = this.tokenService.get();
    if (token && !this.tokenService.isTokenExpired()) {
      const user = this.tokenService.getUser();
      if (user) {
        this.currentUserSubject.next(user);
      } else {
        // Token valid but no user? Clear state but don't navigate (let AuthGuard handle protected routes)
        this.tokenService.clear();
        this.currentUserSubject.next(null);
      }
    } else {
      // No token or expired: Clear state but don't navigate
      this.tokenService.clear();
      this.currentUserSubject.next(null);
    }
  }

  getCurrentUser(): User | null {
    if (!this.currentUserSubject.value) {
      this.loadCurrentUser();
    }
    return this.currentUserSubject.value;
  }

  /** Set the current user manually (e.g. after registration) */
  setCurrentUser(user: User) {
    this.tokenService.saveUser(user);
    this.currentUserSubject.next(user);
  }

  /** Check if a registration link is valid */
  checkRegistrationLink(registrationId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/check-link/${registrationId}`);
  }

  changePassword(data: { currentPassword: string, newPassword: string, confirmPassword: string }) {
    return this.http.put(
      `${this.apiUrl}/change-password`,
      {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword
      },
      {
        headers: this.getAuthHeaders()
      }
    );
  }

  updateProfile(userId: string, formData: FormData): Observable<any> {
    return this.http.put(`${this.apiUrl}/${userId}`, formData);
  }

  getAuthHeaders(): HttpHeaders {
    const token = this.tokenService.get();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
    });
  }
}