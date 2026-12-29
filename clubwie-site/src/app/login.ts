import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, errorText } from './api';
import { WinBar } from './winbar';
import { GoogleButton } from './google-button';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, WinBar, GoogleButton],
  template: `
  <main class="auth-wrap">
    <div class="window auth-card">
      <win-bar title="log_in.exe" />
      <div class="win-body">
        <div class="top-icon"><img src="ieee-wie-logo.png" alt="WIE logo"></div>
        <h1>Welcome back</h1>
        <p class="sub">Log in with your email and password, or continue with Google.</p>

        <form class="form" (ngSubmit)="submit()">
          <div class="field">
            <label for="email">Email</label>
            <input id="email" name="email" type="email" autocomplete="username" [(ngModel)]="email" required placeholder="you@example.com">
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" autocomplete="current-password" [(ngModel)]="password" required placeholder="Your password">
          </div>
          <button class="btn" type="submit" [disabled]="busy()">{{ busy() ? 'Logging in...' : 'Log in' }}</button>
        </form>

        <div class="oauth-divider"><span>or continue with</span></div>
        <google-button (credential)="googleLogin($event)" />

        @if (error()) { <div class="error" role="alert" style="margin-top:.8rem">{{ error() }}</div> }
        <p class="help" style="text-align:center;margin-top:1rem">Not a member yet? <a routerLink="/join">Join us</a>.</p>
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

  constructor(private api: Api, private router: Router, private route: ActivatedRoute) {
    if (this.api.isLoggedIn()) this.router.navigateByUrl('/');
  }

  submit() {
    this.error.set('');
    if (!this.email || !this.password) { this.error.set('Enter your email and password.'); return; }
    this.busy.set(true);
    this.api.login(this.email, this.password).subscribe({
      next: profile => {
        this.api.saveSession(this.email, this.password, profile);
        this.busy.set(false);
        this.goBack();
      },
      error: err => { this.error.set(errorText(err)); this.busy.set(false); }
    });
  }

  googleLogin(idToken: string) {
    this.error.set('');
    this.busy.set(true);
    this.api.googleLogin(idToken).subscribe({
      next: profile => {
        this.api.saveGoogleSession(idToken, profile);
        this.busy.set(false);
        this.goBack();
      },
      error: err => { this.error.set(errorText(err)); this.busy.set(false); }
    });
  }

  private goBack() {
    const back = this.route.snapshot.queryParamMap.get('returnUrl');
    this.router.navigateByUrl(back && back.startsWith('/') ? back : '/');
  }
}
