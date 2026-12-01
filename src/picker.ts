import { FuzzySuggestModal, getIconIds, Modal, setIcon, type App, type TFile } from 'obsidian';

/** Choose a note to link to a card. */
export class NotePicker extends FuzzySuggestModal<TFile> {
	constructor(app: App, private onPick: (f: TFile) => void) {
		super(app);
		this.setPlaceholder('Link to a note…');
	}
	getItems(): TFile[] { return this.app.vault.getMarkdownFiles(); }
	getItemText(f: TFile): string { return f.path.replace(/\.md$/, ''); }
	onChooseItem(f: TFile): void { this.onPick(f); }
}

/** Choose one of the Lucide icons Obsidian ships, for an icon preset. */
export class IconPicker extends Modal {
	private grid: HTMLElement;
	private search: HTMLInputElement;
	private ids = getIconIds().filter((id) => id.startsWith('lucide-'));

	constructor(app: App, private onPick: (icon: string) => void) {
		super(app);
		this.titleEl.setText('Choose an icon');
	}

	onOpen() {
		this.modalEl.addClass('evra-icon-picker');
		this.search = this.contentEl.createEl('input', { type: 'text', placeholder: 'Search icons…', cls: 'evra-ip-search', attr: { 'aria-label': 'Search icons' } });
		this.grid = this.contentEl.createDiv({ cls: 'evra-ip-grid' });
		this.search.addEventListener('input', () => this.draw());
		this.search.addEventListener('keydown', (e) => {
			if (e.key !== 'Enter') return;
			e.preventDefault();
			this.grid.querySelector<HTMLElement>('button[data-icon]')?.click();
		});
		this.draw();
		this.search.focus();
	}

	private draw() {
		this.grid.empty();
		const q = this.search.value.trim().toLowerCase().replace(/\s+/g, '-');
		let n = 0, more = false;
		for (const id of this.ids) {
			const name = id.slice(7);
			if (q && !name.includes(q)) continue;
			if (n >= 300) { more = true; break; }
			n++;
			const b = this.grid.createEl('button', { attr: { 'data-icon': id, 'aria-label': name, title: name } });
			setIcon(b, id);
			b.onclick = () => { this.close(); this.onPick(id); };
		}
		if (!n) this.grid.createDiv({ cls: 'evra-ip-empty', text: 'No icons match.' });
		else if (more) this.grid.createDiv({ cls: 'evra-ip-more', text: 'Search to find more icons.' });
	}
}
