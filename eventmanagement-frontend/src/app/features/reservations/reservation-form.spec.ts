import { FormControl, FormGroup } from '@angular/forms';
import { reservationTimeValidator, uniqueRoomTypes } from './reservation-form.component';
describe('reservationTimeValidator', () => {
  function form(start: string, end: string) {
    return new FormGroup(
      { startTime: new FormControl(start), endTime: new FormControl(end) },
      { validators: reservationTimeValidator },
    );
  }
  it('rejects an end time before start', () =>
    expect(form('12:00', '11:00').hasError('invalidTime')).toBe(true));
  it('rejects equal times', () =>
    expect(form('12:00', '12:00').hasError('invalidTime')).toBe(true));
  it('accepts an end time after start', () => expect(form('10:00', '11:00').valid).toBe(true));
});

describe('uniqueRoomTypes', () => {
  it('keeps only stable type labels without exposing room numbers', () => {
    expect(
      uniqueRoomTypes([
        { value: 'SALLE_INFORMATIQUE', label: 'Salle informatique' },
        { value: 'SALLE_INFORMATIQUE', label: 'Salle informatique' },
        { value: 'LABORATOIRE', label: 'Laboratoire' },
      ]),
    ).toEqual([
      { value: 'LABORATOIRE', label: 'Laboratoire' },
      { value: 'SALLE_INFORMATIQUE', label: 'Salle informatique' },
    ]);
  });
});
