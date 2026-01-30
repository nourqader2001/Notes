import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  // Signal to track if the app is loading
  isLoading = signal(false);

  // Show the loader
  show(): void {
    this.isLoading.set(true);
  }

  // Hide the loader
  hide(): void {
    this.isLoading.set(false);
  }
}
