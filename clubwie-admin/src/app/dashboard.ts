import { Component, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Api, EventItem, Member, AdminUser, Actuality, ActualityComment, errorText } from './api';
import { WinBar } from './winbar';

type Tab = 'overview' | 'events' | 'actualities' | 'members' | 'admins';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, DatePipe, WinBar],
  template: `
  <div class="window app-window">
  <win-bar title="IEEE WIE admin - Paint" />
  <div class="layout">
    <aside class="side">
      <div class="side-brand">
        <img src="ieee-wie-logo.png" alt="WIE logo">
        <div><b>WIE Admin</b><span>Dashboard</span></div>
      </div>
      <nav class="side-nav">
        <button [class.active]="tab()==='overview'" (click)="tab.set('overview')">Overview</button>
        <button [class.active]="tab()==='events'" (click)="tab.set('events')">Events</button>
        <button [class.active]="tab()==='actualities'" (click)="tab.set('actualities')">Actualities</button>
        <button [class.active]="tab()==='members'" (click)="tab.set('members')">Members</button>
        <button [class.active]="tab()==='admins'" (click)="tab.set('admins')">Admins</button>
      </nav>
      <div class="side-user">
        <div class="k">Logged in as</div>
        <div class="v">{{ api.adminEmail() }}</div>
        <button class="btn ghost small" style="margin-top:.8rem;width:100%" (click)="logout()">Log out</button>
      </div>
    </aside>

    <main class="main">
      @if (error()) { <div class="error" style="margin-bottom:1rem">{{ error() }}</div> }
      @if (success()) { <div class="success" style="margin-bottom:1rem">{{ success() }}</div> }

      @if (tab() === 'overview') {
        <h1 class="page-title">Overview</h1>
        <p class="page-sub">Welcome to the IEEE WIE community admin dashboard. Manage events, actualities, members, and admin accounts.</p>
        <div class="stats">
          <div class="stat"><div class="label">Members</div><div class="value">{{ members().length }}</div></div>
          <div class="stat"><div class="label">Events</div><div class="value">{{ events().length }}</div></div>
          <div class="stat"><div class="label">Actualities</div><div class="value">{{ actualities().length }}</div></div>
          <div class="stat"><div class="label">Admins</div><div class="value">{{ admins().length }}</div></div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <h3 style="margin-top:0">Quick notes</h3>
            <div class="notice">
              <p style="margin:0 0 .6rem"><strong>Roles change every year.</strong> Use the Members tab to update each member's role (President, Vice President, Secretary, Treasurer, Board, Member).</p>
              <p style="margin:0 0 .6rem">Use Actualities to publish news. Events that have ended are added to the actualities automatically, and members can like and comment on them.</p>
              <p style="margin:0">Admin accounts have full access. There is only one admin level.</p>
            </div>
          </div>
          <div class="panel">
            <h3 style="margin-top:0">Recent events</h3>
            @if (events().length === 0) { <p class="meta">No events yet.</p> }
            @for (e of events().slice(0,4); track e.id) {
              <div style="display:flex;justify-content:space-between;gap:.8rem;padding:.7rem 0;border-bottom:1px dashed #efe2f2">
                <div><strong style="color:var(--purple-dark)">{{ e.title }}</strong><div class="meta">{{ e.date | date:'d MMM y, HH:mm' }}</div></div>
                <span class="pill">{{ e.attendeeCount || 0 }} registered, {{ feeText(e) }}</span>
              </div>
            }
          </div>
        </div>
      }

      @if (tab() === 'events') {
        <div class="toolbar">
          <div><h1 class="page-title">Events</h1><p class="page-sub" style="margin-bottom:0">Create, edit and manage community events, including their fee.</p></div>
          <button class="btn small" (click)="newEvent()">+ New event</button>
        </div>

        @if (showEventForm()) {
          <div class="panel" style="margin-bottom:1.2rem">
            <h3 style="margin-top:0">{{ editingEventId() ? 'Edit event' : 'Create event' }}</h3>
            <form class="form" (ngSubmit)="saveEvent()">
              <div class="form-row">
                <div class="field"><label>Title *</label><input name="title" [(ngModel)]="eventForm.title" required></div>
                <div class="field"><label>Format</label><input name="format" [(ngModel)]="eventForm.format" placeholder="Workshop, Talk, Competition..."></div>
              </div>
              <div class="field"><label>Description</label><textarea name="description" [(ngModel)]="eventForm.description"></textarea></div>
              <div class="form-row">
                <div class="field"><label>Date & time *</label><input name="date" type="datetime-local" [(ngModel)]="eventForm.date" required></div>
                <div class="field"><label>Registration deadline</label><input name="deadline" type="datetime-local" [(ngModel)]="eventForm.registrationDeadline"></div>
              </div>
              <div class="form-row">
                <div class="field"><label>Location</label><input name="location" [(ngModel)]="eventForm.location" placeholder="FSB / Online / ..."></div>
                <div class="field"><label>Fee in TND (0 or empty = free)</label><input name="fee" type="number" min="0" step="0.5" [(ngModel)]="eventForm.fee" placeholder="0"></div>
              </div>
              <div class="field"><label>Poster image (optional)</label><input name="poster" type="file" accept="image/*" (change)="onEventImage($event)"></div>
              <div style="display:flex;gap:.6rem;flex-wrap:wrap">
                <button class="btn small" type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : (editingEventId() ? 'Update event' : 'Create event') }}</button>
                <button class="btn ghost small" type="button" (click)="cancelEvent()">Cancel</button>
              </div>
            </form>
          </div>
        }

        <div class="table-wrap">
          <table>
            <thead><tr><th>Title</th><th>Date</th><th>Fee</th><th>Status</th><th>Location</th><th>Registered</th><th>Actions</th></tr></thead>
            <tbody>
              @for (e of events(); track e.id) {
                <tr>
                  <td><strong>{{ e.title }}</strong><div class="meta">{{ e.format || 'Event' }}</div></td>
                  <td>{{ e.date | date:'d MMM y, HH:mm' }}</td>
                  <td>{{ feeText(e) }}</td>
                  <td>@if (isPast(e)) { <span class="tag closed">Closed, in actualities</span> } @else { <span class="tag free">Upcoming</span> }</td>
                  <td>{{ e.location || '—' }}</td>
                  <td>{{ e.attendeeCount || 0 }}</td>
                  <td class="actions">
                    <button class="btn ghost small" (click)="editEvent(e)">Edit</button>
                    <button class="btn soft small" (click)="viewAttendees(e)">Attendees</button>
                    <button class="btn danger small" (click)="deleteEvent(e)">Delete</button>
                  </td>
                </tr>
              }
              @if (events().length === 0) { <tr><td colspan="7" class="empty">No events yet.</td></tr> }
            </tbody>
          </table>
        </div>

        @if (selectedEvent()) {
          <div class="panel" style="margin-top:1rem">
            <div class="toolbar" style="margin-bottom:.5rem">
              <h3 style="margin:0">Attendees — {{ selectedEvent()!.title }}</h3>
              <button class="btn ghost small" (click)="selectedEvent.set(null)">Close</button>
            </div>
            @if (attendees().length === 0) { <p class="meta">No attendees registered yet.</p> }
            @for (a of attendees(); track a.email) {
              <div style="display:flex;justify-content:space-between;gap:1rem;padding:.7rem 0;border-bottom:1px dashed #efe2f2;align-items:center;flex-wrap:wrap">
                <div><strong>{{ a.prenom }} {{ a.nom }}</strong><div class="meta">{{ a.email }}</div></div>
                <button class="btn danger small" (click)="unregisterAttendee(a.email)">Remove</button>
              </div>
            }
          </div>
        }
      }

      @if (tab() === 'actualities') {
        <div class="toolbar">
          <div><h1 class="page-title">Actualities</h1><p class="page-sub" style="margin-bottom:0">Publish news and highlights. Moderate the comments members leave.</p></div>
          <button class="btn small" (click)="newActuality()">+ New actuality</button>
        </div>

        @if (showActForm()) {
          <div class="panel" style="margin-bottom:1.2rem">
            <h3 style="margin-top:0">{{ editingActId() ? 'Edit actuality' : 'Create actuality' }}</h3>
            <form class="form" (ngSubmit)="saveActuality()">
              <div class="form-row">
                <div class="field"><label>Title *</label><input name="atitle" [(ngModel)]="actForm.title" required></div>
                <div class="field"><label>Category</label><input name="acat" [(ngModel)]="actForm.category" placeholder="News, Achievement, Announcement..."></div>
              </div>
              <div class="field"><label>Content</label><textarea name="acontent" [(ngModel)]="actForm.content" style="min-height:160px"></textarea></div>
              <div class="form-row">
                <div class="field"><label>Published at</label><input name="apub" type="datetime-local" [(ngModel)]="actForm.publishedAt"></div>
                <div class="field"><label>Image (optional)</label><input type="file" accept="image/*" (change)="onActImage($event)"></div>
              </div>
              <div style="display:flex;gap:.6rem;flex-wrap:wrap">
                <button class="btn small" type="submit" [disabled]="saving()">{{ saving() ? 'Saving...' : (editingActId() ? 'Update actuality' : 'Publish actuality') }}</button>
                <button class="btn ghost small" type="button" (click)="cancelAct()">Cancel</button>
              </div>
            </form>
          </div>
        }

        <div class="grid-2">
          @for (a of actualities(); track a.id) {
            <article class="card">
              <div style="display:flex;justify-content:space-between;gap:.8rem;align-items:flex-start">
                <div>
                  @if (a.sourceEventId) { <span class="tag closed">From a closed event</span> } @else if (a.category) { <span class="tag">{{ a.category }}</span> }
                  <h3 style="margin:.6rem 0 .3rem">{{ a.title }}</h3>
                  <div class="meta">{{ a.publishedAt | date:'d MMM y, HH:mm' }} <span>{{ a.likeCount || 0 }} likes</span> <span>{{ a.commentCount || 0 }} comments</span></div>
                </div>
              </div>
              <p style="margin-top:.8rem">{{ (a.content || '').slice(0, 180) }}{{ (a.content || '').length > 180 ? '…' : '' }}</p>
              <div class="actions" style="margin-top:1rem">
                <button class="btn ghost small" (click)="editAct(a)">Edit</button>
                <button class="btn soft small" (click)="toggleComments(a)">{{ openComments() === a.id ? 'Hide comments' : 'Comments' }}</button>
                <button class="btn danger small" (click)="deleteAct(a)">Delete</button>
              </div>
              @if (openComments() === a.id) {
                <div style="margin-top:.9rem;display:grid;gap:.5rem">
                  @if (commentList().length === 0) { <p class="meta">No comments on this actuality.</p> }
                  @for (c of commentList(); track c.id) {
                    <div class="comment">
                      <div class="comment-head"><b>{{ c.authorName }}</b><span class="meta">{{ c.createdAt | date:'d MMM y, HH:mm' }}</span></div>
                      <p>{{ c.content }}</p>
                      <button class="link-btn" type="button" (click)="removeComment(a, c)">Delete comment</button>
                    </div>
                  }
                </div>
              }
            </article>
          }
          @if (actualities().length === 0) { <div class="notice">No actualities yet.</div> }
        </div>
      }

      @if (tab() === 'members') {
        <div class="toolbar">
          <div><h1 class="page-title">Members</h1><p class="page-sub" style="margin-bottom:0">View members and update their team role. Roles change by mandate year.</p></div>
        </div>
        <div class="notice" style="margin-bottom:1rem">Tip: when the team changes, update roles here. The "Team" page explains the roles; member profiles show their own role.</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>LinkedIn</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody>
              @for (m of members(); track m.email) {
                <tr>
                  <td><strong>{{ m.prenom }} {{ m.nom }}</strong></td>
                  <td>{{ m.email }}</td>
                  <td>@if (m.linkedin) { <a [href]="m.linkedin" target="_blank" style="color:var(--purple);font-weight:700">Profile</a> } @else { <span class="meta">—</span> }</td>
                  <td>
                    <select [ngModel]="m.role || 'MEMBER'" (ngModelChange)="changeRole(m, $event)" style="padding:.55rem .7rem;border-radius:.7rem;border:2px solid #e6d8ec;background:#fffafc">
                      @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
                    </select>
                  </td>
                  <td class="actions">
                    <button class="btn danger small" (click)="deleteMember(m)">Delete</button>
                  </td>
                </tr>
              }
              @if (members().length === 0) { <tr><td colspan="5" class="empty">No members yet.</td></tr> }
            </tbody>
          </table>
        </div>
      }

      @if (tab() === 'admins') {
        <div class="toolbar">
          <div><h1 class="page-title">Admins</h1><p class="page-sub" style="margin-bottom:0">Manage admin accounts. There is only one admin level.</p></div>
        </div>

        <div class="split">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Actions</th></tr></thead>
              <tbody>
                @for (a of admins(); track a.email) {
                  <tr>
                    <td><strong>{{ a.prenom }} {{ a.nom }}</strong></td>
                    <td>{{ a.email }}</td>
                    <td class="actions">
                      <button class="btn danger small" (click)="deleteAdmin(a)" [disabled]="a.email === api.adminEmail()">Delete</button>
                    </td>
                  </tr>
                }
                @if (admins().length === 0) { <tr><td colspan="3" class="empty">No admins found.</td></tr> }
              </tbody>
            </table>
          </div>

          <div class="panel">
            <h3 style="margin-top:0">Add admin</h3>
            <form class="form" (ngSubmit)="addAdmin()">
              <div class="field"><label>First name</label><input name="anom" [(ngModel)]="newAdmin.prenom"></div>
              <div class="field"><label>Last name</label><input name="aprenom" [(ngModel)]="newAdmin.nom"></div>
              <div class="field"><label>Email *</label><input name="aemail" type="email" [(ngModel)]="newAdmin.email" required></div>
              <div class="field"><label>Password * (min 8 chars)</label><input name="apass" type="password" [(ngModel)]="newAdmin.password" required minlength="8"></div>
              <button class="btn small" type="submit" [disabled]="saving()">Add admin</button>
            </form>
          </div>
        </div>
      }
    </main>
  </div>
  </div>
  `
})
export class Dashboard implements OnInit {
  tab = signal<Tab>('overview');
  error = signal('');
  success = signal('');
  saving = signal(false);

