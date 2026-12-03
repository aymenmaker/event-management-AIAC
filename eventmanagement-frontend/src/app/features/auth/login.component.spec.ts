import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
describe('LoginComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }),
  );
  it('requires a valid email and password', () => {
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    component.form.setValue({ email: 'invalide', password: '' });
    expect(component.form.invalid).toBe(true);
    component.form.setValue({ email: 'membre@aiac.ma', password: 'secret' });
    expect(component.form.valid).toBe(true);
  });
});
