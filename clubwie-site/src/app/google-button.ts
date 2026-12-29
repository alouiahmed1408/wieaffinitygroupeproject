import { AfterViewInit, Component, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, ViewChild, inject } from '@angular/core';
import { GOOGLE_CLIENT_ID } from './config';

@Component({
  selector: 'google-button',
  template: `
    @if (configured) {
      <div #slot class="google-slot"></div>
    } @else {
      <div class="notice google-notice" role="note">
        Google sign-in is not configured yet. Set <code>GOOGLE_CLIENT_ID</code> in
        <code>src/app/config.ts</code> and on the backend, or log in with your email and password.
      </div>
    }
  `
})
export class GoogleButton implements AfterViewInit, OnDestroy {
  @Input() text: 'signin_with' | 'signup_with' | 'continue_with' = 'continue_with';
  @Output() credential = new EventEmitter<string>();
  @ViewChild('slot') slot?: ElementRef<HTMLDivElement>;

  readonly configured = !!GOOGLE_CLIENT_ID?.trim()
    && GOOGLE_CLIENT_ID.trim() !== 'YOUR_GOOGLE_WEB_CLIENT_ID';

  private zone = inject(NgZone);
  private timer?: number;
  private attempts = 0;
  private rendered = false;

  ngAfterViewInit() {
    if (!this.configured) return;
    const tryRender = () => {
      const g = (window as any).google;
      if (g?.accounts?.id && this.slot) {
        g.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID.trim(),
          callback: (response: any) => {
            if (response?.credential) {
              this.zone.run(() => this.credential.emit(response.credential));
            }
          }
        });
        g.accounts.id.renderButton(this.slot.nativeElement, {
          theme: 'outline', size: 'large', text: this.text, shape: 'rectangular', width: 280
        });
        this.rendered = true;
        if (this.timer) window.clearInterval(this.timer);
      } else if (++this.attempts > 50 && this.timer) {
        window.clearInterval(this.timer);
      }
    };
    tryRender();
    if (!this.rendered) this.timer = window.setInterval(tryRender, 200);
  }

  ngOnDestroy() {
    if (this.timer) window.clearInterval(this.timer);
  }
}