  events = signal<EventItem[]>([]);
  members = signal<Member[]>([]);
  admins = signal<AdminUser[]>([]);
  actualities = signal<Actuality[]>([]);
  attendees = signal<Member[]>([]);
  selectedEvent = signal<EventItem | null>(null);

  showEventForm = signal(false);
  editingEventId = signal<number | null>(null);
  eventForm: any = this.emptyEvent();

  openComments = signal<number | null>(null);
  commentList = signal<ActualityComment[]>([]);
  showActForm = signal(false);
  editingActId = signal<number | null>(null);
  actForm: any = this.emptyAct();

  newAdmin: AdminUser = { nom: '', prenom: '', email: '', password: '' };
  roles = ['MEMBER', 'BOARD', 'PRESIDENT', 'VICE PRESIDENT', 'SECRETARY', 'TREASURER'];

  constructor(public api: Api, private router: Router) {}

  ngOnInit() {
    if (!this.api.isLoggedIn()) { this.router.navigateByUrl('/'); return; }
    this.reloadAll();
  }

  logout() { this.api.logout(); this.router.navigateByUrl('/'); }

  reloadAll() {
    this.loadEvents(); this.loadMembers(); this.loadAdmins(); this.loadActualities();
  }

  private toastOk(msg: string) { this.success.set(msg); this.error.set(''); setTimeout(() => this.success.set(''), 3500); }
  private toastErr(err: any) { this.error.set(errorText(err)); this.success.set(''); if (err?.status === 401) this.logout(); }

