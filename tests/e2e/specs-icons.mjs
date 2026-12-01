// Icon presets: the card mark, the card menu, the picker, the Icons tab, older files and copy and paste.
export const specs = [];
const test = (name, fn) => specs.push({ name, fn });
const A = '.workspace-leaf.mod-active .evra-root';
const SIEGE = 'zrzotia';
const byId = async (h, id) => (await h.events()).find((e) => e.id === id);
const make = (p, path, text) => p.ev(`app.vault.create(${JSON.stringify(path)}, ${JSON.stringify(text)}).then(() => 1)`);
const markOf = (p, id) => p.ev(`(() => { const m = document.querySelector('${A} .evra-card[data-id="${id}"] .sw'); return m ? { svg: m.querySelector('svg') ? m.querySelector('svg').getAttribute('class') : null, text: m.textContent, ic: m.classList.contains('ic') } : null; })()`);
const undo = async (p) => { await p.ev(`(() => { const a = document.activeElement; if (a && a.blur && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) a.blur(); const sh = document.querySelector('${A} [data-r=sheet]'); if (sh && !sh.hidden) document.querySelector('${A} .sheet-body').focus(); else document.querySelector('${A} .stage').focus(); return 1; })()`); await p.sleep(100); await p.key('z', 'ctrl'); await p.sleep(250); };
/** Choose an icon in the open picker, finding it by its name. */
const pick = async (p, id) => {
	for (let i = 0; i < 30 && !(await p.ev(`!!document.querySelector('.evra-icon-picker .evra-ip-search')`)); i++) await p.sleep(100);
	await p.ev(`(() => { const i = document.querySelector('.evra-icon-picker .evra-ip-search'); i.value = ${JSON.stringify(id.replace(/^lucide-/, ''))}; i.dispatchEvent(new Event('input')); return 1; })()`);
	await p.sleep(200);
	const ok = await p.ev(`(() => { const b = document.querySelector('.evra-icon-picker [data-icon="${id}"]'); if (!b) return false; b.click(); return true; })()`);
	if (!ok) throw new Error('not in the picker: ' + id);
	await p.sleep(250);
};
const cardOf = async (h, title) => (await h.events()).find((e) => e.file === title || e.title === title);
const clickSheet = async (p, h, sel) => { const b = await h.sheet(sel); if (!b) throw new h.Fail('not in the panel: ' + sel); await p.click(b.x, b.y); await p.sleep(220); };

test('icons: a file from before presets gets the defaults and its glyphs draw as Lucide icons', async (p, h, t) => {
	await h.open();
	const d = await h.doc();
	t.eq(d.iconPalette.length, 12, 'twelve default presets');
	t.ok(d.iconPalette.every((x) => /^lucide-/.test(x.icon)), 'all Lucide');
	const war = await cardOf(h, 'The Long War');
	t.eq(war.icon, '⚔', 'the card still holds its old glyph');
	const m = await markOf(p, war.id);
	t.ok(m && m.ic && /lucide-swords/.test(m.svg || ''), 'drawn as the swords icon');
	t.eq(m.text, '', 'no glyph text');
	t.ok(!('iconPalette' in (await h.saved())) || (await h.saved()).iconPalette.length === 12, 'a save keeps a valid list');
});

test('icons: a glyph that is no preset is still drawn as it is, and a hand-written list is kept', async (p, h, t) => {
	await make(p, 'Glyphs.evra', JSON.stringify({ name: 'Glyphs', iconPalette: [{ id: 'k1', name: 'Dragon', icon: 'lucide-skull' }], events: [{ id: 'a', t: 400, title: 'Loose', icon: '🐉' }, { id: 'b', t: 800, title: 'Preset', icon: 'k1' }, { id: 'c', t: 1200, title: 'Missing icon', icon: 'k1' }, { id: 'd', t: 1600, title: 'Word', icon: 'ok' }, { id: 'e', t: 2000, title: 'Gone', icon: 'lucide-not-an-icon' }] }));
	await h.open('Glyphs.evra');
	t.eq((await h.doc()).iconPalette.length, 1, 'the saved list is kept');
	const loose = await markOf(p, 'a'), preset = await markOf(p, 'b');
	t.eq(loose.text, '🐉', 'a loose glyph shows as text'); t.eq(loose.svg, null, 'no svg for it');
	t.ok(/lucide-skull/.test(preset.svg || ''), 'a preset id shows its icon');
	const word = await markOf(p, 'd'), gone = await markOf(p, 'e');
	t.eq(word.text, 'ok', 'plain text that is no icon shows as text'); t.eq(word.svg, null, 'no svg for it');
	t.eq(gone.text, '', 'a Lucide id Obsidian lacks shows the plain dot'); t.eq(gone.ic, false, 'not as an icon');
});

