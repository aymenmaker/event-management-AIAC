import { TestBed } from '@angular/core/testing';
import { ParticipantPreviewComponent } from './participant-preview.component';

describe('ParticipantPreviewComponent', () => {
  it('shows at most three names, initials and the remaining count', () => {
    const fixture = TestBed.createComponent(ParticipantPreviewComponent);
    fixture.componentRef.setInput('participants', [
      { memberId: 1, fullName: 'Taha Bellar' },
      { memberId: 2, fullName: 'Sara El Amrani' },
      { memberId: 3, fullName: 'Mehdi Alaoui' },
    ]);
    fixture.componentRef.setInput('total', 5);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('TB');
    expect(text).toContain('SE');
    expect(text).toContain('MA');
    expect(text).toContain('+2');
    expect(text).toContain('Taha Bellar, Sara El Amrani, Mehdi Alaoui +2');
  });

  it('never renders names when the preview is not authorized', () => {
    const fixture = TestBed.createComponent(ParticipantPreviewComponent);
    fixture.componentRef.setInput('participants', null);
    fixture.componentRef.setInput('total', 4);
    fixture.detectChanges();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('4 inscrits');
    expect(text).not.toContain('Taha');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
