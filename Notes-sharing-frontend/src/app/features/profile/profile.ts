import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ViewProfileComponent } from './components/view-profile/view-profile';
import { EditProfileComponent } from './components/edit-profile/edit-profile';
import { NotesNavbarComponent } from '../notes/components/notes-navbar/notes-navbar';
import { AuthService } from '../../core/services/auth.service';
import { PendingInvite } from '../../models/pending-invite.model';
import { Share } from '../../models/share.model';
import { ChangePasswordComponent } from '../change-password/change-password';
import { NotesService } from '../services/notes.service';
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ViewProfileComponent, EditProfileComponent,NotesNavbarComponent , ChangePasswordComponent],
  templateUrl: './profile.html',
  styleUrls: ['./profile.scss']
})


export class ProfileComponent {
   currentUser: any = null;
  pendingInvites: PendingInvite[] = [];
  sharesList: Share[] = [];
   activeTab: 'view' | 'edit' | 'password' = 'view'; 
   defaultAvatar = 'https://cdn.dribbble.com/assets/avatar-default-5c629cb49eac40967b7fc4762c7232c2b5f2673acef772ae404c8b0d07b0d7fb.gif';
  
  editMode = false;
   constructor(private authService: AuthService ,private notesService: NotesService ) {}

ngOnInit() {
  this.currentUser = this.authService.getCurrentUser();

  this.notesService.loadNotes();

  this.notesService.pendingInvites$.subscribe(pending => {
    this.pendingInvites = pending;
  });

  this.notesService.sharesList$.subscribe(shares => {
    this.sharesList = shares;
  });
}



  switchToEdit() {
    this.editMode = true;
  }

  switchToView() {
    this.editMode = false;
  }
  showView() { this.activeTab = 'view'; }
  showEdit() { this.activeTab = 'edit'; }
  showChangePassword() { this.activeTab = 'password'; }
  
    updateCurrentUser(user: any) {
    this.currentUser = user;
  }
  
}