test('icons: card menu lists the presets, picking one is one undo step, "–" clears', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	t.eq(await p.ev(`document.querySelectorAll('${A} [data-r=pop] .icons [data-icon]:not([data-icon=""])').length`), 12, 'twelve presets in the menu');
	t.ok(await p.ev(`!!document.querySelector('${A} [data-r=pop] .icons [data-icon="⚓"] svg')`), 'drawn as icons');
	await h.clickPop('[data-icon="⚓"]');
	t.eq((await byId(h, SIEGE)).icon, '⚓', 'preset id stored');
	t.ok(/lucide-anchor/.test((await markOf(p, SIEGE)).svg || ''), 'card shows the anchor');
	t.ok(await p.ev(`document.querySelector('${A} [data-r=pop] .icons [data-icon="⚓"]').classList.contains('on')`), 'shown as selected');
	await h.clickPop('[data-icon=""]');
	t.ok(!('icon' in (await byId(h, SIEGE))), 'cleared');
	t.eq((await markOf(p, SIEGE)).ic, false, 'back to a plain dot');
	await p.key('Escape'); await h.focusStage();
	await undo(p); t.eq((await byId(h, SIEGE)).icon, '⚓', 'undo the clear');
	await undo(p); t.ok(!(await byId(h, SIEGE)).icon, 'undo the pick');
});

test('icons: + opens the picker; a new icon becomes a named preset in one undo step', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	const n = (await h.doc()).iconPalette.length;
	await h.clickPop('[data-newicon]');
	t.ok(await p.ev(`!!document.querySelector('.evra-icon-picker')`), 'picker open');
	t.ok(!(await h.popOpen()), 'menu closed behind it');
	await pick(p, 'lucide-castle');
	const d = await h.doc(), ev = d.events.find((e) => e.id === SIEGE), pre = d.iconPalette.find((x) => x.id === ev.icon);
	t.eq(d.iconPalette.length, n + 1, 'a preset was added');
	t.ok(pre && pre.icon === 'lucide-castle' && pre.name === 'Castle', 'named after the icon');
	t.ok(/lucide-castle/.test((await markOf(p, SIEGE)).svg || ''), 'card shows it');
	t.ok(/Icons/.test(await h.toast()), 'told where to rename it');
	t.ok((await h.saved()).iconPalette.some((x) => x.id === ev.icon), 'saved with the file');
	await h.focusStage(); await undo(p);
	const u = await h.doc();
	t.eq(u.iconPalette.length, n, 'one undo removes the preset'); t.ok(!u.events.find((e) => e.id === SIEGE).icon, 'and the icon');
});

test('icons: picking an icon a preset already has reuses it', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	await h.clickPop('[data-newicon]'); await pick(p, 'lucide-swords');
	const d = await h.doc();
	t.eq(d.iconPalette.length, 12, 'no new preset'); t.eq(d.events.find((e) => e.id === SIEGE).icon, '⚔', 'uses the Battle preset');
});

test('icons: the picker searches by name, Enter takes the first result, and says when nothing matches', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	await h.clickPop('[data-newicon]'); await p.sleep(300);
	const count = () => p.ev(`document.querySelectorAll('.evra-icon-picker [data-icon]').length`);
	const all = await count();
	t.ok(all > 50 && all <= 300, 'a long list, capped');
	t.ok(await p.ev(`!!document.querySelector('.evra-icon-picker .evra-ip-more')`), 'says there are more to search for');
	await p.type('swords'); await p.sleep(250);
	const some = await count();
	t.ok(some >= 1 && some < all, 'the search narrows it');
	t.ok(await p.ev(`[...document.querySelectorAll('.evra-icon-picker [data-icon]')].every((b) => b.dataset.icon.includes('swords'))`), 'only matches');
	await p.key('a', 'ctrl'); await p.type('zzzz-nothing'); await p.sleep(250);
	t.eq(await count(), 0, 'no matches'); t.ok(await p.ev(`!!document.querySelector('.evra-icon-picker .evra-ip-empty')`), 'says so');
	await p.key('a', 'ctrl'); await p.type('castle'); await p.sleep(250); await p.key('Enter'); await p.sleep(300);
	t.ok(!(await p.ev(`!!document.querySelector('.evra-icon-picker')`)), 'closed');
	const d = await h.doc();
	t.eq(d.iconPalette.find((x) => x.id === d.events.find((e) => e.id === SIEGE).icon).icon, 'lucide-castle', 'first match chosen');
});

