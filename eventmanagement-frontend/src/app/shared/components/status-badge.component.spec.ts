import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  it.each([
    ['COMPLETED', 'Terminé'],
    ['ONGOING', 'En cours'],
    ['UPCOMING', 'Confirmé'],
    ['CANCELLED', 'Annulé'],
  ])('renders %s as %s', (status, label) => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', status);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(label);
  });
});
