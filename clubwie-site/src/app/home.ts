import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Api, EventItem, Actuality, feeLabel } from './api';
import { WinBar } from './winbar';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe, WinBar],
  template: `
  <main>
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1>Building a future where every woman leads in tech.</h1>
          <p class="lead">IEEE Women in Engineering at the Faculty of Sciences of Bizerte is a community of curious minds, bold builders and future leaders. We learn together, create together and make space for every voice.</p>
          <div class="hero-actions">
            @if (api.loggedIn()) {
              <a routerLink="/events" class="btn">See upcoming events</a>
              <a routerLink="/actualities" class="btn ghost">Read the actualities</a>
            } @else {
              <a routerLink="/join" class="btn">Join us</a>
              <a routerLink="/events" class="btn ghost">See events</a>
              <a routerLink="/login" class="btn soft">Log in</a>
            }
          </div>
          <div class="chips">
            <span class="sticker">Safe and supportive</span>
            <span class="sticker">Tech and innovation</span>
            <span class="sticker">Leadership</span>
          </div>
        </div>

        <div class="window" aria-label="IEEE WIE logo on a drawing canvas">
          <win-bar title="welcome - Paint" />
          <div class="paint-body">
            <div class="toolbox" aria-hidden="true">
              <span class="tool"><svg viewBox="0 0 16 16"><path d="M2 14L14 2" /></svg></span>
              <span class="tool on"><svg viewBox="0 0 16 16"><path d="M2 14l1-4 8-8 3 3-8 8z" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="9" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><ellipse cx="8" cy="8" rx="6" ry="4.5" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><path d="M2 11c3-9 5 5 8-3s3 0 4-2" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><path d="M3 13l5-10 5 10z" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><path d="M3 3h10M8 3v10" /></svg></span>
              <span class="tool"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2" /><path d="M8 2v2M8 12v2M2 8h2M12 8h2" /></svg></span>
            </div>
            <div class="canvas"><img src="ieee-wie-logo.png" alt="IEEE WIE logo"></div>
          </div>
          <div class="palette" aria-hidden="true">
            <span class="active-colors"><i></i><i></i></span>
            <span class="swatches">
              @for (c of swatches; track $index) { <i [style.background]="c"></i> }
            </span>
          </div>
          <div class="statusbar"><span>You belong here.</span><span>WIE FSB</span></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <h2>More than a student group. A community to grow in.</h2>
            <p>We create opportunities to learn, lead and connect through workshops, projects and real community moments.</p>
          </div>
        </div>
        <div class="grid-3">
          <article class="card window">
            <win-bar title="mission.txt" />
            <div class="win-body"><h3>Our mission</h3><p>Inspire, engage and advance women in engineering and technology while building confidence and real skills.</p></div>
          </article>
          <article class="card window">
            <win-bar title="community.txt" />
            <div class="win-body"><h3>Our community</h3><p>A warm, supportive network where every idea matters and every member can find their place.</p></div>
          </article>
          <article class="card window">
            <win-bar title="impact.txt" />
            <div class="win-body"><h3>Our impact</h3><p>Workshops, events, projects and initiatives that turn curiosity into action and ambition into impact.</p></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <h2>Upcoming events</h2>
            <p>Workshops, talks and moments to learn and connect.</p>
          </div>
          <a routerLink="/events" class="btn ghost small">All events</a>
        </div>
        @if (loadingEvents()) { <div class="notice">Loading events...</div> }
        @if (eventsError()) { <div class="error">{{ eventsError() }}</div> }
        @if (!loadingEvents() && !eventsError() && upcoming().length === 0) {
          <div class="notice">No events scheduled yet. Follow the actualities for updates.</div>
        }
        <div class="grid-3">
          @for (e of upcoming().slice(0,3); track e.id) {
            <article class="card window event-card">
              <win-bar [title]="(e.format || 'event') + '.exe'" />
              <div class="win-body">
                @if (e.posterImage) {
                  <img class="event-poster" [src]="'data:image/*;base64,' + e.posterImage" [alt]="'Poster of ' + e.title">
                } @else {
                  <div class="event-poster" aria-hidden="true">WIE</div>
                }
                <div class="event-body">
                  <div class="event-date">{{ e.date | date:'EEE, d MMM y, HH:mm' }}</div>
                  <h3>{{ e.title }}</h3>
                  <p>{{ (e.description || 'Join us for this WIE moment.').slice(0, 120) }}</p>
                  <div class="price-row">
                    <span class="tag" [class.free]="!e.fee" [class.fee]="!!e.fee">{{ fee(e.fee) }}</span>
                    @if (e.location) { <span class="meta">{{ e.location }}</span> }
                  </div>
                  <div class="event-footer"><a routerLink="/events" class="btn small soft">View and register</a></div>
                </div>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <h2>News and highlights</h2>
            <p>What we have been up to, including the events that just ended.</p>
          </div>
          <a routerLink="/actualities" class="btn ghost small">All actualities</a>
        </div>
        @if (!loadingNews() && actualities().length === 0) {
          <div class="notice">No actualities published yet.</div>
        }
        <div class="grid-3">
          @for (a of actualities().slice(0,3); track a.id) {
            <article class="card window">
              <win-bar [title]="(a.category || 'actuality') + '.log'" />
              <div class="win-body">
                <h3>{{ a.title }}</h3>
                <p>{{ (a.content || '').slice(0, 140) }}{{ (a.content || '').length > 140 ? '...' : '' }}</p>
                <p class="meta" style="margin-top:.7rem">
                  @if (a.publishedAt) { <span>{{ a.publishedAt | date:'d MMM y' }}</span> }
                  <span>{{ a.likeCount || 0 }} likes</span>
                  <span>{{ a.commentCount || 0 }} comments</span>
                </p>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="window">
          <win-bar title="contact.txt" />
          <div class="win-body" style="display:flex;justify-content:space-between;gap:1.2rem;align-items:center;flex-wrap:wrap">
            <div>
              <h2 style="font-size:1.7rem;margin-bottom:.4rem">Have a question? Reach the team.</h2>
              <p style="color:var(--muted);max-width:60ch">Our roles change every year, so the contact page is the best way to reach the right person.</p>
            </div>
            <div class="hero-actions" style="margin:0">
              <a routerLink="/contact" class="btn">Contact the team</a>
              @if (!api.loggedIn()) { <a routerLink="/join" class="btn ghost">Join us</a> }
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
  `
})
export class Home implements OnInit {
  events = signal<EventItem[]>([]);
  actualities = signal<Actuality[]>([]);
  loadingEvents = signal(true);
  loadingNews = signal(true);
  eventsError = signal('');
  fee = feeLabel;
  swatches = ['#7b5fd6','#b69af0','#ff9ccb','#ffc6df','#ffe3a8','#fff6b8','#c9f2c7','#9be3c8','#a8e6f5','#c9e8fb','#d9ccfa','#f3b7ff','#ffd2b8','#ffffff'];

  constructor(public api: Api) {}

  upcoming() { return this.events().filter(e => new Date(e.date) >= new Date()); }

  ngOnInit() {
    this.api.events().subscribe({
      next: list => { this.events.set(list); this.loadingEvents.set(false); },
      error: () => { this.eventsError.set('Could not load events. Is the backend running?'); this.loadingEvents.set(false); }
    });
    this.api.actualities().subscribe({
      next: list => { this.actualities.set(list); this.loadingNews.set(false); },
      error: () => this.loadingNews.set(false)
    });
  }
}
