import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorText } from './api';
import { WinBar } from './winbar';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, WinBar],
  template: `
  <main class="page">
    <div class="wrap">
      <div class="section-head">
        <div>
          <h2>My profile</h2>
          <p>Update your details. Your role is set by the team and cannot be changed here.</p>
        </div>
      </div>

      <div class="split">
        <div class="window">
          <win-bar title="profile.ini" />
          <div class="win-body">
            <form class="form" (ngSubmit)="save()">
              <div class="form-row">
                <div class="field"><label for="p-prenom">First name</label><input id="p-prenom" name="prenom" [(ngModel)]="form.prenom" required></div>
                <div class="field"><label for="p-nom">Last name</label><input id="p-nom" name="nom" [(ngModel)]="form.nom" required></div>
              </div>
              <div class="field"><label for="p-email">Email</label><input id="p-email" name="email" type="email" [(ngModel)]="form.email" required></div>
              <div class="field"><label for="p-linkedin">LinkedIn</label><input id="p-linkedin" name="linkedin" [(ngModel)]="form.linkedin"></div>
              <div class="field">
                <label for="p-pass">New password (optional)</label>
                <input id="p-pass" name="password" type="password" autocomplete="new-password" [(ngModel)]="form.password" minlength="8" placeholder="Leave empty to keep your password">
              </div>
              @if (error()) { <div class="error" role="alert">{{ error() }}</div> }
              @if (success()) { <div class="success" role="status">{{ success() }}</div> }
              <div><button class="btn" type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Save changes' }}</button></div>
            </form>
          </div>
        </div>

        <div class="window">
          <win-bar title="account.txt" />
          <div class="win-body">
            <h3>Your account</h3>
            <p style="margin-top:.7rem"><span class="pill">{{ api.profile()?.role || 'MEMBER' }}</span></p>
            <p>Roles change each mandate year. If yours should be updated, ask the team.</p>
          </div>
        </div>
      </div>
    </div>
  </main>
  `
})
export class Profile implements OnInit {
  form: any = { nom: '', prenom: '', email: '', linkedin: '', password: '' };
  saving = signal(false);
  error = signal('');
  success = signal('');

  constructor(public api: Api) {}

  ngOnInit() {
    const fill = (p: any) => this.form = { nom: p.nom, prenom: p.prenom, email: p.email, linkedin: p.linkedin || '', password: '' };
    const cached = this.api.profile();
    if (cached) fill(cached);
    this.api.loadProfile().subscribe({
      next: p => { this.api.profile.set(p); fill(p); },
      error: err => { if (err?.status === 401) this.api.logout(); else this.error.set(errorText(err)); }
    });
  }

  save() {
    this.error.set(''); this.success.set('');
    if (this.api.isGoogleSession()
        && this.form.email.trim().toLowerCase() !== this.api.email().trim().toLowerCase()) {
      this.error.set('Google sign-in stays linked to your Google email. Keep that email here, or log out and use email/password login to change it.');
      return;
    }
    if (this.form.password && this.form.password.length < 8) { this.error.set('The password needs at least 8 characters.'); return; }
    this.saving.set(true);
    const body: any = { nom: this.form.nom, prenom: this.form.prenom, email: this.form.email, linkedin: this.form.linkedin };
    if (this.form.password) body.password = this.form.password;
    this.api.updateMe(body).subscribe({
      next: p => {
        this.api.refreshCredentials(p.email, this.form.password || undefined);
        this.api.profile.set(p);
        this.form.password = '';
        this.saving.set(false);
        this.success.set('Profile updated.');
      },
      error: err => { this.error.set(errorText(err)); this.saving.set(false); }
    });
  }
}
