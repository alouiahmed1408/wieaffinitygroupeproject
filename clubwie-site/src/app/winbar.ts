import { Component, input } from '@angular/core';

/** The lavender title bar of a Paint-style window. */
@Component({
  selector: 'win-bar',
  template: `
    <div class="titlebar">
      <span class="tt">{{ title() }}</span>
      <span class="tb-btns" aria-hidden="true"><b>_</b><b>&#9633;</b><b>x</b></span>
    </div>
  `
})
export class WinBar {
  title = input.required<string>();
}
