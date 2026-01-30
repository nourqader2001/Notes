import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotesNavbar } from './notes-navbar';

describe('NotesNavbar', () => {
  let component: NotesNavbar;
  let fixture: ComponentFixture<NotesNavbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotesNavbar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NotesNavbar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
