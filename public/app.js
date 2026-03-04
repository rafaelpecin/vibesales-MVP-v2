const urlInput = document.getElementById('url-input');
const seoBtn = document.getElementById('seo-btn');
const adsBtn = document.getElementById('ads-btn');
const statusEl = document.getElementById('status');
const metaEl = document.getElementById('meta');
const gaugesEl = document.getElementById('gauges');
const gaugeCurrentFill = document.getElementById('gauge-current-fill');
const gaugeProjectedFill = document.getElementById('gauge-projected-fill');
const gaugeCurrentLabel = document.getElementById('gauge-current-label');
const gaugeProjectedLabel = document.getElementById('gauge-projected-label');
const gaugeCurrentDesc = document.getElementById('gauge-current-desc');
const gaugeProjectedDesc = document.getElementById('gauge-projected-desc');
const keywordsEl = document.getElementById('keywords');
const suggestionsEl = document.getElementById('suggestions');

function setStatus(message, type = '') {
  statusEl.textContent = message || '';
  statusEl.className = `status${type ? ' ' + type : ''}`;
}

function setLoading(isLoading, label) {
  if (isLoading) {
    setStatus(label ?? 'Working with Gemini...', '');
  } else if (!statusEl.textContent) {
    setStatus('', '');
  }
  seoBtn.disabled = isLoading;
  adsBtn.disabled = isLoading;
}

async function callApi(endpoint, url) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  });

  if (!res.ok) {
    let details = '';
    try {
      const data = await res.json();
      details = data.error || data.details || res.statusText;
    } catch (_) {
      details = res.statusText;
    }
    throw new Error(details || 'Request failed');
  }

  return res.json();
}

function clampScore(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  return Math.max(0, Math.min(100, n));
}

function renderGauges(structured, type) {
  if (!structured || !Array.isArray(structured.current_score) || !Array.isArray(structured.projected_score)) {
    gaugesEl.classList.add('hidden');
    return;
  }

  const curScore = clampScore(structured.current_score[0]);
  const curDesc = structured.current_score[1] || '';
  const projScore = clampScore(structured.projected_score[0]);
  const projDesc = structured.projected_score[1] || '';

  // Only show gauges for SEO or when scores are present
  if (curScore === null || projScore === null) {
    gaugesEl.classList.add('hidden');
    return;
  }

  gaugesEl.classList.remove('hidden');
  gaugeCurrentFill.style.width = `${curScore}%`;
  gaugeProjectedFill.style.width = `${projScore}%`;
  gaugeCurrentLabel.textContent = `${curScore.toFixed(0)} / 100`;
  gaugeProjectedLabel.textContent = `${projScore.toFixed(0)} / 100`;
  gaugeCurrentDesc.textContent = curDesc;
  gaugeProjectedDesc.textContent = projDesc;
}

function renderSuggestions(structured) {
  suggestionsEl.innerHTML = '';

  if (!structured || !Array.isArray(structured.suggestions)) {
    return;
  }

  structured.suggestions.forEach((entry) => {
    if (!Array.isArray(entry) || entry.length < 2) return;
    const [topicTitle, items] = entry;
    if (!topicTitle || !Array.isArray(items) || items.length === 0) return;

    const topicDiv = document.createElement('div');
    topicDiv.className = 'suggestion-topic';

    const h3 = document.createElement('h3');
    h3.className = 'suggestion-title';
    h3.textContent = topicTitle;
    topicDiv.appendChild(h3);

    const ul = document.createElement('ul');
    ul.className = 'suggestion-list';
    items.forEach((it) => {
      if (!it) return;
      const li = document.createElement('li');
      li.textContent = it;
      ul.appendChild(li);
    });

    topicDiv.appendChild(ul);
    suggestionsEl.appendChild(topicDiv);
  });
}

function renderKeywords(structured, type) {
  keywordsEl.innerHTML = '';
  keywordsEl.classList.add('hidden');

  if (type !== 'ads') {
    return;
  }

  if (!structured || !Array.isArray(structured.keywords) || structured.keywords.length === 0) {
    return;
  }

  keywordsEl.classList.remove('hidden');

  const title = document.createElement('div');
  title.className = 'keywords-title';
  title.textContent = 'Relevant keywords';

  const wrap = document.createElement('div');
  wrap.className = 'keyword-chips';

  structured.keywords.forEach((kw) => {
    if (!kw) return;
    const chip = document.createElement('span');
    chip.className = 'keyword-chip';
    chip.textContent = kw;
    wrap.appendChild(chip);
  });

  keywordsEl.appendChild(title);
  keywordsEl.appendChild(wrap);
}

function renderMeta(data) {
  if (!data) {
    metaEl.textContent = '';
    return;
  }
  const bits = [];
  if (data.url) bits.push(`URL: ${data.url}`);
  if (data.page?.title) bits.push(`Title: ${data.page.title}`);
  if (data.page?.metaDescription) bits.push(`Meta: ${data.page.metaDescription}`);
  if (data.language?.name) bits.push(`Lang: ${data.language.name}`);
  metaEl.innerHTML = bits.map((b) => `<span>${b}</span>`).join('');
}

async function handleClick(type) {
  const rawUrl = urlInput.value.trim();
  if (!rawUrl) {
    setStatus('Please enter a URL first.', 'error');
    return;
  }

  let urlToUse = rawUrl;
  if (!/^https?:\/\//i.test(urlToUse)) {
    urlToUse = 'https://' + urlToUse;
  }

  const endpoint = type === 'seo' ? '/api/seo-suggestions' : '/api/ad-suggestions';
  setLoading(true, type === 'seo' ? 'Analyzing page for SEO...' : 'Generating ad ideas...');
  suggestionsEl.innerHTML = '';
  gaugesEl.classList.add('hidden');
  metaEl.textContent = '';
  keywordsEl.innerHTML = '';
  keywordsEl.classList.add('hidden');

  try {
    const data = await callApi(endpoint, urlToUse);
    renderMeta(data);
    renderGauges(data.structured, type);
    renderKeywords(data.structured, type);
    renderSuggestions(data.structured);
    setStatus('Done.', 'success');
  } catch (err) {
    console.error(err);
    setStatus(`Error: ${err.message || 'Request failed.'}`, 'error');
  } finally {
    setLoading(false);
  }
}

seoBtn.addEventListener('click', () => handleClick('seo'));
adsBtn.addEventListener('click', () => handleClick('ads'));

urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    handleClick('seo');
  }
});

