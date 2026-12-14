// Arrastrar notas con ratón o con el dedo (pulsación larga), con Pointer Events.
// Las zonas de destino llevan data-drop-column; las notas, data-note-id.

export interface DropTarget {
  columnId: string;
  index: number;
}

interface Options {
  noteId: string;
  onDrop: (t: DropTarget) => void;
  onStart?: () => void;
}

const LONG_PRESS_MS = 350;
const MOUSE_SLOP = 6;
const TOUCH_SLOP = 8;

export function draggable(node: HTMLElement, opts: Options) {
  let o = opts;
  let startX = 0;
  let startY = 0;
  let pointerId = -1;
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  let armed = false;
  let dragging = false;
  let ghost: HTMLElement | null = null;
  let offsetX = 0;
  let offsetY = 0;
  let lastTarget: HTMLElement | null = null;
  let scrollRaf = 0;
  let lastX = 0;
  let lastY = 0;

  function isInteractive(el: EventTarget | null) {
    return el instanceof Element && !!el.closest('button, a, input, textarea, select, [contenteditable]');
  }

  function down(e: PointerEvent) {
    if (e.button !== 0 || isInteractive(e.target) || node.dataset.dragDisabled === 'true') return;
    pointerId = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    armed = e.pointerType === 'mouse';
    if (e.pointerType !== 'mouse') {
      pressTimer = setTimeout(() => {
        armed = true;
        begin();
        navigator.vibrate?.(10);
      }, LONG_PRESS_MS);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }

  // Una vez cogida la nota, el dedo arrastra y no desplaza la página.
  function blockScroll(e: TouchEvent) {
    if (dragging || armed) e.preventDefault();
  }

  function move(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    lastX = e.clientX;
    lastY = e.clientY;
    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    if (!dragging) {
      if (e.pointerType !== 'mouse' && !armed) {
        if (dist > TOUCH_SLOP) cleanup(); // Es un desplazamiento, no una pulsación larga.
        return;
      }
      if (e.pointerType === 'mouse' && dist < MOUSE_SLOP) return;
      begin();
    }
    e.preventDefault();
    position();
    highlight();
  }

  function begin() {
    if (dragging) return;
    dragging = true;
    o.onStart?.();
    const rect = node.getBoundingClientRect();
    offsetX = startX - rect.left;
    offsetY = startY - rect.top;
    ghost = node.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.classList.add('drag-ghost');
    Object.assign(ghost.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: `${rect.width}px`,
      zIndex: '1000',
      pointerEvents: 'none',
      margin: '0'
    });
    document.body.appendChild(ghost);
    node.classList.add('drag-source');
    document.body.classList.add('dragging');
    position();
    highlight();
    autoScroll();
  }

  function position() {
    if (ghost) ghost.style.transform = `translate(${lastX - offsetX}px, ${lastY - offsetY}px) scale(1.02)`;
  }

  function targetAt(x: number, y: number): HTMLElement | null {
    const el = document.elementFromPoint(x, y);
    return (el?.closest('[data-drop-column]') as HTMLElement | null) ?? null;
  }

  function highlight() {
    const t = targetAt(lastX, lastY);
    if (t === lastTarget) return;
    lastTarget?.classList.remove('drop-over');
    t?.classList.add('drop-over');
    lastTarget = t;
  }

  /** Posición dentro de la columna: cuenta las notas que quedan antes del puntero. */
  function indexIn(target: HTMLElement, x: number, y: number): number {
    const notes = [...target.querySelectorAll<HTMLElement>('[data-note-id]')].filter((n) => n.dataset.noteId !== o.noteId);
    if (target.dataset.dropEnd === 'true') return notes.length;
    let i = 0;
    for (const n of notes) {
      const r = n.getBoundingClientRect();
      const before = r.bottom < y || (r.top <= y && y <= r.bottom && r.left + r.width / 2 < x);
      if (before) i++;
    }
    return i;
  }

  // Desplaza el tablero y la página cuando la nota se acerca a un borde.
  function autoScroll() {
    if (!dragging) return;
    const edge = 48;
    const speed = 12;
    const scroller = document.querySelector<HTMLElement>('[data-board-scroll]');
    if (scroller) {
      const r = scroller.getBoundingClientRect();
      if (lastX < r.left + edge) scroller.scrollLeft -= speed;
      else if (lastX > r.right - edge) scroller.scrollLeft += speed;
    }
    if (lastY < edge) window.scrollBy(0, -speed);
    else if (lastY > window.innerHeight - edge) window.scrollBy(0, speed);
    const list = (document.elementFromPoint(lastX, lastY)?.closest('[data-scroll-y]') as HTMLElement | null) ?? null;
    if (list) {
      const r = list.getBoundingClientRect();
      if (lastY < r.top + edge) list.scrollTop -= speed;
      else if (lastY > r.bottom - edge) list.scrollTop += speed;
    }
    scrollRaf = requestAnimationFrame(autoScroll);
  }

  function up(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    if (dragging) {
      const t = targetAt(e.clientX, e.clientY);
      if (t?.dataset.dropColumn) o.onDrop({ columnId: t.dataset.dropColumn, index: indexIn(t, e.clientX, e.clientY) });
      // Evita que el clic que sigue al soltar abra algo.
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
    }
    cleanup();
  }

  function swallow(e: Event) {
    e.stopPropagation();
    e.preventDefault();
  }

  function cancel() {
    cleanup();
  }

  function cleanup() {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
    cancelAnimationFrame(scrollRaf);
    armed = false;
    dragging = false;
    ghost?.remove();
    ghost = null;
    lastTarget?.classList.remove('drop-over');
    lastTarget = null;
    node.classList.remove('drag-source');
    document.body.classList.remove('dragging');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
  }

  // Evita el menú contextual del navegador durante la pulsación larga.
  function contextmenu(e: Event) {
    if (pressTimer || armed || dragging) e.preventDefault();
  }

  node.addEventListener('pointerdown', down);
  node.addEventListener('contextmenu', contextmenu);
  // Tiene que estar registrado antes de que empiece el toque: si no, el navegador ya decidió desplazar.
  node.addEventListener('touchmove', blockScroll, { passive: false });
  return {
    update(next: Options) {
      o = next;
    },
    destroy() {
      cleanup();
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('contextmenu', contextmenu);
      node.removeEventListener('touchmove', blockScroll);
    }
  };
}
