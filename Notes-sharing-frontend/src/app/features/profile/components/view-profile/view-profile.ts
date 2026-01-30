import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TokenService } from '../../../../core/services/token.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-view-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './view-profile.html',
  styleUrls: ['./view-profile.scss']
})
export class ViewProfileComponent {
  @Output() editRequested = new EventEmitter<void>();

  currentUser: any = null;
  defaultAvatar = 'https://cdn.dribbble.com/assets/avatar-default-5c629cb49eac40967b7fc4762c7232c2b5f2673acef772ae404c8b0d07b0d7fb.gif';

  constructor(private tokenService: TokenService) {}

  ngOnInit() {
    this.currentUser = this.tokenService.getUser();
  }

  onEditButtonClick() {
    this.editRequested.emit();
  }
}
