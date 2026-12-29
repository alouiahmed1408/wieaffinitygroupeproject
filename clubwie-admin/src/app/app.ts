import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
  <div class="bg-stripes" aria-hidden="true"></div>
  <div class="bubbles" aria-hidden="true">
    @for (b of bubbles; track $index) {
      <span class="bubble" [style.--x]="b.x" [style.--s]="b.s" [style.--d]="b.d" [style.--delay]="b.delay" [style.--sway]="b.sway"></span>
    }
  </div>
  <div style="position:relative;z-index:1"><router-outlet /></div>
  `
})
export class App {
  bubbles = Array.from({ length: 16 }, (_, i) => {
    const r = (n: number) => { const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    return {
      x: Math.round(r(2) * 96) + '%', s: (18 + Math.round(r(1) * 62)) + 'px',
      d: (16 + Math.round(r(3) * 20)) + 's', delay: '-' + Math.round(r(4) * 30) + 's', sway: (14 + Math.round(r(5) * 34)) + 'px'
    };
  });
}
