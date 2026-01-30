import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent {
  credentials = { email: '', password: '' };
  errorMessage = '';
  loading = false;  
  isLockout = false;
  lockoutMinutes = 0;
  lockoutInterval: any;

  constructor(private authService: AuthService, private router: Router) {}

  // ================= Client-Side Validation =================
  validateEmail() {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!this.credentials.email.trim()) {
      this.errorMessage = 'Email is required.';
    } else if (!emailRegex.test(this.credentials.email)) {
      this.errorMessage = 'Invalid email address.';
    } else {
      this.errorMessage = '';
    }
  }

  validatePassword() {
    this.errorMessage = !this.credentials.password ? 'Password is required.' : '';
  }

  // ================= Login =================
  onLogin(): void {
    if (this.loading || this.errorMessage || this.isLockout) return;

    this.loading = true;
    this.lockoutMinutes = 0;

    this.authService.login(this.credentials).subscribe({
      next: (res: any) => {
        this.loading = false;

        const user = {
          id: res.user.id,
          name: res.user.name,
          role: res.user.role,
          email: res.user.email,
          phone: res.user.phone || null,
          profile_image: res.user.profile_image || null 
        };

        localStorage.setItem('currentUser', JSON.stringify(user));

        this.authService.setCurrentUser(user);

        this.router.navigate(['/notes']);
      },
      error: (err) => {
        this.loading = false;

        if (err.status === 423) {
          this.lockoutMinutes = this.extractMinutes(err.error.error);
          this.isLockout = true;
          this.startLockoutCountdown();
          this.errorMessage = err.error.error;
          return;
        }

        if (err.status === 401) {
          this.errorMessage = err.error?.error || 'Invalid credentials';
          return;
        }

        this.errorMessage = 'Login failed. Please try again.';
      }
    });
  }

  extractMinutes(msg: string): number {
    const match = msg.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  startLockoutCountdown() {
    this.lockoutInterval = setInterval(() => {
      if (this.lockoutMinutes > 0) {
        this.lockoutMinutes--;
      } else {
        this.isLockout = false;
        this.errorMessage = '';
        clearInterval(this.lockoutInterval);
      }
    }, 60000); 
  }
}
