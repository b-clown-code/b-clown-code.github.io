// Browser controller for the front panel (switch mode) in src/components/cpu/FrontPanel.astro.
// All machine behaviour comes from src/lib/cpu/single.ts; this file only keeps the switches, the log and the drawing.
import { decode, bin } from '../lib/cpu/isa';
import { panelPowerOn, clockIn, CHALLENGES, type PanelState, type Effect } from '../lib/cpu/single';
import { seg7 } from './seg7';

const LOG_MAX = 40;

export function mountPanel(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const $$ = <T extends Element = HTMLElement>(sel: string) => [...root.querySelectorAll(sel)] as T[];

  let s: PanelState = panelPowerOn();
  let sw = 0;
  let last: Effect | null = null;
  const log: { n: number; word: number; text: string; eff: Effect }[] = [];
  const solved = new Map<string, number>();
  const drawSeg = seg7($('[data-fp-seg7]'));
  const switches = $$<HTMLButtonElement>('[data-sw]');
  const leds = $$<HTMLElement>('[data-ld]');

  // Build challenge items once so open Hint <details> elements stay open across switch clicks.
  const chItems = new Map<string, { li: HTMLLIElement; status: HTMLElement }>();
  $('[data-fp-ch]').replaceChildren(...CHALLENGES.map((c) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="ch-led" aria-hidden="true"></span><div><p class="ch-t"></p><p class="ch-g"></p><p class="ch-s"></p><details><summary>Hint</summary><p></p></details></div>`;
    li.querySelector('.ch-t')!.textContent = c.title;
    li.querySelector('.ch-g')!.textContent = c.goal;
    li.querySelector('details p')!.textContent = c.hint;
    const status = li.querySelector<HTMLElement>('.ch-s')!;
    chItems.set(c.id, { li, status });
    return li;
  }));

  const fieldsHtml = (w: number) => {
    const b = bin(w, 16);
    return `<span class="c-f">${b.slice(0, 5)}</span> <span class="c-t">${b.slice(5, 8)}</span> <span class="c-i">${b.slice(8, 10)}</span><span class="c-a">${b.slice(10, 13)}</span><span class="c-b">${b.slice(13)}</span>`;
  };

  function render() {
    switches.forEach((b) => {
      const on = ((sw >> Number(b.dataset.sw)) & 1) === 1;
      b.setAttribute('aria-checked', String(on));
    });
    leds.forEach((l) => {
      l.classList.toggle('on', ((sw >> Number(l.dataset.ld)) & 1) === 1);
    });
    const d = decode(sw);
    $('[data-fp-asm]').textContent = d.text;
    $('[data-fp-bits]').innerHTML = fieldsHtml(sw);
    $('[data-fp-next]').textContent = sw === 0 ? 'Press BTNC: NOP, no effect' : `Press BTNC: ${clockIn(s, sw).effect.text}`;
    drawSeg(s.display, `Seven-segment display showing ${s.display}`);

    const led = (k: string, on: boolean) => $(`[data-fp-led="${k}"]`).classList.toggle('on', on);
    led('wr', last?.wrote !== undefined);
    led('mem', last?.memAddr !== undefined);
    led('unst', !!last?.unstable);

    $('[data-fp-regs]').replaceChildren(...s.regs.map((v, r) => {
      const li = document.createElement('li');
      if (last?.wrote === r) li.className = 'w';
      li.innerHTML = `<span class="rn">R${r}</span><span class="rv">${v}<small>${bin(v, 8)}</small></span>`;
      return li;
    }));

    const memEntries: HTMLLIElement[] = [];
    s.mem.forEach((v, addr) => {
      if (v === 0 && last?.memAddr !== addr) return;
      const li = document.createElement('li');
      if (last?.memAddr === addr) li.className = 'w';
      li.innerHTML = `<span class="rn">M[${addr}]</span><span class="rv">${v}</span>`;
      memEntries.push(li);
    });
    $('[data-fp-mem]').replaceChildren(...memEntries);

    $('[data-fp-count]').textContent = `${s.clocks} press${s.clocks === 1 ? '' : 'es'}`;
    $('[data-fp-log]').replaceChildren(...log.map((e) => {
      const li = document.createElement('li');
      if (e.eff.unstable) li.className = 'unst'; else if (e.eff.noEffect) li.className = 'nop';
      li.innerHTML = `<span class="lg-n">${e.n}</span><span class="lg-w">${bin(e.word, 16).replace(/(\d{4})(?=\d)/g, '$1 ')}</span><span class="lg-a"></span><span class="lg-e"></span>`;
      li.querySelector('.lg-a')!.textContent = decode(e.word).text;
      li.querySelector('.lg-e')!.textContent = e.text;
      return li;
    }));

    for (const c of CHALLENGES) {
      const item = chItems.get(c.id)!;
      const at = solved.get(c.id);
      item.li.classList.toggle('done', at !== undefined);
      item.status.textContent = at !== undefined ? `Solved in ${at} press${at === 1 ? '' : 'es'} (par ${c.par}).` : `Par: ${c.par} presses.`;
    }
    $('[data-fp-score]').textContent = `${solved.size} of ${CHALLENGES.length} solved`;
  }

  function clock() {
    const r = clockIn(s, sw);
    s = r.state; last = r.effect;
    log.unshift({ n: s.clocks, word: sw, text: r.effect.text, eff: r.effect });
    if (log.length > LOG_MAX) log.pop();
    for (const c of CHALLENGES) if (!solved.has(c.id) && c.done(s)) solved.set(c.id, s.clocks);
    render();
    const btn = $<HTMLButtonElement>('[data-fp="clock"]');
    btn.classList.remove('flash'); void btn.offsetWidth; btn.classList.add('flash');
  }

  function setWord(text: string): boolean {
    const t = text.trim().replace(/[\s_]/g, '');
    let w: number | null = null;
    if (/^(?:0b)?[01]{16}$/i.test(t)) w = parseInt(t.replace(/^0b/i, ''), 2);
    else if (/^0x[0-9a-f]{1,4}$/i.test(t)) w = parseInt(t.slice(2), 16);
    const err = $('[data-fp-err]');
    if (w === null) { err.textContent = 'Enter 16 binary digits (spaces or 0b allowed) or a hex word such as 0x412A.'; return false; }
    err.textContent = '';
    sw = w; render();
    return true;
  }

  root.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    const b = t.closest<HTMLButtonElement>('[data-sw]');
    if (b) { sw ^= 1 << Number(b.dataset.sw); render(); return; }
    const fnRow = t.closest<HTMLElement>('[data-fp-funct]');
    if (fnRow?.dataset.fpFunct) {
      const f = parseInt(fnRow.dataset.fpFunct, 2) & 0x1f;
      sw = (f << 11) | (sw & 0x07ff);
      render();
      return;
    }
    const act = t.closest<HTMLElement>('[data-fp]')?.dataset.fp;
    if (act === 'clock') clock();
    else if (act === 'zero') { sw = 0; render(); }
    else if (act === 'power') { s = panelPowerOn(); last = null; log.length = 0; render(); }
  });
  $<HTMLFormElement>('[data-fp-form]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const input = $<HTMLInputElement>('[data-fp-word]');
    if (setWord(input.value)) input.select();
  });
  // Arrow keys move between switches, like a radio group; Space or Enter toggles (native button behaviour).
  $('[data-fp-sws]').addEventListener('keydown', (ev) => {
    const i = switches.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    ev.preventDefault(); ev.stopPropagation();
    switches[(i + d + switches.length) % switches.length].focus();
  });

  render();
}
