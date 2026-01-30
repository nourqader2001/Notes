import { Component, EventEmitter, Output, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { Router } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-profile.html',
  styleUrls: ['./edit-profile.scss'],
})
export class EditProfileComponent {
  @Output() cancel = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  currentUser: any = {};
  editingUser: any = {};
  defaultAvatar = 'https://cdn.dribbble.com/assets/avatar-default-5c629cb49eac40967b7fc4762c7232c2b5f2673acef772ae404c8b0d07b0d7fb.gif';
  showImageMenu = false;
  imagePreview: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  errorMessage = '';
  successMessage = '';

  constructor(private authService: AuthService, private router: Router ,  private cd: ChangeDetectorRef ) {
    this.loadCurrentUser();
  }

  private loadCurrentUser() {
    const user = localStorage.getItem('currentUser');
    if (user) {
      this.currentUser = JSON.parse(user);
      this.editingUser = { ...this.currentUser };
      this.imagePreview = this.currentUser.profile_image
        ? `http://localhost:3000/uploads/profile/${this.currentUser.profile_image}`
        : null;
    }
  }

  // =======================
  // Toast helper
  // =======================
showToast(message: string, type: 'success' | 'error') {
  if(type === 'success') this.successMessage = message;
  else this.errorMessage = message;

  setTimeout(() => {
    this.successMessage = '';
    this.errorMessage = '';
  }, 3000);
}


  // =======================
  // Form validation
  // =======================
  isFormValid(): boolean {
    if (!this.editingUser.name || this.editingUser.name.trim().length < 3) {
      this.showToast('Name must be at least 3 characters.', 'error');
      return false;
    }

    const phoneRegex = /^01[0-2,5]{1}[0-9]{8}$/;
    if (!this.editingUser.phone || !phoneRegex.test(this.editingUser.phone)) {
      this.showToast('Please enter a valid Egyptian phone number.', 'error');
      return false;
    }

    return true;
  }

  // =======================
  // Image handling
  // =======================
  toggleImageMenu() { this.showImageMenu = !this.showImageMenu; }
  triggerFileInput() { this.fileInput.nativeElement.click(); this.showImageMenu = false; }


onFileChange(event: any): void {
  if (event.target.files && event.target.files.length) {
    const file = event.target.files[0];
    const allowedTypes = ['image/jpeg', 'image/png'];
    const allowedExtensions = ['jpg', 'jpeg', 'png'];
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    const maxSizeMB = 2;

    if (!allowedTypes.includes(file.type) || !allowedExtensions.includes(fileExtension)) {
      this.errorMessage = "Only JPEG or PNG images are allowed.";
      this.selectedFile = null;
      this.imagePreview = this.currentUser.profile_image 
        ? `http://localhost:3000/uploads/profile/${this.currentUser.profile_image}` 
        : this.defaultAvatar;
      return;
    }

    if (file.size / 1024 / 1024 > maxSizeMB) {
      this.errorMessage = `Image must be less than ${maxSizeMB} MB.`;
      this.selectedFile = null;
      this.imagePreview = this.currentUser.profile_image 
        ? `http://localhost:3000/uploads/profile/${this.currentUser.profile_image}` 
        : this.defaultAvatar;
      return;
    }

    // ===== Valid file =====
    this.selectedFile = file;
    this.showImageMenu = false;
    this.errorMessage = '';

    // ===== Preview =====
  const reader = new FileReader();
reader.onload = (e: any) => {
  this.imagePreview = e.target.result;
  this.errorMessage = '';
  this.cd.detectChanges(); 
};
reader.readAsDataURL(file);
  }
}

  removePhoto() { 
    this.selectedFile = null; 
    this.imagePreview = null; 
    this.editingUser.profile_image = null; 
    this.showImageMenu = false; 
  }

  // =======================
  // Save / Cancel
  // =======================
saveProfile() {
  if (!this.isFormValid()) return;

  const formData = new FormData();
  formData.append('name', this.editingUser.name);
  formData.append('phone', this.editingUser.phone);
  if (this.selectedFile) formData.append('profile_image', this.selectedFile);

   if (!this.imagePreview && !this.selectedFile) {
    formData.append('remove_image', 'true');
  }

  this.authService.updateProfile(this.currentUser.id.toString(), formData)
    .subscribe({
      next: (res: any) => {
        const updatedUser = res.user;

        this.authService.setCurrentUser(updatedUser);
        this.currentUser = { ...updatedUser };
        this.editingUser = { ...updatedUser };
        this.showToast('Profile updated successfully!', 'success');
        this.saved.emit();
        this.saved.emit(updatedUser);
      },
      error: (err) => {
        const msg = err.error?.message || 'Failed to update profile.';
        this.showToast(msg, 'error');
      }
    });
}

  onInputChange() {
    // this.errorMessage = '';
  }

  cancelEdit() { 
    this.editingUser = { ...this.currentUser };
    this.imagePreview = this.currentUser.profile_image
      ? `http://localhost:3000/uploads/profile/${this.currentUser.profile_image}`
      : null;
    this.selectedFile = null;
    this.cancel.emit();
  }

  goChangePassword() {
    this.router.navigate([`/profile/${this.currentUser?.id}/change-password`]);
  }
}
