import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

interface Message { from: 'me' | 'agent'; text: string; }

@Component({
  selector: 'app-root',
  template: `
    <div class="chat">
      <h2>Payroll Assistant</h2>

      <div class="messages">
        @for (m of messages(); track $index) {
          <div class="msg" [class.me]="m.from === 'me'">{{ m.text }}</div>
        }
        @if (loading()) { <div class="msg">Thinking...</div> }
      </div>

      <div class="input">
        <input #q placeholder="Ask about your salary" (keyup.enter)="ask(q)">
        <button (click)="ask(q)" [disabled]="loading()">Send</button>
      </div>
    </div>
  `,
  styles: `
    .chat { max-width: 600px; margin: 30px auto; font-family: Arial, sans-serif; }
    .messages { display: flex; flex-direction: column; gap: 10px; min-height: 300px; }
    .msg { background: #f1f1f1; padding: 10px 14px; border-radius: 12px;
           align-self: flex-start; max-width: 85%; white-space: pre-wrap; }
    .msg.me { background: #1976d2; color: white; align-self: flex-end; }
    .input { display: flex; gap: 8px; margin-top: 16px; }
    input { flex: 1; padding: 10px; }
    button { padding: 10px 18px; }
  `,
})
export class App {
  private http = inject(HttpClient);
  messages = signal<Message[]>([]);
  loading = signal(false);

  ask(input: HTMLInputElement) {
    const question = input.value.trim();
    if (!question || this.loading()) return;

    this.add('me', question);
    input.value = '';
    this.loading.set(true);

   this.http.post<{ answer: string }>('/api/chat', { history: this.messages() }).subscribe({
      next: r => this.reply(r.answer.replaceAll('**', '')),
      error: () => this.reply('Something went wrong.'),
    });
  }

  private reply(text: string) {
    this.add('agent', text);
    this.loading.set(false);
  }

  private add(from: Message['from'], text: string) {
    this.messages.update(list => [...list, { from, text }]);
  }
}