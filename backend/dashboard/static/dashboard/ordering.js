/*
 * Reordering for lists and for rows inside a form. Drag with the grip, or use the up and down
 * buttons from the keyboard. Both only fill in the "order" boxes; Save stores the result.
 */
(() => {
  'use strict';
  const rowsIn = (row) =>
    [...row.parentElement.children].filter((item) => item.dataset.sortable && !item.classList.contains('empty-form'));
  const orderOf = (row) => row.querySelector('input.order-field');

  /** Gives the numbers already in use to the rows in their new sequence. Works on a filtered list too. */
  function renumber(rows) {
    let last = -1;
    const used = rows.map((row) => orderOf(row).value).filter((value) => value !== '').map(Number).sort((a, b) => a - b);
    rows.forEach((row, index) => {
      const value = Math.max(used[index] ?? last + 10, last + 1);
      orderOf(row).value = String(value);
      last = value;
    });
  }

  /** Marks the first published screenshot, which is the one on the project card. */
  function markCover(row) {
    if (!row.closest('#images-group')) return;
    const rows = rowsIn(row).filter((item) => !item.querySelector('.delete input:checked'));
    const cover = rows.find((item) => item.querySelector('[id$="-published"]')?.checked);
    for (const item of rowsIn(row)) {
      item.classList.toggle('is-cover', item === cover);
      item.querySelector('.cover-badge').hidden = item !== cover;
      item.querySelector('.cover-button').hidden = item === cover;
    }
  }

  function addCoverTools(row) {
    const heading = row.querySelector('h3');
    const badge = document.createElement('span');
    badge.className = 'pill pill-published cover-badge';
    badge.textContent = 'Cover';
    const choose = button('Use as cover', 'Use as cover', () => {
      const first = rowsIn(row)[0];
      if (first !== row) first.before(row);
      renumber(rowsIn(row));
      const published = row.querySelector('[id$="-published"]');
      if (published && !published.checked) {
        published.checked = true; // The cover has to be public. The description is still required to save it.
        published.dispatchEvent(new Event('change', { bubbles: true }));
      }
      markCover(row);
      row.scrollIntoView({ block: 'nearest' });
      row.querySelector('input:not([type="hidden"])')?.focus();
    });
    choose.className = 'cover-button btn';
    heading.append(badge, choose);
    row.addEventListener('change', () => markCover(row));
  }

  function button(text, label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = text;
    element.setAttribute('aria-label', label);
    element.title = label;
    if (action) element.addEventListener('click', action);
    return element;
  }

  function move(row, step, control) {
    const rows = rowsIn(row);
    const other = rows[rows.indexOf(row) + step];
    if (!other) return;
    if (step < 0) other.before(row);
    else other.after(row);
    renumber(rowsIn(row));
    markCover(row);
    control.focus();
  }

  function prepare(row) {
    const input = orderOf(row);
    if (!input || row.dataset.sortable || row.classList.contains('empty-form')) return;
    row.dataset.sortable = 'true';
    const tools = document.createElement('span');
    tools.className = 'order-tools';
    const up = button('▲', 'Move up', () => move(row, -1, up));
    const down = button('▼', 'Move down', () => move(row, 1, down));
    const grip = button('⠿', 'Drag to reorder');
    grip.className = 'grip';
    grip.tabIndex = -1; // The arrow buttons do the same from the keyboard.
    grip.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      row.classList.add('is-moving');
      const drag = (moving) => {
        const target = rowsIn(row).find((item) => {
          const box = item.getBoundingClientRect();
          return item !== row && moving.clientY > box.top && moving.clientY < box.bottom;
        });
        if (!target) return;
        const box = target.getBoundingClientRect();
        if (moving.clientY < box.top + box.height / 2) target.before(row);
        else target.after(row);
      };
      const stop = () => {
        document.removeEventListener('pointermove', drag);
        document.removeEventListener('pointerup', stop);
        document.removeEventListener('pointercancel', stop);
        row.classList.remove('is-moving');
        renumber(rowsIn(row));
        markCover(row);
      };
      // On the document, because moving the row in the page would end a pointer capture on the grip.
      document.addEventListener('pointermove', drag);
      document.addEventListener('pointerup', stop);
      document.addEventListener('pointercancel', stop);
    });
    tools.append(grip, up, down);
    input.after(tools);
    if (row.closest('#images-group')) addCoverTools(row);
  }

  const selector = '#result_list tbody tr, .tabular tr.form-row, .inline-group .inline-related:not(.tabular)';
  const prepareAll = () => {
    document.querySelectorAll(selector).forEach(prepare);
    const image = document.querySelector('#images-group [data-sortable]');
    if (image) markCover(image);
  };
  document.addEventListener('DOMContentLoaded', prepareAll);
  document.addEventListener('formset:added', prepareAll);
})();
