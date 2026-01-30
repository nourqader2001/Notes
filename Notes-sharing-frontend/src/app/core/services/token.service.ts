import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class TokenService {

  private readonly tokenKey = 'authToken';
  private readonly userKey = 'currentUser';

  // Detect SSR vs Browser
  private platformId = inject(PLATFORM_ID);

  private get storage(): Storage | null {
    return isPlatformBrowser(this.platformId) ? localStorage : null;
  }

  save(token: string): void {
    this.storage?.setItem(this.tokenKey, token);
  }

  get(): string | null {
    return this.storage?.getItem(this.tokenKey) ?? null;
  }

  clear(): void {
    this.storage?.removeItem(this.tokenKey);
    this.storage?.removeItem(this.userKey);
  }

  saveUser(user: any): void {
    this.storage?.setItem(this.userKey, JSON.stringify(user));
  }

  getUser(): any | null {
    const userStr = this.storage?.getItem(this.userKey);
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }

  isTokenExpired(): boolean {
    const token = this.get();
    if (!token) return true;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload?.exp;

      if (!exp) return false; // token has no expiry — treat as valid

      const now = Math.floor(Date.now() / 1000);
      return now > exp;

    } catch {
      return true;
    }
  }
}
