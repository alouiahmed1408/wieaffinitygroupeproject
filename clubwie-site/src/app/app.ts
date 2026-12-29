import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { Api } from './api';

interface Bubble { x: string; s: string; d: string; delay: string; sway: string; }

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <div class="bg-stripes" aria-hidden="true"></div>
  <div class="bubbles" aria-hidden="true">
    @for (b of bubbles; track $index) {
      <span class="bubble" [style.--x]="b.x" [style.--s]="b.s" [style.--d]="b.d" [style.--delay]="b.delay" [style.--sway]="b.sway"></span>
    }
  </div>

  <div class="shell">
    <header class="menu" [class.open]="menuOpen()">
      <div class="titlebar">
        <span class="tt">
          <img src="ieee-wie-logo.png" alt="">
          <span>IEEE WIE Community<span class="full"> - Faculty of Sciences of Bizerte</span></span>
        </span>
        <span class="tb-btns" aria-hidden="true"><b>_</b><b>&#9633;</b><b>x</b></span>
      </div>
      <div class="menubar">
        <button class="btn ghost small menu-toggle" type="button" (click)="menuOpen.set(!menuOpen())"
                [attr.aria-expanded]="menuOpen()" aria-controls="main-menu">Menu</button>
        <nav class="menu-items" id="main-menu" aria-label="Main">
          <a class="mi" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Home</a>
          <a class="mi" routerLink="/events" routerLinkActive="active">Events</a>
          <a class="mi" routerLink="/actualities" routerLinkActive="active">Actualities</a>
          <a class="mi" routerLink="/contact" routerLinkActive="active">Team</a>
          <span class="menu-spacer"></span>
          @if (api.loggedIn()) {
            <a class="mi" routerLink="/my-events" routerLinkActive="active">My events</a>
            <a class="mi" routerLink="/profile" routerLinkActive="active">My profile</a>
            <span class="menu-sep" aria-hidden="true"></span>
            <button class="mi" type="button" (click)="logout()">Log out{{ firstName() ? ' (' + firstName() + ')' : '' }}</button>
          } @else {
            <a class="mi" routerLink="/login" routerLinkActive="active">Log in</a>
            <a class="mi cta" routerLink="/join">Join us</a>
          }
        </nav>
      </div>
    </header>

    <router-outlet />

    <footer class="footer">
      <div class="wrap">
        <div class="window">
          <div class="titlebar"><span class="tt">about.txt</span><span class="tb-btns" aria-hidden="true"><b>_</b><b>&#9633;</b><b>x</b></span></div>
          <div class="win-body footer-inner">
            <div>
              <div class="brand" style="margin-bottom:.6rem">
                <img src="ieee-wie-logo.png" alt="IEEE WIE logo">
                <span><span class="brand-name">IEEE WIE Bizerte</span><small>Women in Engineering Student Affinity Group</small></span>
              </div>
              <p style="max-width:52ch">Empowering women in engineering and technology through learning, leadership and a supportive community.</p>
            </div>
            <div>
              <h4 style="margin-bottom:.5rem">Explore</h4>
              <div class="small-links">
                <a routerLink="/events">Events</a>
                <a routerLink="/actualities">Actualities</a>
                <a routerLink="/contact">Team</a>
                @if (!api.loggedIn()) { <a routerLink="/join">Join us</a> }
              </div>
            </div>
          </div>
          <div class="palette" aria-hidden="true">
            <span class="active-colors"><i></i><i></i></span>
            <span class="swatches">
              @for (c of palette; track $index) { <i [style.background]="c"></i> }
            </span>
          </div>
          <div class="statusbar">
            <span>&copy; 2026 IEEE WIE - Faculty of Sciences of Bizerte</span>
            <span>Made for the community</span>
          </div>
        </div>
      </div>
    </footer>
  </div>
  `
})
export class App {
  menuOpen = signal(false);
  bubbles: Bubble[] = makeBubbles();
  palette = ['#7b5fd6','#b69af0','#ff9ccb','#ffc6df','#ffe3a8','#fff6b8','#c9f2c7','#9be3c8','#a8e6f5','#c9e8fb','#d9ccfa','#f3b7ff','#ffd2b8','#ffffff',
             '#3f2a82','#d9ccfa','#ffc6df','#fff0f7','#fff3c9','#e6f8c9','#c4f1e4','#d3f1ff','#e4daff','#ffe3f1','#ffd9ea','#f6e2ff','#ffe9d6','#f4f4f4'];

  constructor(public api: Api, router: Router) {
    router.events.subscribe(e => { if (e instanceof NavigationEnd) this.menuOpen.set(false); });
    // After a page refresh the session survives but the profile does not: reload it once.
    if (api.isLoggedIn()) {
      api.loadProfile().subscribe({
        next: p => api.profile.set(p),
        error: err => { if (err?.status === 401) api.logout(); }
      });
    }
  }

  firstName() { return this.api.profile()?.prenom ?? ''; }

  logout() {
    this.api.logout();
  }
}

function makeBubbles(): Bubble[] {
  const out: Bubble[] = [];
  for (let i = 0; i < 16; i++) {
    const r = (n: number) => { const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const size = 18 + Math.round(r(1) * 62);
    out.push({
      x: Math.round(r(2) * 96) + '%',
      s: size + 'px',
      d: (16 + Math.round(r(3) * 20)) + 's',
      delay: '-' + Math.round(r(4) * 30) + 's',
      sway: (14 + Math.round(r(5) * 34)) + 'px'
    });
  }
  return out;
}
