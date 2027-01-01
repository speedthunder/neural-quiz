// 題庫搜尋：相似題排序（英文詞＋中文雙字元比對，少見的詞權重較高）
const SYNONYMS = [
  ['生成對抗網路', 'gan'], ['生成對抗網絡', 'gan'], ['大型語言模型', 'llm'], ['大語言模型', 'llm'],
  ['深度偽造', 'deepfake'], ['神經風格轉移', 'nst'], ['自然語言生成', 'nlg'], ['自然語言理解', 'nlu'],
  ['影像', '圖像'], ['圖片', '圖像'], ['資料', '數據']
];
const tidy = s => s.normalize('NFKC').toLowerCase();
const unify = s => SYNONYMS.reduce((t, [from, to]) => t.replaceAll(from, ` ${to} `), tidy(s)).replace(/ (圖像|數據) /g, '$1');

// 拆成搜尋單位：英數整詞；中文每兩字一組（單一字則保留單字）
function units(s) {
  const out = new Set();
  for (const run of s.match(/[a-z0-9]+|\p{Script=Han}+/gu) || []) {
    if (/^[a-z0-9]/.test(run) || run.length < 3) out.add(run);
    else for (let i = 0; i < run.length - 1; i++) out.add(run.slice(i, i + 2));
  }
  return [...out];
}

// 同時保留原文與統一用語，打一半的詞也找得到
const both = s => `${tidy(s)}|${unify(s)}`;
const INDEX = QUESTIONS.map(q => {
  const fields = [
    [both(q.text), 3],
    [both(q.options[q.answer]), 3],
    [both(q.options.join('|')), 1],
    [both(`${q.id}|${q.chapter}|${q.note}`), 1]
  ];
  return { q, fields, all: fields.map(f => f[0]).join('|') };
});

function search(query) {
  const phrase = tidy(query).trim();
  const terms = units(unify(query)).map(u => {
    const df = INDEX.filter(d => d.all.includes(u)).length;
    // 題庫沒有的字（多半是口語贅字）只算低權重，避免整句被判為不相似
    return { u, weight: df ? Math.log(1 + INDEX.length / df) : .5 };
  });
  const total = terms.reduce((sum, t) => sum + t.weight, 0);
  if (!total) return [];
  const hits = INDEX.map(({ q, fields, all }) => {
    let score = 0, covered = 0;
    for (const { u, weight } of terms) {
      if (!all.includes(u)) continue;
      covered += weight;
      score += weight * Math.max(...fields.map(([text, w]) => text.includes(u) ? w : 0));
    }
    // 整句原樣出現時優先
    if (fields[0][0].includes(phrase) || fields[1][0].includes(phrase)) score += total * 2;
    // 輸入題號或章號（CH07-3、CH07）時直接列出該題或該章
    if (phrase.length > 2 && tidy(q.id).startsWith(phrase)) score += total * 20;
    return { q, score, coverage: covered / total };
  }).filter(h => h.coverage >= .2).sort((a, b) => b.score - a.score);
  return hits.filter(h => h.score >= hits[0].score * .25).map(h => h.q);
}

// 把符合的字標起來（用 DOM 節點組成，不用 innerHTML）
function marked(tag, text, className, terms) {
  const node = el(tag, '', className);
  const low = text.toLowerCase();
  const on = new Array(text.length).fill(false);
  for (const u of terms) {
    for (let i = low.indexOf(u); i >= 0; i = low.indexOf(u, i + 1)) on.fill(true, i, i + u.length);
  }
  for (let i = 0; i < text.length;) {
    let j = i;
    while (j < text.length && on[j] === on[i]) j++;
    const part = text.slice(i, j);
    node.append(on[i] ? el('mark', part) : part);
    i = j;
  }
  return node;
}

function renderSearch() {
  const query = $('searchInput').value;
  const found = search(query);
  const terms = [...new Set([...units(tidy(query)), ...units(unify(query))])];
  $('searchStatus').textContent = !query.trim() ? '輸入關鍵字，或貼上整句題目'
    : found.length ? `找到 ${found.length} 題，最相似的在最前面` : '找不到相似題目，換個關鍵字試試';
  $('searchResults').replaceChildren(...found.map(q => {
    const item = el('li');
    item.append(
      el('p', q.id, 'chapter'),
      marked('p', q.text, 'hit', terms),
      marked('p', `(${LETTERS[q.answer]}) ${q.options[q.answer]}`, 'hit-answer', terms)
    );
    if (q.note) item.append(el('p', q.note, 'note'));
    const more = el('details');
    more.append(el('summary', '全部選項'), ...q.options.map((o, i) => el('p', `(${LETTERS[i]}) ${o}`)));
    item.append(more);
    return item;
  }));
  $('searchResults').scrollTop = 0;
}

// 3 秒內連點標題 5 下開啟
let taps = [];
document.querySelector('h1').addEventListener('click', () => {
  const now = Date.now();
  taps = [...taps.filter(t => now - t < 3000), now];
  if (taps.length < 5) return;
  taps = [];
  clearEffect();
  renderSearch();
  $('searchBox').showModal();
  $('searchInput').focus();
  $('searchInput').select();
});

// 注音組字中先不搜尋，選字完成再更新
$('searchInput').addEventListener('input', e => { if (!e.isComposing) renderSearch(); });
$('searchInput').addEventListener('compositionend', renderSearch);
// Esc：有字先清空，沒字才關閉
$('searchInput').addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.isComposing || !e.target.value) return;
  e.preventDefault();
  e.target.value = '';
  renderSearch();
});
$('searchClose').addEventListener('click', () => $('searchBox').close());
