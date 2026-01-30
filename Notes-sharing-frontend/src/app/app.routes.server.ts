import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { // Routes with parameters use server-side rendering
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
