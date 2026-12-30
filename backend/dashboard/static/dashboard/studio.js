/*
 * Markos Portfolio Studio: menu, tabs and form helpers.
 * Every form also works without this file. Then the tabs are sections under each other.
 */
(() => {
  'use strict';
  const root = document.documentElement;
  const store = (area, key, value) => {
    try {
      if (value === undefined) return area.getItem(key);
      if (value === null) area.removeItem(key);
      else area.setItem(key, value);
    } catch {
      /* Storage can be switched off. Nothing important is kept there. */
    }
    return null;
  };
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  // Before the first paint, so the page does not jump.
  if (store(localStorage, 'studio.sidebar') === 'closed') root.dataset.sidebar = 'closed';

  // --- Menu ---------------------------------------------------------------

  function sidebar() {
    const aside = document.getElementById('studio-sidebar');
    if (!aside) return;
    const toggle = document.querySelector('button[data-toggle-sidebar]');
    const shade = document.querySelector('.sidebar-shade');
    const small = matchMedia('(max-width: 1000px)');
    const isOpen = () => (small.matches ? root.dataset.drawer === 'open' : root.dataset.sidebar !== 'closed');
    const show = () => {
      toggle.setAttribute('aria-expanded', String(isOpen()));
      shade.hidden = !(small.matches && isOpen());
    };
    const set = (open) => {
      if (small.matches) root.dataset.drawer = open ? 'open' : 'closed';
      else {
        root.dataset.sidebar = open ? 'open' : 'closed';
        store(localStorage, 'studio.sidebar', open ? 'open' : 'closed');
      }
      show();
      if (small.matches && open) aside.querySelector('a').focus();
    };
    toggle.addEventListener('click', () => set(!isOpen()));
    shade.addEventListener('click', () => set(false));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && small.matches && isOpen()) {
        set(false);
        toggle.focus();
      }
    });
    small.addEventListener('change', show);
    show();

    const groups = [...aside.querySelectorAll('details')];
    const remembered = JSON.parse(store(localStorage, 'studio.menu') || '{}');
    for (const group of groups) {
      const current = group.querySelector('[aria-current]');
      if (!current && group.dataset.name in remembered) group.open = remembered[group.dataset.name];
      group.querySelector('summary').addEventListener('click', () => {
        remembered[group.dataset.name] = !group.open; // The click is about to change it.
        store(localStorage, 'studio.menu', JSON.stringify(remembered));
      });
    }
    aside.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });

    const filter = aside.querySelector('[data-menu-filter]');
    const wasOpen = new Map();
    filter.addEventListener('input', () => {
      const text = filter.value.trim().toLowerCase();
      for (const group of groups) {
        if (!wasOpen.has(group)) wasOpen.set(group, group.open);
        let found = 0;
        for (const item of group.querySelectorAll('li')) {
          const match = `${group.dataset.name} ${item.textContent}`.toLowerCase().includes(text);
          item.hidden = !match;
          found += match;
        }
        group.hidden = !found;
        group.open = text ? found > 0 : wasOpen.get(group);
      }
      if (!text) wasOpen.clear();
    });
  }

  // --- Tabs ---------------------------------------------------------------

  function tabs(box) {
    const panels = [...box.querySelectorAll(':scope > .tab-panel')];
    const key = `studio.tab.${box.dataset.tabs}`;
    const list = make('div', 'tab-list');
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Sections of this form');
    const buttons = panels.map((panel, index) => {
      const button = make('button', 'tab', panel.dataset.label);
      button.type = 'button';
      button.id = `${panel.id}-button`;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panel.id);
      if (panel.dataset.errors !== '0') {
        const count = make('span', 'tab-errors', panel.dataset.errors);
        count.append(make('span', 'visually-hidden', ' to correct'));
        button.append(' ', count);
      }
      button.addEventListener('click', () => open(index));
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
      return button;
    });
    function open(index, focus) {
      panels.forEach((panel, other) => {
        panel.hidden = other !== index;
        buttons[other].setAttribute('aria-selected', String(other === index));
        buttons[other].tabIndex = other === index ? 0 : -1;
      });
      box.dataset.open = panels[index].id;
      if (focus) buttons[index].focus();
      buttons[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    list.addEventListener('keydown', (event) => {
      const now = buttons.indexOf(document.activeElement);
      const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: buttons.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      open((next + buttons.length) % buttons.length, true);
    });
    list.append(...buttons);
    box.prepend(list);
    // Saving brings you back to the tab you were on. A mistake opens the tab it is on.
    box.closest('form').addEventListener('submit', () => store(sessionStorage, key, box.dataset.open));
    const last = store(sessionStorage, key);
    store(sessionStorage, key, null);
    const wrong = panels.findIndex((panel) => panel.dataset.errors !== '0');
    const asked = panels.findIndex((panel) => `#${panel.id}` === location.hash || panel.id === last);
    open(Math.max(0, wrong >= 0 ? wrong : asked));
    if (location.hash.startsWith('#tab-')) history.replaceState(null, '', location.pathname + location.search);
  }

  // --- Amharic ------------------------------------------------------------

  function amharic() {
    for (const box of document.querySelectorAll('[data-amharic]')) {
      const label = document.querySelector(`label[for="${box.id}"]`);
      const english = document.getElementById(box.id.replace(/_am$/, ''));
      if (box.dataset.amharic && label) {
        const mark = make('span', `pill pill-${box.dataset.amharic}`, box.dataset.amharic === 'missing' ? 'Missing' : 'Outdated');
        label.append(' ', mark);
        box.addEventListener('input', () => {
          mark.className = 'pill pill-draft';
          mark.textContent = 'Not saved yet';
        }, { once: true });
      }
      const row = box.closest('fieldset.translation .form-row');
      if (!row || !english) continue;
      const mirror = make('div', 'english-text');
      const fill = () => {
        mirror.textContent = english.value;
        row.classList.toggle('no-english', !english.value.trim() && !box.value.trim());
      };
      row.prepend(mirror);
      english.addEventListener('input', fill);
      fill();
    }
  }

  // --- Dates --------------------------------------------------------------

  function currentRole() {
    const box = document.getElementById('id_current');
    const end = document.getElementById('id_end');
    if (!box || !end) return;
    let before = '';
    const apply = () => {
      if (box.checked && end.value) before = end.value;
      end.readOnly = box.checked;
      end.value = box.checked ? '' : end.value || before;
      end.placeholder = box.checked ? 'Present' : '2026-06';
    };
    box.addEventListener('change', apply);
    apply();
  }

  // --- Pictures -----------------------------------------------------------

  function preview(input) {
    const file = input.files[0];
    let picture = input.parentElement.querySelector('.new-picture');
    if (!file || !file.type.startsWith('image/')) return picture?.remove();
    if (!picture) {
      picture = make('figure', 'new-picture');
      picture.append(make('img'), make('figcaption'));
      input.after(picture);
    }
    const reader = new FileReader(); // A data: address, because the page only allows its own pictures.
    reader.addEventListener('load', () => {
      picture.firstChild.src = reader.result;
    });
    reader.readAsDataURL(file);
    picture.firstChild.alt = 'The picture you chose';
    picture.lastChild.textContent = `New, not saved yet: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`;
  }

  function severalPictures() {
    for (const group of document.querySelectorAll('.inline-group')) {
      if (!group.querySelector('.image-rows')) continue;
      const id = `${group.id}-several`;
      const input = make('input');
      Object.assign(input, { type: 'file', multiple: true, id, accept: 'image/jpeg,image/png,image/webp' });
      const label = make('label', '', 'Add several pictures at once');
      label.htmlFor = id;
      const box = make('p', 'several');
      box.append(label, input);
      group.querySelector('.inline-heading').after(box);
      input.addEventListener('change', () => {
        for (const file of input.files) {
          const add = group.querySelector('.add-row a');
          if (!add) break;
          add.click();
          const rows = group.querySelectorAll('.inline-related:not(.empty-form)');
          const target = rows[rows.length - 1].querySelector('input[type="file"]');
          const transfer = new DataTransfer();
          transfer.items.add(file);
          target.files = transfer.files;
          target.dispatchEvent(new Event('change', { bubbles: true }));
        }
        input.value = '';
      });
    }
  }

  // --- Names for screen readers -------------------------------------------

  /** Django leaves the delete boxes of table rows, and empty search boxes, without a name. */
  function names() {
    for (const box of document.querySelectorAll('.tabular td.delete input[type="checkbox"]:not([aria-label])')) {
      const row = box.closest('tr').querySelector('td.original p')?.firstChild?.textContent.trim();
      box.setAttribute('aria-label', row ? `Delete ${row}` : 'Delete this row');
    }
    for (const text of document.querySelectorAll('.select2-selection__rendered')) {
      const select = text.closest('.select2-container').previousElementSibling;
      const column = [...(select?.closest('td')?.classList ?? [])].find((name) => name.startsWith('field-'));
      const label = document.querySelector(`label[for="${select?.id}"]`)
        ?? (column && select.closest('table').querySelector(`th.${column.replace('field-', 'column-')}`));
      if (!label) continue;
      label.id ||= `${select.id}-name`;
      text.setAttribute('aria-labelledby', `${label.id} ${text.id}`);
      text.closest('.select2-selection').setAttribute('aria-labelledby', `${label.id} ${text.id}`);
    }
  }

  // --- Links --------------------------------------------------------------

  const EXAMPLES = {
    live: 'https://example.com', demo: 'https://demo.example.com', github: 'https://github.com/name/project',
    'frontend-repo': 'https://github.com/name/project-frontend', 'backend-repo': 'https://github.com/name/project-backend',
    'mobile-repo': 'https://github.com/name/project-mobile', 'api-docs': 'https://api.example.com/docs',
    'google-play': 'https://play.google.com/store/apps/details?id=...', 'app-store': 'https://apps.apple.com/app/...',
    youtube: 'https://www.youtube.com/watch?v=...', paper: 'https://doi.org/...', docs: 'https://docs.example.com',
  };

  function linkRow(row) {
    const type = row.querySelector('select[id$="-type"]');
    const url = row.querySelector('input[id$="-url"]');
    if (!type || !url || row.dataset.link) return;
    row.dataset.link = 'true';
    const note = make('p', 'link-problem');
    note.id = `${url.id}-problem`;
    note.setAttribute('aria-live', 'polite');
    url.after(note);
    const example = () => (url.placeholder = EXAMPLES[type.value] || 'https://');
    const check = () => {
      let good = !url.value;
      try {
        const address = new URL(url.value);
        good ||= address.protocol === 'https:' && address.hostname.includes('.') && !address.username;
      } catch {
        /* Not an address at all. */
      }
      note.textContent = good ? '' : 'Use a full address that starts with https://';
      url.toggleAttribute('aria-invalid', !good);
      if (good) url.removeAttribute('aria-describedby');
      else url.setAttribute('aria-describedby', note.id);
    };
    type.addEventListener('change', example);
    url.addEventListener('change', check);
    example();
  }

  // --- Filters of a list ---------------------------------------------------

  function filters() {
    const open = () => document.querySelectorAll('details.filter[open]');
    document.addEventListener('click', (event) => {
      for (const filter of open()) if (!filter.contains(event.target)) filter.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      for (const filter of open()) {
        filter.open = false;
        filter.querySelector('summary').focus();
      }
    });
  }

  // --- Unsaved changes ----------------------------------------------------

  function unsaved(form) {
    let changed = false;
    form.addEventListener('input', () => (changed = true));
    form.addEventListener('change', () => (changed = true));
    form.addEventListener('submit', () => (changed = false));
    addEventListener('beforeunload', (event) => {
      if (changed) event.preventDefault();
    });
  }

  const linkRows = () => document.querySelectorAll('#links-group .inline-related:not(.empty-form)').forEach(linkRow);
  document.addEventListener('DOMContentLoaded', () => {
    sidebar();
    document.querySelectorAll('[data-tabs]').forEach(tabs);
    amharic();
    currentRole();
    filters();
    severalPictures();
    linkRows();
    const forms = '.change-form.app-content:not(.popup) #content-main > form, form[data-warn-unsaved]';
    document.querySelectorAll(forms).forEach(unsaved);
    document.addEventListener('change', (event) => {
      if (event.target.matches('.change-form input[type="file"]:not([multiple])')) preview(event.target);
    });
  });
  document.addEventListener('formset:added', linkRows);
  // Queued in Django's jQuery, so it runs after the search boxes are built. That can be after "load".
  addEventListener('load', () => (window.django?.jQuery ? window.django.jQuery(names) : names()));
  document.addEventListener('formset:added', () => setTimeout(names));
})();
