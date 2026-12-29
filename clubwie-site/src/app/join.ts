import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Member, errorText } from './api';
import { WinBar } from './winbar';
import { GoogleButton } from './google-button';

@Component({
  selector: 'app-join',
  imports: [FormsModule, RouterLink, WinBar, GoogleButton],
  template: `
  <main class="auth-wrap">
    <div class="window auth-card">
      <win-bar title="join_us.exe" />
      <div class="win-body">
        <div class="top-icon"><img src="ieee-wie-logo.png" alt="WIE logo"></div>
        <h1>Join us</h1>
        <p class="sub">Create your account to register for events, like and comment on the actualities.</p>

        @if (done()) {
          <div class="success" role="status" style="margin-bottom:1rem">Welcome to the community! You are now logged in.</div>
          <div style="display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center">
            <a routerLink="/events" class="btn">Browse events</a>
            <a routerLink="/" class="btn ghost">Go to home</a>
          </div>
        } @else {
          <form class="form" (ngSubmit)="submit()">
            <div class="form-row">
              <div class="field">
                <label for="prenom">First name</label>
                <input id="prenom" name="prenom" autocomplete="given-name" [(ngModel)]="form.prenom" required>
              </div>
              <div class="field">
                <label for="nom">Last name</label>
                <input id="nom" name="nom" autocomplete="family-name" [(ngModel)]="form.nom" required>
              </div>
            </div>
            <div class="field">
              <label for="email">Email</label>
              <input id="email" name="email" type="email" autocomplete="email" [(ngModel)]="form.email" required placeholder="you@example.com">
            </div>
            <div class="field">
              <label for="linkedin">LinkedIn (optional)</label>
              <input id="linkedin" name="linkedin" [(ngModel)]="form.linkedin" placeholder="https://linkedin.com/in/...">
            </div>
            <div class="field">
              <label for="password">Password</label>
              <input id="password" name="password" type="password" autocomplete="new-password" [(ngModel)]="form.password" required minlength="8" placeholder="At least 8 characters">
            </div>
            <button class="btn" type="submit" [disabled]="busy()">{{ busy() ? 'Creating your account...' : 'Create my account' }}</button>
            <p class="help" style="text-align:center">Already a member? <a routerLink="/login">Log in</a>.</p>
          </form>

          <div class="oauth-divider"><span>or join with</span></div>
          <google-button text="signup_with" (credential)="googleLogin($event)" />
        }

        @if (error()) { <div class="error" role="alert" style="margin-top:.8rem">{{ error() }}</div> }
      </div>
    </div>
  </main>
  `
})
export class Join {
  form: Member = { nom: '', prenom: '', email: '', password: '', linkedin: '' };
  busy = signal(false);
  done = signal(false);
  error = signal('');

  constructor(private api: Api) {}

  submit() {
    this.error.set('');
    if (!this.form.nom || !this.form.prenom || !this.form.email || !this.form.password) {
      this.error.set('Fill in all the required fields.'); return;
    }
    if (this.form.password.length < 8) { this.error.set('The password needs at least 8 characters.'); return; }
    this.busy.set(true);
    const email = this.form.email.trim().toLowerCase();
    const password = this.form.password;
    this.api.join({ ...this.form, email }).subscribe({
      next: () => {
        // Log the new member in straight away so they can use the whole site.
        this.api.login(email, password).subscribe({
          next: profile => { this.api.saveSession(email, password, profile); this.done.set(true); this.busy.set(false); },
          error: () => { this.done.set(true); this.busy.set(false); }
        });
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
        this.done.set(true);
        this.busy.set(false);
      },
      error: err => { this.error.set(errorText(err)); this.busy.set(false); }
    });
  }
}
