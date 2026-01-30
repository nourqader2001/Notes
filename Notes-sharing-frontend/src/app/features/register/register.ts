import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './register.html',
  styleUrls: ['./register.scss']
})
export class RegisterComponent implements OnInit {

  // ================= User & Form State =================
  user = { name: '', email: '', password: '', confirmPassword: '', phone: '', role: '', profile_image: null };
  selectedFile: File | null = null;
  previewImage: string | ArrayBuffer | null = null;

  // ================= UI & Error State =================
  errorMessage = '';
  loading = false;
  formDisabled = false;
  inviteSent = false;

  // ================= Registration Link =================
  registrationId: string | null = null;
  isInviteLink = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.registrationId = this.route.snapshot.queryParamMap.get('reg');

    if (this.registrationId) {
      this.isInviteLink = true;
      this.formDisabled = true;
      this.authService.checkRegistrationLink(this.registrationId!).subscribe({
        next: (res: any) => {
          if (res.valid && res.email) {
            this.user.email = res.email;  
            this.formDisabled = false;   
          } else {
            this.errorMessage = "Registration link is invalid or expired.";
            this.formDisabled = true;
          }
        },
        error: (err) => {
          this.errorMessage = err.status === 410 
            ? "Registration link has expired." 
            : "An error occurred. Please try again.";
          this.formDisabled = true;
        }
      });
    } else {
      this.isInviteLink = false;
      this.formDisabled = false; 
    }
  }

  private validateAndFetchEmail() {
    this.formDisabled = true;
    this.authService.checkRegistrationLink(this.registrationId!).subscribe({
      next: (res: any) => {
        if (res.valid && res.email) {
          this.user.email = res.email;
          this.formDisabled = false;
        } else {
          this.errorMessage = "Invalid invitation link.";
          this.formDisabled = true;
        }
      },
      error: (err) => {
        if (err.status === 410) this.errorMessage = "Registration link has expired. Please request a new invitation.";
        else this.errorMessage = "An error occurred. Please try again.";
        this.formDisabled = true;
      }
    });
  }

  // ================= File Selection =================
  onFileSelected(event: any) {
    if (event.target.files.length === 0) return;
    const file: File = event.target.files[0];
    const allowedTypes = ['image/jpeg', 'image/png'];
    const maxSizeMB = 2;

    if (!allowedTypes.includes(file.type)) {
      this.errorMessage = "Only JPEG or PNG images are allowed.";
      this.selectedFile = null;
      this.previewImage = null;
      return;
    }

    if (file.size / 1024 / 1024 > maxSizeMB) {
      this.errorMessage = `File size must be less than ${maxSizeMB}MB.`;
      this.selectedFile = null;
      this.previewImage = null;
      return;
    }

    this.selectedFile = file;
    this.errorMessage = '';
    const reader = new FileReader();
    reader.onload = () => {
      this.previewImage = reader.result;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  // ================= Validation =================
  validateName() { this.errorMessage = !this.user.name.trim() ? "Name is required." : ''; }
  validateEmail() {
    if (this.isInviteLink) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!this.user.email.trim()) this.errorMessage = "Email is required.";
    else if (!emailRegex.test(this.user.email)) this.errorMessage = "Invalid email address.";
    else this.errorMessage = '';
  }
  validatePassword() {
    if (!this.user.password) this.errorMessage = "Password is required.";
    else if (this.user.password !== this.user.confirmPassword) this.errorMessage = "Passwords do not match.";
    else this.errorMessage = '';
  }
  validateConfirmPassword() {
    if (!this.user.confirmPassword) this.errorMessage = "Confirm your password.";
    else if (this.user.password !== this.user.confirmPassword) this.errorMessage = "Passwords do not match.";
    else this.errorMessage = '';
  }
  validatePhone() {
    const phone = this.user.phone.trim();
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!phone) this.errorMessage = "Phone number is required.";
    else if (!phoneRegex.test(phone)) this.errorMessage = "Phone must be numbers only and between 10 to 15 digits.";
    else this.errorMessage = '';
  }
  validateRole() { this.errorMessage = !this.user.role ? "Please select a role." : ''; }

  // ================= Register =================
  onRegister() {
    if (this.formDisabled || this.errorMessage) return;
     if (this.isInviteLink) this.user.role = 'user';

    const formData = new FormData();
    formData.append('name', this.user.name);
    formData.append('email', this.user.email);
    formData.append('password', this.user.password);
    formData.append('confirmPassword', this.user.confirmPassword);
    formData.append('phone', this.user.phone);
    formData.append('role', this.user.role);
    if (this.registrationId) formData.append('registration_id', this.registrationId);
    if (this.selectedFile) formData.append('profile_image', this.selectedFile);
    

    this.loading = true;
    this.authService.register(formData).subscribe({
      next: (res: any) => {
        this.loading = false;
        const user = res.user ? res.user : { ...this.user, profile_image: null };
        this.authService.setCurrentUser(user);
        localStorage.setItem('currentUser', JSON.stringify(user));
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 409) this.errorMessage = "This email is already registered.";
        else if (err.status === 400) this.errorMessage = err.error?.error || "Invalid data.";
        else if (err.status === 410) this.errorMessage = "This registration link has expired.";
        else this.errorMessage = "Something went wrong. Please try again.";
        console.error(err);
      }
    });
  }
  
}
