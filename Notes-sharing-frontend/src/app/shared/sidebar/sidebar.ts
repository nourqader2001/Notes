import { Component, EventEmitter, Output, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.scss']
})
export class SidebarComponent {
  @Input() activeTab: 'users' | 'notes' | null = null; 
  @Output() tabChanged = new EventEmitter<'users' | 'notes'>(); 

  changeTab(tab: 'users' | 'notes') {
    this.activeTab = tab;
    this.tabChanged.emit(tab);
  }
}
