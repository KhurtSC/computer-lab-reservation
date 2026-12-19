import { addPartOptions, api, describe } from './api.js';
import { requirePage } from './session.js';

await requirePage('student');

const form = document.querySelector('#report');
const message = document.querySelector('#message');
const state = document.querySelector('#state');
const list = document.querySelector('#issues');

async function fillComputers() {
  try {
    const computers = await api('/api/computers');
    form.elements.computerId.append(
      ...computers.map(({ id, name }) => new Option(name, id))
    );
  } catch {
    message.textContent = 'Could not load the computers. Please reload the page.';
  }
}

// The Part box only shows for a hardware problem. While hidden it is also disabled,
// so it is not required and not sent.
const { category, part } = form.elements;
const partField = form.querySelector('.part-field');
addPartOptions(part);

function showPart() {
  const isHardware = category.value === 'hardware';
  partField.hidden = !isHardware;
  part.disabled = !isHardware;
}
category.addEventListener('change', showPart);

function loadIssues() {
  state.textContent = 'Loading…';
  list.setAttribute('aria-busy', 'true');
  api('/api/issues')
    .then((issues) => {
      list.replaceChildren(...issues.map(describe));
      state.textContent = issues.length ? '' : 'No reports yet.';
    })
    .catch((error) => {
      state.textContent = error.message;
    })
    .finally(() => list.removeAttribute('aria-busy'));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  message.textContent = 'Sending…';
  try {
    const body = Object.fromEntries(new FormData(form));
    await api('/api/issues', { method: 'POST', body });
    form.reset();
    showPart();
    message.textContent = 'Report sent.';
    loadIssues();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

fillComputers();
loadIssues();