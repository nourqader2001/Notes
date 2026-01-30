import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingInvites } from './pending-invites';

describe('PendingInvites', () => {
  let component: PendingInvites;
  let fixture: ComponentFixture<PendingInvites>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingInvites]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PendingInvites);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
