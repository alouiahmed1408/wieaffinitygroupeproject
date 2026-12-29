import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Api, EventItem, errorText, feeLabel } from './api';
import { WinBar } from './winbar';

@Component({
  selector: 'app-my-events',
  imports: [DatePipe, RouterLink, WinBar],
  template: `
  <main class="page">
    <div class="wrap">
      <div class="section-head">
        <div>
          <h2>My events</h2>
          <p>Everything you signed up for.</p>
        </div>
        <a routerLink="/events" class="btn ghost small">Browse events</a>
      </div>

      @if (error()) { <div class="error" role="alert" style="margin-bottom:1rem">{{ error() }}</div> }
      @if (!loading() && upcoming().length === 0 && past().length === 0) {
        <div class="notice">You have not registered for any event yet.</div>
      }

      @if (upcoming().length > 0) {
        <h3 style="margin:.4rem 0 .8rem">Coming up</h3>
        <div class="grid-2" style="align-items:start">
          @for (e of upcoming(); track e.id) {
            <article class="card window">
              <win-bar [title]="(e.format || 'event') + '.exe'" />
              <div class="win-body">
                <div class="event-date">{{ e.date | date:'EEEE, d MMMM y, HH:mm' }}</div>
                <h3>{{ e.title }}</h3>
                <p class="meta">
                  @if (e.location) { <span>{{ e.location }}</span> }
                  <span>Fee: {{ fee(e.fee) }}</span>
                </p>
                <div style="margin-top:.8rem">
                  <button class="btn danger small" type="button" (click)="cancel(e)">Cancel registration</button>
                </div>
              </div>
            </article>
          }
        </div>
      }

      @if (past().length > 0) {
        <h3 style="margin:1.4rem 0 .8rem">Already happened</h3>
        <div class="grid-2" style="align-items:start">
          @for (e of past(); track e.id) {
            <article class="card window">
              <win-bar [title]="(e.format || 'event') + '.exe'" />
              <div class="win-body">
                <div class="event-date">{{ e.date | date:'d MMMM y' }}</div>
                <h3>{{ e.title }}</h3>
                <p class="meta">Find it in the <a routerLink="/actualities">actualities</a>.</p>
              </div>
            </article>
          }
        </div>
      }
    </div>
  </main>
  `
})
export class MyEvents implements OnInit {
  mine = signal<EventItem[]>([]);
  loading = signal(true);
  error = signal('');
  fee = feeLabel;

  constructor(private api: Api) {}

  upcoming() { return this.mine().filter(e => new Date(e.date) >= new Date()); }
  past() { return this.mine().filter(e => new Date(e.date) < new Date()); }

  ngOnInit() { this.load(); }

  load() {
    this.api.myEvents().subscribe({
      next: list => { this.mine.set(list); this.loading.set(false); },
      error: err => {
        if (err?.status === 401) this.api.logout();
        this.error.set(errorText(err)); this.loading.set(false);
      }
    });
  }

  cancel(e: EventItem) {
    if (!confirm(`Cancel your registration for "${e.title}"?`)) return;
    this.api.unregisterFromEvent(e.id!).subscribe({
      next: () => this.load(),
      error: err => this.error.set(errorText(err))
    });
  }
}
