// src/app/chat/chat.component.ts
import {
  AfterViewChecked,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage } from '../chat.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css'],
})
export class ChatComponent implements AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  // 🔐 Hidden system prompt: sent to the model but NOT shown in UI
  private readonly systemPrompt: ChatMessage = {
    role: 'system',
    content:
      'You are a helpful assistant and your name is ArjunBot. You are created by Arjun Codilla, a student from Davao del Sur State College. He is an IT student and a web developer.',
  };

  // Auth / gating
  nameInput = '';
  username = '';
  magicWordInput = '';
  private readonly MAGIC_WORD = 'arjunmagic'; // change this if you want
  hasName = false;
  isAuthorized = false;
  authError: string | null = null;

  // Chat messages that ARE shown in UI
  messages: ChatMessage[] = [];

  userInput = '';
  loading = false;
  error: string | null = null;

  private shouldScroll = false;

  constructor(private chatService: ChatService) {}

  // Auto-scroll after each view update when needed
  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  // Step 1: submit name
  onSubmitName() {
    this.authError = null;
    const trimmed = this.nameInput.trim();
    if (!trimmed) {
      this.authError = 'Please enter your name.';
      return;
    }

    this.username = trimmed;
    this.hasName = true;
    this.nameInput = '';

    // Visible system message (this one stays in UI)
    this.messages.push({
      role: 'system',
      content: `You are chatting with ${this.username}. Be friendly and helpful.`,
    });
    this.shouldScroll = true;
  }

  // Step 2: submit magic word
  onSubmitMagicWord() {
    this.authError = null;
    const trimmed = this.magicWordInput.trim();
    if (!trimmed) {
      this.authError = 'Please enter the magic word.';
      return;
    }

    if (trimmed !== this.MAGIC_WORD) {
      this.authError = 'Wrong magic word. Try again.';
      this.magicWordInput = '';
      return;
    }

    this.isAuthorized = true;
    this.magicWordInput = '';

    // Visible system message
    this.messages.push({
      role: 'system',
      content: `${this.username} has passed the magic gate. You may now answer their questions.`,
    });
    this.shouldScroll = true;
  }

  // Step 3: normal chat sending
  onSend() {
    this.error = null;
    const trimmed = this.userInput.trim();
    if (!trimmed || this.loading) return;

    // Add user message (visible in UI)
    this.messages.push({ role: 'user', content: trimmed });
    this.userInput = '';
    this.shouldScroll = true;

    this.loading = true;

    // 👉 Send hidden systemPrompt + visible messages to the backend
    const apiMessages: ChatMessage[] = [this.systemPrompt, ...this.messages];

    this.chatService.sendMessages(apiMessages).subscribe({
      next: (res) => {
        this.messages.push({
          role: 'assistant',
          content: res.reply,
        });
        this.loading = false;
        this.shouldScroll = true;
      },
      error: (err) => {
        console.error(err);
        this.error = 'Something went wrong talking to the server.';
        this.loading = false;
        this.shouldScroll = true;
      },
    });
  }

  trackByIndex(index: number): number {
    return index;
  }

  private scrollToBottom() {
    try {
      const el = this.messagesContainer?.nativeElement as HTMLElement | undefined;
      if (!el) return;
      el.scrollTop = el.scrollHeight;
    } catch {
      // ignore
    }
  }
}