test('icons: Escape closes the picker without changing anything', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	const before = JSON.stringify(await h.doc());
	await h.clickPop('[data-newicon]'); await p.sleep(250); await p.key('Escape'); await p.sleep(250);
	t.ok(!(await p.ev(`!!document.querySelector('.evra-icon-picker')`)), 'closed');
	t.eq(JSON.stringify(await h.doc()), before, 'nothing changed');
});

test('icons tab: changing a preset changes every card that uses it; rename; saved; undo', async (p, h, t) => {
	await h.open(); await h.openSheet('icons');
	t.eq(await p.ev(`document.querySelectorAll('${A} .sheet-body [data-ipick]').length`), 12, 'twelve rows');
	const war = await cardOf(h, 'The Long War');
	await clickSheet(p, h, '[data-ipick="⚔"]'); await pick(p, 'lucide-castle');
	t.ok(/lucide-castle/.test((await markOf(p, war.id)).svg || ''), 'the card changed with the preset');
	t.eq((await byId(h, war.id)).icon, '⚔', 'the card still points at the preset');
	t.eq((await h.doc()).iconPalette[0].icon, 'lucide-castle', 'preset updated');
	const n = await h.sheet('[data-iname="⚔"]'); await p.click(n.x, n.y); await p.key('a', 'ctrl'); await p.type('<b>Fight</b>'); await p.key('Enter'); await p.sleep(250);
	t.eq((await h.doc()).iconPalette[0].name, '<b>Fight</b>', 'renamed');
	t.ok(!(await p.ev(`!!document.querySelector('${A} b')`)), 'names are not rendered as html');
	t.eq((await h.saved()).iconPalette[0].name, '<b>Fight</b>', 'saved');
	await undo(p, h); t.eq((await h.doc()).iconPalette[0].name, 'Battle', 'undo the rename');
	await undo(p, h); t.eq((await h.doc()).iconPalette[0].icon, 'lucide-swords', 'undo the icon');
});

test('icons tab: usage counts, delete clears cards, delete is undoable', async (p, h, t) => {
	await h.open(); await h.openSheet('icons');
	const small = await p.ev(`document.querySelector('${A} .sheet-body [data-iname="⚔"]').closest('.palrow').querySelector('small').textContent`);
	t.eq(small, '1 card', 'counts its cards');
	t.eq(await p.ev(`document.querySelector('${A} .sheet-body [data-iname="☠"]').closest('.palrow').querySelector('small').textContent`), 'Unused', 'unused ones say so');
	const war = await cardOf(h, 'The Long War');
	await clickSheet(p, h, '[data-idel="⚔"]');
	let d = await h.doc();
	t.eq(d.iconPalette.length, 11, 'preset gone'); t.ok(!d.events.find((e) => e.id === war.id).icon, 'its card has no icon');
	t.ok(/no icon/.test(await h.toast()), 'says how many cards lost it');
	await undo(p, h);
	d = await h.doc(); t.eq(d.iconPalette.length, 12, 'undo restores the preset'); t.eq(d.events.find((e) => e.id === war.id).icon, '⚔', 'and the icon');
});

test('icons tab: add an icon, reset to the defaults', async (p, h, t) => {
	await h.open(); await h.openSheet('icons');
	await clickSheet(p, h, '[data-k=icoAdd]'); await pick(p, 'lucide-gem');
	let d = await h.doc();
	t.eq(d.iconPalette.length, 13, 'added'); t.eq(d.iconPalette[12].icon, 'lucide-gem', 'with the chosen icon'); t.eq(d.iconPalette[12].name, 'Gem', 'named');
	t.ok(await p.ev(`document.activeElement && document.activeElement.dataset.iname === ${JSON.stringify(d.iconPalette[12].id)}`), 'its name is ready to edit');
	const custom = d.iconPalette[12].id;
	await h.menu('Siege of the Keep begins'); await h.clickPop(`[data-icon="${custom}"]`); await p.key('Escape');
	t.eq((await byId(h, SIEGE)).icon, custom, 'usable from a card');
	await h.openSheet('icons');
	await clickSheet(p, h, '[data-k=icoReset]');
	d = await h.doc();
	t.eq(d.iconPalette.length, 12, 'back to twelve'); t.eq(d.iconPalette[0].name, 'Battle', 'the defaults');
	t.ok(!d.events.find((e) => e.id === SIEGE).icon, 'cards using a removed preset lose their icon');
	t.eq((await cardOf(h, 'The Long War')).icon, '⚔', 'cards on a default preset keep it');
	await undo(p, h);
	t.eq((await h.doc()).iconPalette.length, 13, 'reset can be undone');
});

