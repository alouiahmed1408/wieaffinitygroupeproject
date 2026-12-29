import { Component } from '@angular/core';
import { WinBar } from './winbar';

@Component({
  selector: 'app-contact',
  imports: [WinBar],
  template: `
  <main class="page">
    <div class="wrap">
      <div class="section-head">
        <div>
          <h2>Get in touch with the WIE team</h2>
          <p>The team changes every year. This page is the right place to find how to reach the current team.</p>
        </div>
      </div>

      <div class="grid-2" style="align-items:start">
        <article class="card window">
          <win-bar title="contact_card.txt" />
          <div class="win-body">
            <h3>Contact the team</h3>
            <p>For partnerships, questions, membership or event information, reach out to us.</p>
            <ul class="meta-list" style="margin-top:.9rem;font-size:1rem">
              <li><b>Email:</b> <a href="mailto:wie-fsb@ieee.tn">wie-fsb&#64;ieee.tn</a></li>
              <li><b>Location:</b> Faculty of Sciences of Bizerte, Tunisia</li>
              <li><b>Affiliation:</b> IEEE Women in Engineering, Student Affinity Group</li>
            </ul>
          </div>
        </article>

        <article class="card window">
          <win-bar title="team_roles.txt" />
          <div class="win-body">
            <h3>The team</h3>
            <p>Roles are assigned for each mandate year. The team changes, the mission stays the same: empower, inspire and support women in engineering.</p>
            <ul class="meta-list" style="margin-top:.9rem;font-size:1rem;gap:.5rem">
              <li><b>President:</b> leads the vision and represents WIE FSB.</li>
              <li><b>Vice President:</b> supports coordination and internal operations.</li>
              <li><b>Secretary:</b> handles communication and organization.</li>
              <li><b>Treasurer:</b> manages budget and financial tracking.</li>
              <li><b>Board and members:</b> the people who make every activity happen.</li>
            </ul>
          </div>
        </article>
      </div>

      <div class="window" style="margin-top:1.1rem">
        <win-bar title="collaborate.txt" />
        <div class="win-body">
          <h3>Want to collaborate?</h3>
          <p>Whether you are a student, a speaker, a sponsor or another community, we would love to hear from you. Write to the team email and the current team will get back to you.</p>
        </div>
      </div>
    </div>
  </main>
  `
})
export class Contact {}
