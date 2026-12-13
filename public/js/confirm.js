// A styled "Are you sure?" box, used instead of the browser's confirm().
// It uses the built-in <dialog> element, so focus stays inside it, Esc cancels,
// and focus returns to the button that opened it.
//
//   if (await confirmDialog({ title: 'Delete this issue?', detail: 'Lab 1 - PC 01' })) { ... }

let dialog;
let resolveAnswer = () => {};

const TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-12M9 7V4.8A.8.8 0 0 1 9.8 4h4.4a.8.8 0 0 1 .8.8V7"/></svg>';

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'confirm';
  dialog.setAttribute('aria-labelledby', 'confirm-title');
  dialog.setAttribute('aria-describedby', 'confirm-text');
  // Fixed markup only; every piece of text is set with textContent below.
  dialog.innerHTML = `
    <form method="dialog">
      <span class="confirm-icon">${TRASH}</span>
      <h2 id="confirm-title"></h2>
      <div id="confirm-text">
        <p class="confirm-message"></p>
        <p class="confirm-detail"></p>
      </div>
      <div class="confirm-actions">
        <button value="cancel" class="confirm-cancel" autofocus>Cancel</button>
        <button value="ok" class="confirm-ok"></button>
      </div>
    </form>`;

  dialog.addEventListener('close', () => {
    resolveAnswer(dialog.returnValue === 'ok');
    dialog.returnValue = '';
  });
  // A click on the dark backdrop (outside the box) cancels.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close('cancel');
  });
  document.body.append(dialog);
}

// Turns a button into a small trash-can icon button. label is read out by screen readers
// and shown as a tooltip, for example 'Delete issue'.
export function makeTrashButton(button, label) {
  button.className = 'icon-button';
  button.innerHTML = TRASH; // fixed icon markup, no user text
  button.setAttribute('aria-label', label);
  button.title = label;
  return button;
}

export function confirmDialog({
  title = 'Are you sure?',
  message = 'This cannot be undone.',
  detail = '',
  confirmLabel = 'Delete',
} = {}) {
  if (!dialog) build();
  dialog.querySelector('#confirm-title').textContent = title;
  dialog.querySelector('.confirm-message').textContent = message;
  const detailText = dialog.querySelector('.confirm-detail');
  detailText.textContent = detail;
  detailText.hidden = !detail;
  dialog.querySelector('.confirm-ok').textContent = confirmLabel;

  return new Promise((resolve) => {
    resolveAnswer = resolve;
    dialog.showModal();
    dialog.querySelector('.confirm-cancel').focus(); // the safe choice is selected first
  });
}
