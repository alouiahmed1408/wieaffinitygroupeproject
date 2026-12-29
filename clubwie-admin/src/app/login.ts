import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { WinBar } from './winbar';
import { Api, errorText } from './api';

@Component({
  selector: 'app-login',
  imports: [FormsModule, WinBar],
  template: `
  <main class="auth-wrap">
    <div class="window auth-card">
      <win-bar title="admin_login.exe" />
      <div class="win-body">
      <div class="top-icon"><img src="ieee-wie-logo.png" alt="WIE logo"></div>
      <h1>Admin login</h1>
      <p class="sub">This space is for IEEE WIE administrators only. Use your admin credentials.</p>

      <form class="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="email">Admin email</label>
          <input id="email" name="email" type="email" [(ngModel)]="email" required placeholder="admin@example.com">
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" [(ngModel)]="password" required placeholder="Your password">
        </div>
        @if (error()) { <div class="error">{{ error() }}</div> }
        <button class="btn" type="submit" [disabled]="busy()" >
          {{ busy() ? 'Logging in...' : 'Log in to dashboard' }}
        </button>
      </form>
      <p class="help" style="margin-top:1rem;text-align:center">This space is for administrators. Members log in on the community website.</p>
      </div>
    </div>
  </main>
  `
})
export class Login {
  email = '';
  password = '';
  busy = signal(false);
  error = signal('');

  constructor(private api: Api, private router: Router) {
    if (this.api.isLoggedIn()) this.router.navigateByUrl('/dashboard');
  }

  submit() {
    this.error.set('');
    if (!this.email || !this.password) { this.error.set('Please enter your email and password.'); return; }
    this.busy.set(true);
    this.api.login(this.email, this.password).subscribe({
      next: () => { this.api.saveSession(this.email, this.password); this.busy.set(false); this.router.navigateByUrl('/dashboard'); },
      error: (err) => { this.error.set(errorText(err)); this.busy.set(false); }
    });
  }
}
