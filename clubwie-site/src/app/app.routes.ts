import { Routes } from '@angular/router';
import { Home } from './home';
import { Events } from './events';
import { Actualities } from './actualities';
import { Contact } from './contact';
import { Join } from './join';
import { Login } from './login';
import { Profile } from './profile';
import { MyEvents } from './my-events';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'events', component: Events },
  { path: 'actualities', component: Actualities },
  { path: 'contact', component: Contact },
  { path: 'join', component: Join },
  { path: 'login', component: Login },
  { path: 'my-events', component: MyEvents, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