test('icons: copy and paste keeps the icon, as a preset when one has it', async (p, h, t) => {
	await h.open(); await h.menu('Siege of the Keep begins');
	await h.clickPop('[data-newicon]'); await pick(p, 'lucide-gem');
	const custom = (await byId(h, SIEGE)).icon, n = (await h.events()).length;
	await h.focusStage();
	const c = await p.at(`${A} .evra-card[data-id="${SIEGE}"] .dt`) || await p.at(`${A} .evra-card[data-id="${SIEGE}"]`);
	await p.click(c.x, c.y); await p.sleep(100);
	await p.key('c', 'ctrl'); const st = await h.stage(); await p.move(st.l + 200, st.t + 150); await p.key('v', 'ctrl'); await p.sleep(250);
	const evs = await h.events(), pasted = evs[evs.length - 1];
	t.eq(evs.length, n + 1, 'pasted');
	t.eq(pasted.icon, custom, 'the same preset');
	t.eq((await h.doc()).iconPalette.filter((x) => x.icon === 'lucide-gem').length, 1, 'no second preset');
});

test('icons: defaults saved for new timelines carry the icon presets', async (p, h, t) => {
	await h.open(); await h.openSheet('icons');
	await clickSheet(p, h, '[data-k=icoAdd]'); await pick(p, 'lucide-gem');
	await h.openSheet('timeline');
	await clickSheet(p, h, '[data-k=tDef]');
	const saved = await p.ev(`JSON.stringify(app.plugins.plugins.evra.settings.defaults.iconPalette.map((x) => x.icon))`);
	t.ok(/lucide-gem/.test(saved), 'saved in the plugin settings');
	await p.ev(`app.commands.executeCommandById('evra:new-timeline')`); await p.sleep(800);
	const d = await h.doc();
	t.eq(d.iconPalette.length, 13, 'a new timeline starts with them');
	t.eq(d.iconPalette[12].icon, 'lucide-gem', 'including the added one');
});

test('icons: the filter picks cards by icon, "No icon" included, fades or hides, and clears', async (p, h, t) => {
	await h.open(); await h.run('fit-all'); await p.sleep(500);
	const all = await h.cardCount(), withIcon = (await h.events()).filter((e) => e.icon).length;
	await h.run('filter'); await p.sleep(200);
	t.eq(await p.ev(`document.querySelectorAll('${A} [data-r=pop] [data-fi]').length`), 13, 'No icon plus the twelve presets');
	t.ok(await p.ev(`!!document.querySelector('${A} [data-r=pop] [data-fi="⚔"] svg')`), 'chips show the icons');
	await h.clickPop('[data-fi="⚔"]'); await p.sleep(250);
	t.ok(await p.ev(`document.querySelectorAll('${A} .evra-card.dim2').length > 0`), 'fades the rest');
	t.ok(await p.ev(`!document.querySelector('${A} [data-r=fpill]').hidden`), 'pill shows');
	t.ok(/Highlighting 1 of /.test(await p.ev(`document.querySelector('${A} [data-r=fpill]').textContent`)), 'one card has swords');
	await h.clickPop('[data-f=mode][data-v=hide]'); await p.sleep(400);
	t.eq(await h.cardCount(), 1, 'hides the rest');
	await h.clickPop('[data-fi="⚔"]'); await h.clickPop('[data-fi="none"]'); await p.sleep(400);
	t.eq(await h.cardCount(), all - withIcon, '"No icon" keeps the cards without one');
	await h.clickPop('[data-fi="⚑"]'); await p.sleep(400);
	t.eq(await h.cardCount(), all - withIcon + 1, 'icons combine as "or"');
	await p.key('Escape');
	const c = await p.at(`${A} [data-r=fpill] [data-m=clear]`); await p.click(c.x, c.y); await p.sleep(400);
	t.eq(await h.cardCount(), all, 'cleared');
});

test('icons: the "Settings: icons" command opens the Icons tab', async (p, h, t) => {
	await h.open(); await h.run('settings-icons'); await p.sleep(300);
	t.ok(await p.ev(`!!document.querySelector('${A} .sheet-body [data-ipick]')`), 'the tab shows the presets');
	t.ok(await p.ev(`document.querySelector('${A} [data-tab=icons]').classList.contains('on')`), 'its tab is selected');
});
