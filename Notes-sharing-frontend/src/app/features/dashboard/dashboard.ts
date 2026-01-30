import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SidebarComponent } from '../../shared/sidebar/sidebar';
import { UsersComponent } from './users/users';
import { NotesComponent } from './notes/notes';
import { NotesNavbarComponent } from '../notes/components/notes-navbar/notes-navbar';


@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, 
    NotesNavbarComponent,
    SidebarComponent,
    UsersComponent,
    NotesComponent,
    
    
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss']
})
export class Dashboard {
  currentUser: any = JSON.parse(localStorage.getItem('currentUser') || '{}');
  activeTab: 'users' | 'notes' = 'users';
  pendingInvites: any[] = [];
  sharesList: any[] = [];

  constructor(private router: Router) {
    if (!this.currentUser?.id) {
      this.router.navigate(['/login']);
    }
  }

  logout() {
    localStorage.clear();
    this.router.navigate(['/login']);
  }


onTabChange(tab: 'users' | 'notes') {
  this.activeTab = tab; 
  console.log('Active tab:', tab);
}
}