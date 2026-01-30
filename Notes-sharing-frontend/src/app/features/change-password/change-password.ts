import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PendingInvite } from '../../models/pending-invite.model';
import { Share } from '../../models/share.model';
import { TokenService } from '../../core/services/token.service';


@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.html',
  styleUrls: ['./change-password.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule]
})
export class ChangePasswordComponent {
  currentUser: any = null;
  pendingInvites: PendingInvite[] = [];
  sharesList: Share[] = [];
  form: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';
   defaultAvatar = 'https://cdn.dribbble.com/assets/avatar-default-5c629cb49eac40967b7fc4762c7232c2b5f2673acef772ae404c8b0d07b0d7fb.gif';

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router , private tokenService: TokenService) {
    this.form = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', Validators.required],
      confirmPassword: ['', Validators.required]
    });
  }
  ngOnInit() {
    this.currentUser = this.tokenService.getUser();
  }

  changePassword() {
    // Reset messages
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.errorMessage = 'Please fill in all fields';
     setTimeout(() => {
    this.form.patchValue({ newPassword: '', confirmPassword: '' });
  });
  return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.form.value;

if (newPassword !== confirmPassword) {
  this.errorMessage = 'Passwords do not match'; 
  setTimeout(() => {
    this.form.patchValue({ newPassword: '', confirmPassword: '' });
  });
  return;
}

if (newPassword === currentPassword) {
  this.errorMessage = 'New password must be different from current password';
   setTimeout(() => {
    this.form.patchValue({ newPassword: '', confirmPassword: '' });
  });
  return;
}


    this.loading = true;

    console.log('Change Password Payload:', { currentPassword, newPassword, confirmPassword });

    this.authService.changePassword({ currentPassword, newPassword, confirmPassword })
      .subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Password changed successfully!';
          this.form.reset();

          // Redirect to login after 2s
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        },
        error: (err) => {
          this.loading = false;

          // Backend may return error as err.error.error or err.error.message
          this.errorMessage = err.error?.error || err.error?.message || 'Something went wrong';
          
          // Auto-clear error after 3 seconds
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
  }
  cancelChange() {
  this.form.reset();
  this.errorMessage = '';
  this.successMessage = '';

  const user = this.authService.getCurrentUser() ||
               JSON.parse(localStorage.getItem('currentUser') || '{}');

  if (user?.id) {
    this.router.navigate(['/profile', user.id]);
  } else {
    this.router.navigate(['/login']);
  }
}
}