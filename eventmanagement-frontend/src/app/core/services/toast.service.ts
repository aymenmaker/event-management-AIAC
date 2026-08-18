import { Injectable, signal } from '@angular/core';
export interface Toast { id: number; type: 'success' | 'error' | 'info'; message: string; }
@Injectable({ providedIn: 'root' }) export class ToastService { readonly items = signal<Toast[]>([]); private id = 0; show(message: string, type: Toast['type'] = 'success'): void { const id = ++this.id; this.items.update(items => [...items, { id, type, message }]); setTimeout(() => this.dismiss(id), 4500); } dismiss(id: number): void { this.items.update(items => items.filter(item => item.id !== id)); } }
