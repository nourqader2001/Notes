import { Component, ChangeDetectorRef } from '@angular/core';  // Add ChangeDetectorRef
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environments';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.html',
  styleUrls: ['./users.scss']
})
export class UsersComponent {
  users: any[] = [];
  editingUser: any = null;
  isDeleting: boolean = false;
  menuOpenId: number | null = null;
  private readonly apiUrl = `${environment.apiUrl}/user`;

  constructor(private http: HttpClient, private authService: AuthService, private cdr: ChangeDetectorRef) {}  // Inject ChangeDetectorRef

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.http.get<any[]>(this.apiUrl, { headers: this.authService.getAuthHeaders() }).subscribe({
      next: res => {
        this.users = res;
        this.cdr.detectChanges();  // Force change detection
      },
      error: err => console.error(err)
    });
  }

  editUser(user: any) {
    this.editingUser = { ...user };
  }

  updateUser() {
    this.http.put(`${this.apiUrl}/${this.editingUser.id}`, this.editingUser, {
      headers: this.authService.getAuthHeaders()
    }).subscribe({
      next: () => {
        this.users = this.users.map(u =>
          u.id === this.editingUser.id ? this.editingUser : u
        );
        this.editingUser = null;
        this.cdr.detectChanges();  // Force change detection
      },
      error: err => console.error(err)
    });
  }

  deleteUser(id: string) {
    if (this.isDeleting) return;
    if (!confirm("Are you sure you want to delete this user?")) return;

    this.isDeleting = true;

    this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.authService.getAuthHeaders()
    }).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id.toString() !== id);
        console.log('User deleted from UI:', id);
        this.isDeleting = false;
        this.cdr.detectChanges();  // Force change detection
      },
      error: err => {
        console.error('Delete failed:', err);
        this.isDeleting = false;
        this.cdr.detectChanges();
      }
    });
  }

  restoreUser(userId: string) {
    if (!confirm("Restore this user?")) return;
    this.http.patch(`${this.apiUrl}/restore/${userId}`, {}, { headers: this.authService.getAuthHeaders() }).subscribe(() => {
      this.loadUsers();
      this.cdr.detectChanges();
    });
  }
  toggleMenu(userId: number) {
  if (this.menuOpenId === userId) {
    this.menuOpenId = null; 
  } else {
    this.menuOpenId = userId; 
  }
}
}