import { Dashboard } from './features/dashboard/dashboard';
import { Routes } from '@angular/router';

// Import your standalone components
import { LoginComponent } from './features/login/login';
import { RegisterComponent } from './features/register/register';
import { NotesRouteComponent } from './features/notes/routes/notes';
import { ProfileComponent } from './features/profile/profile';
import { ChangePasswordComponent } from './features/change-password/change-password';
import { AuthGuard } from './core/guards/auth.guard';  // Ensure this path is correct (adjust if needed)

export const routes: Routes = [
  // Default redirect
  { path: '', redirectTo: '/login', pathMatch: 'full' },

  // Public routes (no guard)
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },  // No guard here

  // Protected routes (with guard)
  { path: 'dashboard', component: Dashboard, canActivate: [AuthGuard] },
  { path: 'profile/:id', component: ProfileComponent, canActivate: [AuthGuard] },
  { path: 'profile/:id/change-password', component: ChangePasswordComponent, canActivate: [AuthGuard] },
  { path: 'notes', component: NotesRouteComponent, canActivate: [AuthGuard] },

  // Wildcard route
  { path: '**', redirectTo: '/login' }
];