  loadEvents() { this.api.events().subscribe({ next: v => this.events.set(v), error: e => this.toastErr(e) }); }
  loadMembers() { this.api.members().subscribe({ next: v => this.members.set(v), error: e => this.toastErr(e) }); }
  loadAdmins() { this.api.admins().subscribe({ next: v => this.admins.set(v), error: e => this.toastErr(e) }); }
  loadActualities() { this.api.actualities().subscribe({ next: v => this.actualities.set(v), error: e => this.toastErr(e) }); }

  // Events
  emptyEvent() { return { title: '', description: '', date: '', registrationDeadline: '', location: '', format: '', fee: null, posterImage: null }; }
  newEvent() { this.eventForm = this.emptyEvent(); this.editingEventId.set(null); this.showEventForm.set(true); }
  editEvent(e: EventItem) {
    this.eventForm = { title: e.title, description: e.description || '', date: (e.date || '').slice(0,16), registrationDeadline: (e.registrationDeadline || '').slice(0,16), location: e.location || '', format: e.format || '', fee: e.fee ?? null, posterImage: null };
    this.editingEventId.set(e.id!); this.showEventForm.set(true);
  }
  cancelEvent() { this.showEventForm.set(false); this.editingEventId.set(null); }
  onEventImage(ev: any) {
    const file = ev.target?.files?.[0]; if (!file) return;
    const r = new FileReader(); r.onload = () => { const s = String(r.result); this.eventForm.posterImage = s.split(',')[1] || s; }; r.readAsDataURL(file);
  }
  saveEvent() {
    this.saving.set(true);
    const payload = { ...this.eventForm };
    if (!payload.registrationDeadline) payload.registrationDeadline = null;
    if (payload.fee === '' || payload.fee === undefined) payload.fee = null;
    if (!payload.posterImage) delete payload.posterImage;
    const req = this.editingEventId() ? this.api.updateEvent(this.editingEventId()!, payload) : this.api.createEvent(payload);
    req.subscribe({
      next: () => { this.toastOk('Event saved.'); this.saving.set(false); this.showEventForm.set(false); this.editingEventId.set(null); this.loadEvents(); },
      error: e => { this.toastErr(e); this.saving.set(false); }
    });
  }
  deleteEvent(e: EventItem) {
    if (!confirm(`Delete event "${e.title}"?`)) return;
    this.api.deleteEvent(e.id!).subscribe({ next: () => { this.toastOk('Event deleted.'); this.loadEvents(); }, error: e => this.toastErr(e) });
  }
  isPast(e: EventItem) { return new Date(e.date) < new Date(); }
  feeText(e: EventItem) { return !e.fee || e.fee <= 0 ? 'Free' : `${e.fee} TND`; }
  viewAttendees(e: EventItem) {
    this.selectedEvent.set(e);
    this.api.attendees(e.id!).subscribe({ next: v => this.attendees.set(v), error: err => this.toastErr(err) });
  }
  unregisterAttendee(email: string) {
    const e = this.selectedEvent(); if (!e) return;
    if (!confirm(`Remove ${email} from this event?`)) return;
    this.api.unregister(e.id!, email).subscribe({ next: () => { this.toastOk('Attendee removed.'); this.viewAttendees(e); this.loadEvents(); }, error: err => this.toastErr(err) });
  }

