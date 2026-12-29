(() => {
  'use strict';
  const controls = document.querySelector('.mi-tabs');
  const options = [...controls.querySelectorAll('button')];
  const panels = options.map(button => document.getElementById(button.getAttribute('aria-controls')));
  function activate(index) {
    options.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      panels[i].hidden = i !== index;
    });
  }
  function selectAnchor() {
    const match = panels.findIndex(panel => '#' + panel.id === location.hash);
    if (match >= 0) {
      activate(match);
      document.getElementById('scenarios').scrollIntoView();
    }
  }
  options.forEach((button, index) => {
    button.addEventListener('click', () => activate(index));
    button.addEventListener('keydown', event => {
      const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: options.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = options[(next + options.length) % options.length];
      target.focus();
      target.click();
    });
  });
  controls.hidden = false;
  activate(0);
  selectAnchor();
  window.addEventListener('hashchange', selectAnchor);

  for (const button of document.querySelectorAll('[data-copy]')) {
    const text = document.getElementById(button.dataset.copy);
    const label = button.textContent;
    let timer;
    button.hidden = false;
    button.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(text.textContent.trim());
        button.textContent = 'Copied ✓';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(text);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = 'Text selected. Copy manually.';
      }
      timer = setTimeout(() => { button.textContent = label; }, 3000);
    });
  }
})();
