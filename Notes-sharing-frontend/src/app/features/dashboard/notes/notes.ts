// 
import { Component , ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environments';

@Component({
  selector: 'app-notes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notes.html',
  styleUrls: ['./notes.scss']
})
export class NotesComponent {
  allNotes: any[] = [];
  editingNote: any = null;
  menuOpenId: number | null = null; 
  private readonly apiUrl = `${environment.apiUrl}/note`; 

  constructor(private http: HttpClient, private authService: AuthService , private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadAllNotes();
    
  }

loadAllNotes() {
  this.http.get<any[]>(`${this.apiUrl}/all`, { headers: this.authService.getAuthHeaders() }).subscribe({
    next: res => {
      console.log('Notes loaded:', res);
      this.allNotes = res;
       this.cdr.detectChanges(); 
    },
    error: err => console.error(err)
  });
}


  editNote(note: any) {
    this.editingNote = { ...note };
  }

updateNote() {
  if (!this.editingNote) return;

  this.http.put(`${this.apiUrl}/${this.editingNote.id}`, this.editingNote, {
    headers: this.authService.getAuthHeaders()
  }).subscribe({
    next: () => {
      const index = this.allNotes.findIndex(
        n => n.id === this.editingNote.id
      );

      if (index !== -1) {
        this.allNotes[index] = {
          ...this.allNotes[index],
          title: this.editingNote.title,
          content: this.editingNote.content
        };
      }

      this.editingNote = null;
       this.cdr.detectChanges();  //
    },
    error: err => console.error(err)
  });
}

isDeletingNote = false; 

deleteNote(id: string) {
  if (this.isDeletingNote) return; 
  if (!confirm("Are you sure you want to delete this note?")) return;

  this.isDeletingNote = true;

  this.http.delete(`${this.apiUrl}/${id}`, { headers: this.authService.getAuthHeaders() }).subscribe({
    next: () => {
      this.allNotes = this.allNotes.filter(n => n.id.toString() !== id);
      console.log('Note deleted from UI:', id);
      this.isDeletingNote = false;
      this.cdr.detectChanges(); 
    },
    error: err => {
      console.error('Delete failed:', err);
      this.isDeletingNote = false;
      this.cdr.detectChanges();
    }
  });
}
toggleMenu(noteId: number) {
  if (this.menuOpenId === noteId) {
    this.menuOpenId = null; 
  } else {
    this.menuOpenId = noteId; 
  }
}
}