  // Actualities
  emptyAct() { return { title: '', content: '', category: '', publishedAt: '', image: null }; }
  newActuality() { this.actForm = this.emptyAct(); this.editingActId.set(null); this.showActForm.set(true); }
  editAct(a: Actuality) {
    this.actForm = { title: a.title, content: a.content || '', category: a.category || '', publishedAt: (a.publishedAt || '').slice(0,16), image: null };
    this.editingActId.set(a.id!); this.showActForm.set(true);
  }
  cancelAct() { this.showActForm.set(false); this.editingActId.set(null); }
  onActImage(ev: any) {
    const file = ev.target?.files?.[0]; if (!file) return;
    const r = new FileReader(); r.onload = () => { const s = String(r.result); this.actForm.image = s.split(',')[1] || s; }; r.readAsDataURL(file);
  }
  saveActuality() {
    this.saving.set(true);
    const payload: any = { ...this.actForm };
    if (!payload.publishedAt) payload.publishedAt = null;
    if (!payload.image) delete payload.image;
    const req = this.editingActId() ? this.api.updateActuality(this.editingActId()!, payload) : this.api.createActuality(payload);
    req.subscribe({
      next: () => { this.toastOk('Actuality saved.'); this.saving.set(false); this.showActForm.set(false); this.editingActId.set(null); this.loadActualities(); },
      error: e => { this.toastErr(e); this.saving.set(false); }
    });
  }
  toggleComments(a: Actuality) {
    if (this.openComments() === a.id) { this.openComments.set(null); return; }
    this.openComments.set(a.id!);
    this.commentList.set([]);
    this.api.comments(a.id!).subscribe({ next: v => this.commentList.set(v), error: e => this.toastErr(e) });
  }
  removeComment(a: Actuality, c: ActualityComment) {
    if (!confirm(`Delete the comment by ${c.authorName}?`)) return;
    this.api.deleteComment(a.id!, c.id).subscribe({
      next: () => { this.toastOk('Comment deleted.'); this.toggleCommentsReload(a); this.loadActualities(); },
      error: e => this.toastErr(e)
    });
  }
  private toggleCommentsReload(a: Actuality) { this.api.comments(a.id!).subscribe({ next: v => this.commentList.set(v) }); }
  deleteAct(a: Actuality) {
    if (!confirm(`Delete actuality "${a.title}"?`)) return;
    this.api.deleteActuality(a.id!).subscribe({ next: () => { this.toastOk('Actuality deleted.'); this.loadActualities(); }, error: e => this.toastErr(e) });
  }

