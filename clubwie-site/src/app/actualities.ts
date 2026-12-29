import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Actuality, ActualityComment, errorText } from './api';
import { WinBar } from './winbar';

@Component({
  selector: 'app-actualities',
  imports: [DatePipe, FormsModule, RouterLink, WinBar],
  template: `
  <main class="page">
    <div class="wrap">
      <div class="section-head">
        <div>
          <h2>News and highlights</h2>
          <p>Community news and announcements. Events that have ended show up here too, so everyone can look back, like and comment.</p>
        </div>
      </div>

      @if (loading()) { <div class="notice">Loading actualities...</div> }
      @if (error()) { <div class="error">{{ error() }}</div> }
      @if (!loading() && !error() && items().length === 0) {
        <div class="notice">Nothing published yet. Check back soon.</div>
      }

      <div class="grid-2" style="align-items:start">
        @for (a of items(); track a.id) {
          <article class="card window">
            <win-bar [title]="(a.category || 'actuality') + '.log'" />
            <div class="win-body" style="padding:0">
              @if (a.image) {
                <img class="act-image" [src]="'data:image/*;base64,' + a.image" [alt]="a.title">
              }
              <div class="act-body">
                <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
                  @if (a.sourceEventId) { <span class="tag closed">Event ended</span> }
                  @if (a.category && !a.sourceEventId) { <span class="tag">{{ a.category }}</span> }
                  @if (a.publishedAt) { <span class="meta">{{ a.publishedAt | date:'d MMMM y' }}</span> }
                </div>
                <h3>{{ a.title }}</h3>
                <div class="act-text">{{ a.content }}</div>
              </div>

              <div class="act-actions">
                <button class="btn ghost small like-btn" type="button" [class.toggled]="a.likedByMe"
                        [attr.aria-pressed]="!!a.likedByMe" (click)="like(a)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.5 5c2 0 3.7 1.2 5.5 3.2C13.800 6.200 15.500 5 17.500 5 21 5 22.800 8.600 21.500 11.800 19.500 16.400 12 21 12 21z"/></svg>
                  {{ a.likeCount || 0 }} {{ a.likeCount === 1 ? 'like' : 'likes' }}
                </button>
                <button class="btn ghost small" type="button" [class.toggled]="open() === a.id"
                        [attr.aria-expanded]="open() === a.id" (click)="toggleComments(a)">
                  {{ a.commentCount || 0 }} {{ a.commentCount === 1 ? 'comment' : 'comments' }}
                </button>
              </div>
              @if (likeMsg()[a.id!]) { <div class="notice" style="margin:0 1.1rem .8rem" role="status">{{ likeMsg()[a.id!] }}</div> }

              @if (open() === a.id) {
                <section class="comments" [attr.aria-label]="'Comments on ' + a.title">
                  @if (loadingComments()) { <div class="meta">Loading comments...</div> }
                  @if (!loadingComments() && comments().length === 0) { <div class="meta">No comments yet. Be the first to write one.</div> }
                  @if (comments().length > 0) {
                    <div class="comment-list">
                      @for (c of comments(); track c.id) {
                        <div class="comment">
                          <div class="comment-head">
                            <b>{{ c.authorName }}</b>
                            <span class="meta">{{ c.createdAt | date:'d MMM y, HH:mm' }}
                              @if (c.mine) { <button class="link-btn" type="button" style="margin-left:.6rem" (click)="remove(a, c)">Delete</button> }
                            </span>
                          </div>
                          <p>{{ c.content }}</p>
                        </div>
                      }
                    </div>
                  }
                  @if (api.loggedIn()) {
                    <div class="comment-form">
                      <label class="sr-only" [attr.for]="'c' + a.id">Write a comment</label>
                      <textarea [id]="'c' + a.id" maxlength="1000" placeholder="Write a comment..." [(ngModel)]="draft"></textarea>
                      <div style="display:flex;gap:.6rem;align-items:center;flex-wrap:wrap">
                        <button class="btn small" type="button" (click)="post(a)" [disabled]="posting() || !draft.trim()">
                          {{ posting() ? 'Posting...' : 'Post comment' }}
                        </button>
                        <span class="help">{{ draft.length }}/1000</span>
                      </div>
                    </div>
                  } @else {
                    <div class="notice">
                      <a routerLink="/login" [queryParams]="{returnUrl: '/actualities'}">Log in</a> or
                      <a routerLink="/join">join us</a> to comment.
                    </div>
                  }
                  @if (commentError()) { <div class="error">{{ commentError() }}</div> }
                </section>
              }
            </div>
          </article>
        }
      </div>
    </div>
  </main>
  `
})
export class Actualities implements OnInit {
  items = signal<Actuality[]>([]);
  loading = signal(true);
  error = signal('');
  open = signal<number | null>(null);
  comments = signal<ActualityComment[]>([]);
  loadingComments = signal(false);
  posting = signal(false);
  commentError = signal('');
  likeMsg = signal<Record<number, string>>({});
  draft = '';

  constructor(public api: Api) {}

  ngOnInit() {
    this.api.actualities().subscribe({
      next: list => { this.items.set(list); this.loading.set(false); },
      error: err => {
        if (err?.status === 401) this.api.logout();
        this.error.set(errorText(err)); this.loading.set(false);
      }
    });
  }

  private patch(id: number, change: Partial<Actuality>) {
    this.items.set(this.items().map(a => a.id === id ? { ...a, ...change } : a));
  }

  like(a: Actuality) {
    if (!this.api.loggedIn()) {
      this.likeMsg.set({ ...this.likeMsg(), [a.id!]: 'Log in or join us to like an actuality.' });
      return;
    }
    this.api.toggleLike(a.id!).subscribe({
      next: r => {
        this.patch(a.id!, { likedByMe: r.liked, likeCount: r.likeCount });
        this.likeMsg.set({ ...this.likeMsg(), [a.id!]: '' });
      },
      error: err => {
        if (err?.status === 401) this.api.logout();
        this.likeMsg.set({ ...this.likeMsg(), [a.id!]: errorText(err) });
      }
    });
  }

  toggleComments(a: Actuality) {
    this.commentError.set('');
    if (this.open() === a.id) { this.open.set(null); return; }
    this.open.set(a.id!);
    this.draft = '';
    this.comments.set([]);
    this.loadingComments.set(true);
    this.api.comments(a.id!).subscribe({
      next: list => { this.comments.set(list); this.loadingComments.set(false); },
      error: err => { this.commentError.set(errorText(err)); this.loadingComments.set(false); }
    });
  }

  post(a: Actuality) {
    const text = this.draft.trim();
    if (!text) return;
    this.posting.set(true);
    this.commentError.set('');
    this.api.addComment(a.id!, text).subscribe({
      next: c => {
        this.comments.set([...this.comments(), c]);
        this.patch(a.id!, { commentCount: (a.commentCount || 0) + 1 });
        this.draft = '';
        this.posting.set(false);
      },
      error: err => {
        if (err?.status === 401) this.api.logout();
        this.commentError.set(errorText(err)); this.posting.set(false);
      }
    });
  }

  remove(a: Actuality, c: ActualityComment) {
    if (!confirm('Delete your comment?')) return;
    this.api.deleteComment(a.id!, c.id).subscribe({
      next: () => {
        this.comments.set(this.comments().filter(x => x.id !== c.id));
        const current = this.items().find(x => x.id === a.id);
        this.patch(a.id!, { commentCount: Math.max(0, (current?.commentCount || 1) - 1) });
      },
      error: err => this.commentError.set(errorText(err))
    });
  }
}
