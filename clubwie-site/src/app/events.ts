import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Api, EventItem, errorText, feeLabel } from './api';
import { WinBar } from './winbar';

@Component({
  selector: 'app-events',
  imports: [DatePipe, RouterLink, WinBar],
  template: `
  <main class="page">
    <div class="wrap">
      <div class="section-head">
        <div>
          <h2>Events and workshops</h2>
          <p>Everything coming up. Once an event is over it moves to the actualities, where you can like it and leave a comment.</p>
        </div>
        <a routerLink="/actualities" class="btn ghost small">See past events</a>
      </div>

      @if (loading()) { <div class="notice">Loading events...</div> }
      @if (error()) { <div class="error">{{ error() }}</div> }
      @if (!loading() && !error() && upcoming().length === 0) {
        <div class="notice">No upcoming events right now. Check back soon.</div>
      }

      <div class="grid-2">
        @for (e of upcoming(); track e.id) {
          <article class="card window event-card">
            <win-bar [title]="(e.format || 'event') + '.exe'" />
            <div class="win-body">
              @if (e.posterImage) {
                <img class="event-poster" [src]="'data:image/*;base64,' + e.posterImage" [alt]="'Poster of ' + e.title">
              } @else {
                <div class="event-poster" aria-hidden="true">WIE</div>
              }
              <div class="event-body">
                <div class="event-date">{{ e.date | date:'EEEE, d MMMM y, HH:mm' }}</div>
                <h3>{{ e.title }}</h3>
                <div class="price-row">
                  <span class="tag" [class.free]="!e.fee" [class.fee]="!!e.fee">Fee: {{ fee(e.fee) }}</span>
                  @if (e.format) { <span class="tag">{{ e.format }}</span> }
                </div>
                <p>{{ e.description || 'No description provided.' }}</p>
                <ul class="meta-list">
                  @if (e.location) { <li><b>Where:</b> {{ e.location }}</li> }
                  <li><b>Registered:</b> {{ e.attendeeCount || 0 }}</li>
                  @if (e.registrationDeadline) { <li><b>Register before:</b> {{ e.registrationDeadline | date:'d MMM y, HH:mm' }}</li> }
                </ul>

                <div class="event-footer">
                  @if (isMine(e)) {
                    <span class="tag free">You are registered</span>
                    <button class="btn ghost small" type="button" (click)="unregister(e)" [disabled]="busyId() === e.id">Cancel registration</button>
                  } @else if (isClosed(e)) {
                    <span class="tag closed">Registration closed</span>
                  } @else if (api.loggedIn()) {
                    <button class="btn small" type="button" (click)="register(e)" [disabled]="busyId() === e.id">
                      {{ busyId() === e.id ? 'Registering...' : 'Register' }}
                    </button>
                  } @else {
                    <a class="btn small" routerLink="/login" [queryParams]="{returnUrl: '/events'}">Log in to register</a>
                    <a class="btn small ghost" routerLink="/join">Join us</a>
                  }
                </div>
                @if (msg()[e.id!]) {
                  <div [class]="msg()[e.id!].ok ? 'success' : 'error'" role="status">{{ msg()[e.id!].text }}</div>
                }
              </div>
            </div>
          </article>
        }
      </div>
    </div>
  </main>
  `
})
export class Events implements OnInit {
  events = signal<EventItem[]>([]);
  mine = signal<number[]>([]);
  loading = signal(true);
  error = signal('');
  busyId = signal<number | null>(null);
  msg = signal<Record<number, { ok: boolean; text: string }>>({});
  fee = feeLabel;

  constructor(public api: Api) {}

  ngOnInit() { this.load(); }

  upcoming() { return this.events().filter(e => new Date(e.date) >= new Date()); }
  isMine(e: EventItem) { return this.mine().includes(e.id!); }
  isClosed(e: EventItem) {
    const deadline = e.registrationDeadline || e.date;
    return deadline ? new Date(deadline) < new Date() : false;
  }

  load() {
    this.api.events().subscribe({
      next: list => { this.events.set(list); this.loading.set(false); },
      error: err => { this.error.set(errorText(err)); this.loading.set(false); }
    });
    if (this.api.loggedIn()) {
      this.api.myEvents().subscribe({
        next: list => this.mine.set(list.map(e => e.id!)),
        error: err => { if (err?.status === 401) this.api.logout(); }
      });
    }
  }

  register(e: EventItem) {
    this.busyId.set(e.id!);
    this.api.registerToEvent(e.id!).subscribe({
      next: () => { this.setMsg(e.id!, true, 'You are registered. See you there!'); this.busyId.set(null); this.load(); },
      error: err => { this.setMsg(e.id!, false, errorText(err)); this.busyId.set(null); }
    });
  }

  unregister(e: EventItem) {
    if (!confirm(`Cancel your registration for "${e.title}"?`)) return;
    this.busyId.set(e.id!);
    this.api.unregisterFromEvent(e.id!).subscribe({
      next: () => { this.setMsg(e.id!, true, 'Registration cancelled.'); this.busyId.set(null); this.load(); },
      error: err => { this.setMsg(e.id!, false, errorText(err)); this.busyId.set(null); }
    });
  }

  private setMsg(id: number, ok: boolean, text: string) {
    this.msg.set({ ...this.msg(), [id]: { ok, text } });
  }
}