  // Members
  changeRole(m: Member, role: string) {
    this.api.updateMember(m.email, { role }).subscribe({ next: () => { this.toastOk(`Role updated for ${m.prenom} ${m.nom}.`); this.loadMembers(); }, error: e => this.toastErr(e) });
  }
  deleteMember(m: Member) {
    if (!confirm(`Delete member ${m.prenom} ${m.nom} (${m.email})? This cannot be undone.`)) return;
    this.api.deleteMember(m.email).subscribe({ next: () => { this.toastOk('Member deleted.'); this.loadMembers(); }, error: e => this.toastErr(e) });
  }

  // Admins
  addAdmin() {
    this.error.set('');
    if (!this.newAdmin.email || !this.newAdmin.password || this.newAdmin.password.length < 8) {
      this.error.set('Admin email and a password of at least 8 characters are required.'); return;
    }
    this.saving.set(true);
    this.api.addAdmin({ ...this.newAdmin, email: this.newAdmin.email.trim().toLowerCase() }).subscribe({
      next: () => { this.toastOk('Admin added.'); this.newAdmin = { nom:'', prenom:'', email:'', password:'' }; this.saving.set(false); this.loadAdmins(); },
      error: e => { this.toastErr(e); this.saving.set(false); }
    });
  }
  deleteAdmin(a: AdminUser) {
    if (a.email === this.api.adminEmail()) { this.error.set('You cannot delete your own admin account.'); return; }
    if (!confirm(`Delete admin ${a.email}?`)) return;
    this.api.deleteAdmin(a.email).subscribe({ next: () => { this.toastOk('Admin deleted.'); this.loadAdmins(); }, error: e => this.toastErr(e) });
  }
}
