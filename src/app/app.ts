import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NoticeBarComponent } from './shared/notice-bar/notice-bar.component';
import { ConfirmDialogComponent } from './shared/confirm-dialog/confirm-dialog.component';

@Component({
	selector: 'app-root',
	standalone: true,
	imports: [RouterOutlet, NoticeBarComponent, ConfirmDialogComponent],
	template: `
		<router-outlet />
		<app-notice-bar />
		<app-confirm-dialog />
	`,
})
export class App {}
