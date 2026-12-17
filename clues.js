(() => {
  'use strict';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, className, handler) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function hint(text) {
    const details = element('details', 'clue-hint');
    details.append(element('summary', '', 'Read a hint'), element('p', '', text));
    return details;
  }

  function statusLine() {
    const status = element('p', 'clue-status');
    status.setAttribute('role', 'status');
    return status;
  }

  function complete(root, message, label, next) {
    const panel = element('div', 'clue-complete');
    const success = element('p', '', message);
    success.setAttribute('role', 'status');
    const proceed = button(label, 'button', next);
    panel.append(success, proceed);
    root.append(panel);
    proceed.focus();
  }

  function dateClue(root, config, next) {
    const form = element('form', 'clue-form clue-date-form');
    const label = element('label', 'clue-label', 'Enter the month and day in four digits.');
    const format = element('span', 'clue-format', 'MMDD');
    const input = element('input', 'clue-digits');
    input.id = 'clue-date';
    label.htmlFor = input.id;
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.maxLength = 4;
    input.placeholder = '· · · ·';
    const status = statusLine();
    const keypad = element('div', 'clue-keypad');
    keypad.setAttribute('role', 'group');
    keypad.setAttribute('aria-label', 'Date keypad');
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 4);
      input.removeAttribute('aria-invalid');
      status.textContent = '';
    });

    function setDigits(value) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }

    function enterDigit(digit) {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      if (input.value.length === 4 && start === end) return;
      setDigits(input.value.slice(0, start) + digit + input.value.slice(end));
      input.setSelectionRange(start + 1, start + 1);
    }

    for (const digit of '123456789') {
      keypad.append(button(digit, 'clue-key', () => enterDigit(digit)));
    }
    const clear = button('Clear', 'clue-key clue-key-action', () => setDigits(''));
    const back = button('⌫', 'clue-key clue-key-action', () => setDigits(input.value.slice(0, -1)));
    back.setAttribute('aria-label', 'Delete last digit');
    keypad.append(clear, button('0', 'clue-key', () => enterDigit('0')), back);

    const open = element('button', 'button', 'Unlock the date');
    open.type = 'submit';
    form.append(label, format, input, keypad, open, status);
    if (config.dateHint) form.append(hint(config.dateHint));

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (input.value === String(config.anniversaryCode)) {
        form.remove();
        complete(root, 'That’s our date. The first seal is open.', 'Open the photo', next);
        return;
      }
      status.textContent = input.value.length < 4
        ? 'The lock needs four digits, month first.'
        : 'That date didn’t open it. Give it another try.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
    });
    root.append(form);
  }

  function photoClue(root, config, next) {
    // Tile values are their zero-based positions in the assembled picture.
    const order = [3, 1, 6, 0, 5, 8, 7, 2, 4];
    let selected = null;
    const intro = element('p', 'clue-instruction', 'Choose two pieces to swap them. Put the postcard back together.');
    const board = element('div', 'clue-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'Nine postcard pieces');
    const status = statusLine();
    const tools = element('div', 'clue-photo-tools');
    const showNumbers = element('label', 'clue-guide');
    const toggle = element('input');
    toggle.type = 'checkbox';
    toggle.addEventListener('change', () => board.classList.toggle('clue-numbered', toggle.checked));
    showNumbers.append(toggle, document.createTextNode(' Number guide'));
    const preview = element('details', 'clue-preview');
    const photo = element('img');
    photo.alt = config.photoAlt || 'Complete postcard picture';
    photo.src = config.photo;
    preview.append(element('summary', '', 'View original photo'), photo);
    tools.append(showNumbers, preview);

    function updateTiles() {
      for (let pos = 0; pos < order.length; pos++) {
        const tile = board.children[pos];
        const piece = order[pos];
        const image = tile.firstElementChild;
        image.style.left = (-100 * (piece % 3)) + '%';
        image.style.top = (-100 * Math.floor(piece / 3)) + '%';
        tile.lastElementChild.textContent = piece + 1;
        tile.setAttribute('aria-label', 'Position ' + (pos + 1) + ', piece ' + (piece + 1));
        tile.setAttribute('aria-pressed', String(selected === pos));
      }
    }

    function choose(pos) {
      if (selected === null) {
        selected = pos;
        status.textContent = 'Piece selected. Choose its swap partner.';
      } else if (selected === pos) {
        selected = null;
        status.textContent = 'Selection cleared.';
      } else {
        [order[selected], order[pos]] = [order[pos], order[selected]];
        selected = null;
        status.textContent = 'Pieces swapped.';
      }
      updateTiles();
      if (order.every((piece, position) => piece === position)) {
        board.replaceChildren();
        const solved = photo.cloneNode();
        solved.className = 'clue-solved-photo';
        board.replaceWith(solved);
        intro.remove();
        tools.remove();
        status.remove();
        complete(root, 'There it is, all in one piece.', 'Open the next clue', next);
      }
    }

    for (let pos = 0; pos < order.length; pos++) {
      const tile = button('', 'clue-tile', () => choose(pos));
      const fragment = element('img');
      fragment.alt = '';
      fragment.draggable = false;
      fragment.src = config.photo;
      const number = element('span', 'clue-tile-number');
      number.setAttribute('aria-hidden', 'true');
      tile.append(fragment, number);
      board.append(tile);
    }
    updateTiles();
    root.append(intro, board, tools, status);
  }

  function normalizePlace(value) {
    return String(value).normalize('NFKD').replace(/\p{M}/gu, '')
      .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function placeClue(root, config, next) {
    const form = element('form', 'clue-form clue-place-form');
    const label = element('label', 'clue-label', 'Where did we first meet?');
    const input = element('input', 'clue-place');
    input.id = 'clue-place';
    label.htmlFor = input.id;
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = 'Write the name of the place';
    const status = statusLine();
    const open = element('button', 'button', 'Check my answer');
    open.type = 'submit';
    form.append(label, input, open, status);
    if (config.placeHint) form.append(hint(config.placeHint));
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      status.textContent = '';
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      const answer = normalizePlace(input.value);
      if (answer && config.placeAnswers.some(place => normalizePlace(place) === answer)) {
        form.remove();
        complete(root, 'That’s the place. I remember it, too.', 'Continue', next);
        return;
      }
      status.textContent = answer ? 'Try another name for the place.' : 'Write a place name first.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    });
    root.append(form);
  }

  const renderers = { date: dateClue, photo: photoClue, place: placeClue };
  window.renderClue = (stage, area, config, next) => {
    const root = element('div', 'clue-stage clue-' + stage + '-stage');
    area.replaceChildren(root);
    renderers[stage](root, config, next);
  };
})();
