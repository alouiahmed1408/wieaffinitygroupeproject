import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API } from './config';

export interface EventItem {
  id?: number; title: string; description?: string; posterImage?: string;
  date: string; registrationDeadline?: string; location?: string; format?: string;
  fee?: number | null; attendeeCount?: number;
}
export interface Actuality {
  id?: number; title: string; content?: string; image?: string; publishedAt?: string; category?: string;
  likeCount?: number; commentCount?: number; likedByMe?: boolean; sourceEventId?: number | null;
}
export interface ActualityComment {
  id: number; authorName: string; content: string; createdAt: string; mine: boolean;
}
export interface Member {
  id?: number; nom: string; prenom: string; email: string; role?: string; linkedin?: string; password?: string;
}

export function errorText(err: any): string {
  if (err?.status === 0) return 'Cannot reach the server. Make sure the backend is running on localhost:8080.';
  if (err?.status === 401) {
    return err?.error?.error
      || (sessionStorage.getItem('wie_auth_kind') === 'google'
        ? 'Google sign-in expired. Please sign in with Google again.'
        : 'Wrong email or password.');
  }
  if (err?.status === 403) return 'You are not allowed to do this.';
  return err?.error?.error ?? err?.error?.message ?? 'Something went wrong. Please try again.';
}

export function feeLabel(fee?: number | null): string {
  if (!fee || fee <= 0) return 'Free';
  const text = Number.isInteger(fee) ? String(fee) : fee.toFixed(2);
  return `${text} TND`;
}

@Injectable({ providedIn: 'root' })
export class Api {
  private authKind = signal<'basic' | 'google'>(
    sessionStorage.getItem('wie_auth_kind') === 'google' ? 'google' : 'basic'
  );
  private token = signal<string | null>(
    this.authKind() === 'google'
      ? sessionStorage.getItem('wie_google_token')
      : sessionStorage.getItem('wie_auth')
  );
  profile = signal<Member | null>(null);
  loggedIn = computed(() => !!this.token());
  email = signal<string>(sessionStorage.getItem('wie_email') || '');

  constructor(private http: HttpClient) {}

  // ---------- session ----------
  isLoggedIn() { return !!this.token(); }
  isGoogleSession() { return this.authKind() === 'google'; }

  private opts(extra: Record<string, any> = {}) {
    const t = this.token();
    if (!t) return { ...extra, headers: new HttpHeaders() };
    const scheme = this.authKind() === 'google' ? 'Bearer' : 'Basic';
    return { ...extra, headers: new HttpHeaders({ Authorization: `${scheme} ${t}` }) };
  }

  private encode(email: string, password: string) {
    return btoa(email.trim().toLowerCase() + ':' + password);
  }

  /** Checks the credentials with the backend; call saveSession() when it succeeds. */
  login(email: string, password: string) {
    return this.http.get<Member>(`${API}/member/me`, {
      headers: new HttpHeaders({ Authorization: 'Basic ' + this.encode(email, password) })
    });
  }

  saveSession(email: string, password: string, profile: Member) {
    const token = this.encode(email, password);
    sessionStorage.removeItem('wie_google_token');
    sessionStorage.setItem('wie_auth_kind', 'basic');
    sessionStorage.setItem('wie_auth', token);
    sessionStorage.setItem('wie_email', email.trim().toLowerCase());
    this.authKind.set('basic');
    this.token.set(token);
    this.email.set(email.trim().toLowerCase());
    this.profile.set(profile);
  }

  /** Sends a verified Google ID token to the backend; call saveGoogleSession() when it succeeds. */
  googleLogin(idToken: string) {
    return this.http.post<Member>(`${API}/member/google`, { idToken });
  }

  saveGoogleSession(idToken: string, profile: Member) {
    const email = profile.email.trim().toLowerCase();
    sessionStorage.removeItem('wie_auth');
    sessionStorage.setItem('wie_auth_kind', 'google');
    sessionStorage.setItem('wie_google_token', idToken);
    sessionStorage.setItem('wie_email', email);
    this.authKind.set('google');
    this.token.set(idToken);
    this.email.set(email);
    this.profile.set(profile);
  }

  /** After a profile change the stored credentials must follow the new email / password. */
  refreshCredentials(newEmail: string, newPassword?: string) {
    const email = newEmail.trim().toLowerCase();
    if (this.authKind() === 'google') {
      // A Google ID token is bound to the verified Google email; profile.ts prevents changing it here.
      sessionStorage.setItem('wie_email', email);
      this.email.set(email);
      return;
    }
    let password = newPassword;
    if (!password) {
      try { password = atob(this.token() || '').split(':').slice(1).join(':'); } catch { password = ''; }
    }
    const token = this.encode(email, password || '');
    sessionStorage.setItem('wie_auth', token);
    sessionStorage.setItem('wie_email', email);
    this.token.set(token);
    this.email.set(email);
  }

  logout() {
    sessionStorage.removeItem('wie_auth');
    sessionStorage.removeItem('wie_google_token');
    sessionStorage.removeItem('wie_auth_kind');
    sessionStorage.removeItem('wie_email');
    this.authKind.set('basic');
    this.token.set(null);
    this.email.set('');
    this.profile.set(null);
  }

  /** Loads the profile of the stored session (used after a page refresh). */
  loadProfile() {
    return this.http.get<Member>(`${API}/member/me`, this.opts());
  }

  // ---------- members ----------
  join(member: Member) { return this.http.post(`${API}/member`, member); }
  updateMe(body: Partial<Member>) { return this.http.put<Member>(`${API}/member/me`, body, this.opts()); }
  myEvents() { return this.http.get<EventItem[]>(`${API}/member/me/events`, this.opts()); }

  // ---------- events ----------
  events() { return this.http.get<EventItem[]>(`${API}/api/events`); }
  registerToEvent(eventId: number) {
    return this.http.post(`${API}/api/events/${eventId}/register`, null, this.opts({ params: { email: this.email() } }));
  }
  unregisterFromEvent(eventId: number) {
    return this.http.delete(`${API}/api/events/${eventId}/register`, this.opts({ params: { email: this.email() } }));
  }

  // ---------- actualities ----------
  actualities() { return this.http.get<Actuality[]>(`${API}/api/actualities`, this.opts()); }
  toggleLike(id: number) {
    return this.http.post<{ liked: boolean; likeCount: number }>(`${API}/api/actualities/${id}/like`, null, this.opts());
  }
  comments(id: number) { return this.http.get<ActualityComment[]>(`${API}/api/actualities/${id}/comments`, this.opts()); }
  addComment(id: number, content: string) {
    return this.http.post<ActualityComment>(`${API}/api/actualities/${id}/comments`, { content }, this.opts());
  }
  deleteComment(id: number, commentId: number) {
    return this.http.delete(`${API}/api/actualities/${id}/comments/${commentId}`, this.opts());
  }
}
