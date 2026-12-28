(() => {
  'use strict';
  const counters = [...document.querySelectorAll('[data-public-stat]')];
  const status = document.querySelector('[data-stats-status]');
  if (!counters.length || !status) return;
  const unavailable = () => {
    counters.forEach(node => { node.textContent = '—'; });
    status.textContent = 'Statistics temporarily unavailable.';
    status.hidden = false;
  };
  let endpoint;
  try {
    const collector = new URL(window.SSG_CONFIG?.analyticsEndpoint);
    if (collector.protocol !== 'https:' || collector.username || collector.password || collector.pathname !== '/api/events') throw new Error();
    endpoint = new URL('/api/public-stats', collector.origin);
  } catch { unavailable(); return; }
  const raw = location.pathname.replace(/\/$/, '').split('/').pop() || 'index';
  const page = /^MiSAIL(?:-dataset)?(?:\.html)?$/.test(raw) ? '/misail.html' : '/' + (raw.endsWith('.html') ? raw : raw + '.html');
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  fetch(endpoint.href, {mode:'cors', credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal})
    .then(response => { if (!response.ok) throw new Error(); return response.json(); })
    .then(data => {
      if (data.version !== 1) throw new Error();
      const values = {
        siteViews: data.totals?.pageViews,
        pageViews: data.pages?.[page],
        datasetClicks: data.totals?.datasetDownloadClicks,
        panolampClicks: data.resources?.panolamp?.downloadClicks,
        misailClicks: data.resources?.MiSAIL?.downloadClicks,
        softwareClicks: data.resources?.holochantwin?.repositoryClicks
      };
      for (const node of counters) {
        const key = node.dataset.publicStat;
        if (key === 'misailClicks' && !count(values[key])) continue;
        if (!count(values[key])) throw new Error();
        node.textContent = values[key].toLocaleString('en-US');
        if (key === 'misailClicks') node.closest('.usage-stat').hidden = false;
      }
      status.textContent = '';
      status.hidden = true;
    }).catch(unavailable).finally(() => clearTimeout(timeout));
})();
