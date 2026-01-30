import { Component } from '@angular/core';
import { AuthService } from '../app/core/services/auth.service';
import { LoaderService } from '../app/core/services/loader.service';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [ CommonModule, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor(
    protected authService: AuthService,
    protected loaderService: LoaderService,
  ) {}
}
