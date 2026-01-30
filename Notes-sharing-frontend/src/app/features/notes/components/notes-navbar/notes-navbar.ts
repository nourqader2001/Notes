import { Component, Input, OnInit, Output, EventEmitter, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { Share } from '../../../../models/share.model';
import { PendingInvite } from '../../../../models/pending-invite.model';
import { filter } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { NotesService } from '../../../services/notes.service';

@Component({
  selector: 'app-notes-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink,FormsModule],
  templateUrl: './notes-navbar.html',
  styleUrls: ['./notes-navbar.scss']
})
export class NotesNavbarComponent implements OnInit {
  @Input() currentUser: any;
  @Input() pendingInvites: PendingInvite[] = [];
  @Input() sharesList: Share[] = [];
  @Output() resendInvite = new EventEmitter<string>();
  @Output() revokeShareEvent = new EventEmitter<string>();
  @Output() openPending = new EventEmitter<void>();
  @Output() search = new EventEmitter<string>();

  searchValue: string = '';
  showPendingSidebar = false;
  currentOpenDropdown: string | null = null;
  showPendingCard: boolean = false;
  activeButton: 'notes' | 'profile' | 'admin' | null = null;
  menuOpen = false;
  dropdownOpen = false;
  currentPage: string = 'notes';
  showAddForm: boolean = false;
  editingNote: any;
 
 

  constructor(private authService: AuthService, private router: Router, private notesService: NotesService, private elementRef: ElementRef) {}

  // Close dropdown when clicking outside the navbar component
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.dropdownOpen = false;
    }
  }

  ngOnInit() {
     console.log('Pending Invites in Navbar:', this.pendingInvites);
    this.setActiveButton(this.router.url);

    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.setActiveButton(event.urlAfterRedirects);
        this.currentPage = event.urlAfterRedirects.includes('/profile') ? 'profile' : 'other';
      });
  }

  setActiveButton(url: string) {
    if (url.startsWith('/notes')) this.activeButton = 'notes';
    else if (url.startsWith('/profile')) this.activeButton = 'profile';
    else if (url.startsWith('/dashboard')) this.activeButton = 'admin';
    else this.activeButton = null;
  }

  isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  logout(): void {
    this.authService.logout();
  }

  goToProfile(): void {
    if (!this.currentUser) return;
    this.router.navigate(['/profile', this.currentUser.id]);
  }

  toggleDropdown(name: string): void {
    this.currentOpenDropdown = this.currentOpenDropdown === name ? null : name;
  }

  // ======= Pending Invites Handlers =======
  handleResend(registrationId: string) {
    this.resendInvite.emit(registrationId);
    
  }

  closePending() {
    this.showPendingCard = false;
  }

  revokeShare(shareId: string) {
    this.revokeShareEvent.emit(shareId);
  }
   onOpenPending() {
    this.openPending.emit();
  }
  onSearch(value: string) {
    this.search.emit(value);
  }

  // Method to clear the search input and emit empty string
  clearSearch() {
    this.searchValue = '';
    this.search.emit('');
  }
  toggleMenu() {
  this.menuOpen = !this.menuOpen;
  }

  toggleDropdownnav() {
  this.dropdownOpen = !this.dropdownOpen;
  }

showSearchBar(): boolean {
  if (this.router.url.includes('/dashboard')) return false;
  if (this.router.url.includes('/profile')) return false;
  return true;
}


 sidebarOpen = false;

 toggleSidebar() {
  this.sidebarOpen = !this.sidebarOpen;
  }

 
  newNote: any = { title: '', content: '' };

 
  handleOpenAddNote() {
    this.editingNote = null;   
    this.showAddForm = true;   
  }
  onToggleForm() {
    this.showAddForm = !this.showAddForm;
    this.editingNote = null;
  }

  onCreate() {
    console.log('Create note', this.newNote);
    this.newNote = { title: '', content: '' };
    this.showAddForm = false;
  }

  onCancel() {
    this.editingNote = null;
    this.showAddForm = false;
  }

}