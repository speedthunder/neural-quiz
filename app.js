const $ = id => document.getElementById(id);
const LETTERS = 'ABCD';
let order = [], index = 0, correct = 0;

// Fisher–Yates 洗牌
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function start() {
  order = shuffle(QUESTIONS);
  index = 0;
  correct = 0;
  $('start').hidden = true;
  $('result').hidden = true;
  $('quiz').hidden = false;
  render();
}

function render() {
  const q = order[index];
  $('count').textContent = `第 ${index + 1} / ${order.length} 題`;
  $('score').textContent = `答對 ${correct} 題`;
  $('progress').max = order.length;
  $('progress').value = index;
  $('chapter').textContent = q.chapter;
  $('question').textContent = q.text;
  $('options').replaceChildren(...q.options.map((text, i) => {
    const btn = el('button', `(${LETTERS[i]}) ${text}`, 'option');
    btn.type = 'button';
    btn.addEventListener('click', () => answer(i));
    return btn;
  }));
  $('feedback').replaceChildren();
  $('nextBtn').hidden = true;
  $('question').focus({ preventScroll: true });
}

function showFeedback(q, chosen) {
  const ok = chosen === q.answer;
  const box = el('div', '', `feedback ${ok ? 'ok' : 'bad'}`);
  box.append(
    el('strong', ok ? '✓ 這題答對了' : '✗ 這題答錯了，加油！'),
    el('p', `正確答案：(${LETTERS[q.answer]}) ${q.options[q.answer]}`, 'answer')
  );
  if (!ok) box.append(el('p', `你的答案：(${LETTERS[chosen]}) ${q.options[chosen]}`));
  if (q.note) box.append(el('p', q.note, 'note'));
  $('feedback').replaceChildren(box);
}

// 在 parent 內加一個帶樣式的元素
function add(parent, tag, className, css, text) {
  const node = el(tag, text, className);
  if (css) node.style.cssText = css;
  parent.append(node);
  return node;
}

const rand = (min, max) => min + Math.random() * (max - min);

// 答對：煙火（夜幕、升空尾焰、閃光、雙層火花、彩帶），全長 4 秒
function fireworks() {
  const sky = el('div', '', 'sky');
  // [x%, y%, 起爆延遲秒]
  const spots = [[50, 30, 0], [20, 22, .35], [80, 26, .55], [32, 55, .85], [70, 58, 1.1],
    [16, 42, 1.4], [84, 45, 1.6], [50, 18, 1.85], [30, 30, 2], [68, 32, 2]];
  spots.forEach(([x, y, delay]) => {
    const hue = Math.floor(rand(0, 360));
    const burst = add(sky, 'div', 'burst', `left:${x}%;top:${y}%;--delay:${delay}s;--hue:${hue}`);
    add(burst, 'b', 'rocket', `--rise:${100 - y}vh`);
    add(burst, 'b', 'flash');
    for (let i = 0; i < 36; i++) {
      add(burst, 'i', 'spark', `--angle:${i * 10}deg;--dist:${rand(105, 165)}px`);
    }
    for (let i = 0; i < 18; i++) {
      add(burst, 'i', 'spark inner', `--angle:${i * 20 + 10}deg;--dist:${rand(45, 80)}px;--hue:${hue + 150}`);
    }
  });
  for (let i = 0; i < 70; i++) {
    add(sky, 'i', 'confetti', `left:${rand(0, 100)}%;--hue:${rand(0, 360)};--delay:${rand(.4, 2)}s;--drift:${rand(-80, 80)}px;--spin:${rand(360, 1440)}deg`);
  }
  add(sky, 'p', 'bravo', '', '★ 答對了！★');
  return [sky];
}

// 答錯：大聲公（旋轉光芒、聲波、飛出的打氣字與星星），全長 2.6 秒
function megaphone() {
  const cheer = el('div', '', 'cheer');
  add(cheer, 'div', 'rays');
  const horn = add(cheer, 'div', 'horn');
  for (const part of ['handle', 'grip', 'cone', 'rim', 'cap']) add(horn, 'span', part);
  for (let i = 0; i < 4; i++) add(horn, 'span', 'wave', `--delay:${i * .2}s;--hue:${[20, 45, 330, 195][i]}`);
  add(cheer, 'p', 'shout', '', '加油！再接再厲！');
  ['衝啊！', '你可以！', '★', '不放棄！', '♥', '★', '讚喔！', '✦', '✦', '★'].forEach((text, i) => {
    const angle = i * Math.PI / 5 + .3;
    add(cheer, 'span', 'pep', `--x:${Math.cos(angle) * rand(110, 160)}px;--y:${Math.sin(angle) * rand(90, 150)}px;--delay:${i * .12}s;--hue:${i * 36}`, text);
  });
  return [cheer];
}

let effectTimer;
function clearEffect() {
  clearTimeout(effectTimer);
  $('effect').replaceChildren();
}

function playEffect(ok) {
  clearEffect();
  $('effect').append(...(ok ? fireworks() : megaphone()));
  effectTimer = setTimeout(clearEffect, ok ? 4000 : 2600);
}

function answer(chosen) {
  const q = order[index];
  const ok = chosen === q.answer;
  if (ok) correct++;
  [...$('options').children].forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add('right');
    else if (i === chosen) btn.classList.add('wrong');
  });
  $('score').textContent = `答對 ${correct} 題`;
  $('progress').value = index + 1;
  showFeedback(q, chosen);
  playEffect(ok);
  $('nextBtn').textContent = index + 1 < order.length ? '下一題' : '看成績';
  $('nextBtn').hidden = false;
  $('nextBtn').focus({ preventScroll: true });
  $('nextBtn').scrollIntoView({ block: 'nearest' });
}

function next() {
  clearEffect();
  index++;
  if (index < order.length) render();
  else finish();
  window.scrollTo(0, 0);
}

function finish() {
  $('quiz').hidden = true;
  $('result').hidden = false;
  $('resultTitle').textContent = `得分 ${Math.round(correct / order.length * 100)} 分`;
  $('resultText').textContent = `共 ${order.length} 題，答對 ${correct} 題，答錯 ${order.length - correct} 題。`;
  $('resultTitle').focus({ preventScroll: true });
}

$('nextBtn').addEventListener('click', next);
$('startBtn').addEventListener('click', start);
$('againBtn').addEventListener('click', start);
