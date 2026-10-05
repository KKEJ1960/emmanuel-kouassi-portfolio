// Assistant IA du portfolio : panneau de chat (questions + analyse d'offre), streaming SSE depuis /api/chat.
// Aucun innerHTML avec du contenu reçu : tout le texte passe par textContent / createTextNode.
import './chat.css';

const MAX_QUESTION = 500;
const MAX_OFFER = 6000;
const SUGGESTIONS = [
  'Quelles sont ses compétences en IA ?',
  'Parle-moi de la borne de satisfaction',
  'Est-il disponible en alternance ?',
];
const WELCOME =
  "Bonjour ! Je suis l'assistant IA du portfolio d'Emmanuel. Posez-moi vos questions sur son parcours, ses compétences ou ses projets, ou collez une offre d'emploi dans l'onglet « Analyser une offre ».";
const NETWORK_ERROR =
  "Impossible de joindre l'assistant pour le moment. Vous pouvez contacter Emmanuel directement par email : kouassikacouemmanuel58@gmail.com";

// Mini-portrait de l'avatar 3D (casquette violette, lunettes de dessin animé) pour le bouton
const AVATAR_ICON =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 48c1-7 6-10 14-10s13 3 14 10z" fill="#2a2531"/><circle cx="24" cy="28" r="13.5" fill="#7a4b30"/><path d="M10.5 23c0-9 6-14.5 13.5-14.5S37.5 14 37.5 23z" fill="#6b4cf2"/><rect x="9.5" y="20.5" width="29" height="5" rx="2.5" fill="#5639d4"/><circle cx="24" cy="8.5" r="2.4" fill="#6b4cf2"/><ellipse cx="18.8" cy="30" rx="4" ry="4.4" fill="#fff"/><ellipse cx="29.2" cy="30" rx="4" ry="4.4" fill="#fff"/><circle cx="19.4" cy="30.6" r="2.2" fill="#0b0b0f"/><circle cx="29.8" cy="30.6" r="2.2" fill="#0b0b0f"/><circle cx="20.2" cy="29.6" r=".8" fill="#fff"/><circle cx="30.6" cy="29.6" r=".8" fill="#fff"/><path d="M20.5 36q3.5 2.6 7 0" fill="none" stroke="#3a1f17" stroke-width="1.6" stroke-linecap="round"/></svg>';

const SPARKLE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';

/* ------------------------------------------------------------------ */
/* Markdown simple et sûr (gras, italique, code, listes, paragraphes)  */
/* ------------------------------------------------------------------ */

function appendInline(parent, text) {
  // **gras**, *italique*, `code` ; tout le reste en texte brut
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parent.append(document.createTextNode(text.slice(last, m.index)));
    const token = m[0];
    const el = document.createElement(token.startsWith('**') ? 'strong' : token.startsWith('`') ? 'code' : 'em');
    el.textContent = token.startsWith('**') ? token.slice(2, -2) : token.slice(1, -1);
    parent.append(el);
    last = m.index + token.length;
  }
  if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
}

export function renderMarkdown(container, md) {
  container.replaceChildren();
  let list = null;
  for (const raw of md.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.tagName.toLowerCase() !== type) {
        list = document.createElement(type);
        if (numbered) list.start = Number(numbered[1]);
        container.append(list);
      }
      const li = document.createElement('li');
      appendInline(li, bullet ? bullet[1] : numbered[2]);
      list.append(li);
      continue;
    }
    list = null;
    if (!line.trim()) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const p = document.createElement('p');
    if (heading) {
      const strong = document.createElement('strong');
      appendInline(strong, heading[1]);
      p.append(strong);
    } else {
      appendInline(p, line);
    }
    container.append(p);
  }
}

/* ------------------------------------------------------------------ */
/* Appel API en streaming (Server-Sent Events)                          */
/* ------------------------------------------------------------------ */

// Code propriétaire (dispense de la limite de messages), mémorisé sur l'appareil uniquement
const OWNER_KEY = 'portfolio-owner-code';
const ownerCode = () => {
  try {
    return localStorage.getItem(OWNER_KEY) || '';
  } catch {
    return '';
  }
};

async function streamChat(payload, { onDelta, signal }) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(ownerCode() ? { 'X-Owner-Code': ownerCode() } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok || !res.body) {
    let message = NETWORK_ERROR;
    try {
      message = (await res.json()).error || message;
    } catch {
      /* réponse non JSON */
    }
    throw Object.assign(new Error(message), { userMessage: message });
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const event = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const data = event.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      if (!data) continue;
      const msg = JSON.parse(data);
      if (msg.type === 'delta') onDelta(msg.text);
      else if (msg.type === 'replace') onDelta(msg.text, true); // réponse régénérée après une coupure
      else if (msg.type === 'error') throw Object.assign(new Error(msg.message), { userMessage: msg.message });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Interface                                                            */
/* ------------------------------------------------------------------ */

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v; // uniquement pour nos icônes SVG statiques
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

export function initChat({ scene, lenis } = {}) {
  /* ---------- Bouton flottant : mini-avatar + statut « en ligne » ---------- */
  const fab = el('button', { class: 'chat-fab', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'chat-panel', 'aria-label': 'Discuter avec mon avatar IA' });
  fab.append(
    el('span', { class: 'chat-fab__avatar', html: AVATAR_ICON }, el('span', { class: 'chat-fab__dot' })),
    el('span', { class: 'chat-fab__text' }, el('span', { class: 'chat-fab__label', text: 'Posez-moi une question' }), el('span', { class: 'chat-fab__sub', text: 'Mon avatar vous répond (IA)' })),
  );
  const teaser = el('div', { class: 'chat-teaser', 'aria-hidden': 'true', text: 'Une question ? Je vous réponds 👋' });

  /* ---------- Bulle de dialogue accrochée à la tête de l'avatar ---------- */
  const speech = el('div', { class: 'avatar-bubble', 'aria-hidden': 'true', 'data-lenis-prevent': '' });
  const speechContent = el('div', { class: 'avatar-bubble__content' });
  speech.append(speechContent);
  // Fondus en haut/en bas quand la réponse dépasse : on voit qu'on peut faire défiler
  const updateFades = () => {
    const c = speechContent;
    c.classList.toggle('fade-top', c.scrollTop > 4);
    c.classList.toggle('fade-bottom', c.scrollTop + c.clientHeight < c.scrollHeight - 4);
  };
  speechContent.addEventListener('scroll', updateFades, { passive: true });
  const say = (md) => {
    renderMarkdown(speechContent, md);
    speechContent.scrollTop = speechContent.scrollHeight;
    speech.classList.add('is-visible');
    updateFades();
  };
  const sayThinking = () => {
    speechContent.replaceChildren(el('span', { class: 'chat__typing' }, el('i'), el('i'), el('i')));
    speech.classList.add('is-visible');
  };

  /* ---------- Panneau ---------- */
  const panel = el('section', { class: 'chat', id: 'chat-panel', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'chat-title', 'data-lenis-prevent': '', hidden: '' });

  const resetBtn = el('button', { class: 'chat__icon-btn', type: 'button', title: 'Nouvelle conversation' });
  resetBtn.append(el('span', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>' }), el('span', { class: 'chat__reset-label', text: 'Nouvelle conversation' }));
  const closeBtn = el('button', { class: 'chat__icon-btn chat__close', type: 'button', 'aria-label': 'Fermer l’assistant', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' });

  const header = el('header', { class: 'chat__header' },
    el('span', { class: 'chat__avatar', html: SPARKLE }),
    el('div', { class: 'chat__heading' }, el('h2', { id: 'chat-title', text: 'Assistant IA' }), el('p', { text: 'Questions sur le profil d’Emmanuel' })),
    resetBtn,
    closeBtn,
  );

  // Onglets
  const tabQ = el('button', { class: 'chat__tab', type: 'button', role: 'tab', id: 'chat-tab-q', 'aria-controls': 'chat-pane-q', 'aria-selected': 'true', text: 'Questions' });
  const tabO = el('button', { class: 'chat__tab', type: 'button', role: 'tab', id: 'chat-tab-o', 'aria-controls': 'chat-pane-o', 'aria-selected': 'false', tabindex: '-1', text: 'Analyser une offre' });
  const tabs = el('div', { class: 'chat__tabs', role: 'tablist', 'aria-label': 'Mode de l’assistant' }, tabQ, tabO);

  // Volet Questions
  const log = el('div', { class: 'chat__log', role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions text' });
  const input = el('textarea', { class: 'chat__input', rows: '1', maxlength: String(MAX_QUESTION), placeholder: 'Posez votre question…', 'aria-label': 'Votre question' });
  const sendBtn = el('button', { class: 'chat__send', type: 'submit', 'aria-label': 'Envoyer', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' });
  const counter = el('span', { class: 'chat__counter', 'aria-hidden': 'true', text: `0/${MAX_QUESTION}` });
  const form = el('form', { class: 'chat__form' }, el('div', { class: 'chat__field' }, input, sendBtn), counter);
  const paneQ = el('div', { class: 'chat__pane', role: 'tabpanel', id: 'chat-pane-q', 'aria-labelledby': 'chat-tab-q' }, log, form);

  // Volet Analyse d'offre
  const offer = el('textarea', { class: 'chat__offer', maxlength: String(MAX_OFFER), placeholder: 'Collez ici le texte de l’offre d’emploi (missions, compétences demandées…)', 'aria-label': 'Texte de l’offre d’emploi' });
  const offerCount = el('span', { class: 'chat__counter', 'aria-hidden': 'true', text: `0/${MAX_OFFER}` });
  const analyzeBtn = el('button', { class: 'btn btn--primary chat__analyze', type: 'submit', text: 'Analyser' });
  const offerForm = el('form', { class: 'chat__offer-form' }, offer, el('div', { class: 'chat__offer-actions' }, offerCount, analyzeBtn));
  const offerLog = el('div', { class: 'chat__log chat__log--offer', role: 'log', 'aria-live': 'polite' });
  const paneO = el('div', { class: 'chat__pane', role: 'tabpanel', id: 'chat-pane-o', 'aria-labelledby': 'chat-tab-o', hidden: '' }, offerForm, offerLog);

  const notice = el('p', { class: 'chat__notice', text: 'Assistant IA basé sur Gemini. Les réponses peuvent contenir des erreurs. Ne partagez pas d’informations personnelles.' });

  panel.append(header, tabs, paneQ, paneO, notice);
  document.body.append(speech, teaser, fab, panel);

  /* ---------- État ---------- */
  let history = [];
  let busy = false;
  let controller = null;

  const scrollDown = (box) => (box.scrollTop = box.scrollHeight);

  function bubble(role, text = '', box = log) {
    const b = el('div', { class: `chat__msg chat__msg--${role}` });
    const content = el('div', { class: 'chat__msg-content' });
    if (role === 'user') content.textContent = text;
    else if (text) renderMarkdown(content, text);
    b.append(content);
    box.append(b);
    scrollDown(box);
    return content;
  }

  function welcome() {
    log.replaceChildren();
    bubble('model', WELCOME);
    const chips = el('div', { class: 'chat__suggestions' });
    for (const s of SUGGESTIONS) {
      const chip = el('button', { class: 'chat__chip', type: 'button', text: s });
      chip.addEventListener('click', () => ask(s));
      chips.append(chip);
    }
    log.append(chips);
  }

  function setBusy(value) {
    busy = value;
    sendBtn.disabled = value;
    analyzeBtn.disabled = value;
    log.setAttribute('aria-busy', String(value));
    offerLog.setAttribute('aria-busy', String(value));
    if (!value) scene?.setTalking(false);
  }

  /* L'avatar réfléchit (il lève les yeux), puis vous regarde en parlant */
  const think = () => {
    const h = scene?.getHeadScreen();
    if (h) scene.setFocus({ x: h.x + 120, y: Math.max(0, h.y - 220) });
    sayThinking();
  };
  const talk = () => {
    scene?.setFocus('camera');
    scene?.setTalking(true);
  };

  async function run(payload, box, onFinish) {
    const content = bubble('model', '', box);
    content.append(el('span', { class: 'chat__typing', 'aria-label': 'L’assistant est en train d’écrire' }, el('i'), el('i'), el('i')));
    let text = '';
    controller = new AbortController();
    setBusy(true);
    think();
    try {
      await streamChat(payload, {
        signal: controller.signal,
        onDelta: (delta, replace = false) => {
          if (!text) talk(); // premiers mots : il se tourne vers vous et parle
          text = replace ? delta : text + delta;
          renderMarkdown(content, text);
          say(text);
          scrollDown(box);
        },
      });
      if (!text) {
        renderMarkdown(content, NETWORK_ERROR);
        say(NETWORK_ERROR);
      } else onFinish?.(text);
    } catch (err) {
      if (err.name === 'AbortError') return;
      content.closest('.chat__msg').classList.add('chat__msg--error');
      renderMarkdown(content, err.userMessage || NETWORK_ERROR);
      say(err.userMessage || NETWORK_ERROR);
    } finally {
      if (isOpen()) scene?.setFocus('camera');
      controller = null;
      setBusy(false);
    }
  }

  function ask(question) {
    const q = question.trim().slice(0, MAX_QUESTION);
    if (!q || busy) return;
    log.querySelector('.chat__suggestions')?.remove();
    bubble('user', q);
    const sentHistory = history.slice(-6);
    run({ mode: 'question', question: q, history: sentHistory }, log, (answer) => {
      history.push({ role: 'user', text: q }, { role: 'model', text: answer.slice(0, 4000) });
      history = history.slice(-6);
    });
  }

  /* ---------- Événements ---------- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value;
    input.value = '';
    // Commande locale « /proprio CODE » (ou « /proprio off ») : jamais envoyée à l'IA
    const cmd = q.trim().match(/^\/proprio(?:\s+(\S+))?$/i);
    if (cmd) {
      let msg;
      try {
        if (!cmd[1] || cmd[1].toLowerCase() === 'off') {
          localStorage.removeItem(OWNER_KEY);
          msg = 'Mode propriétaire désactivé sur cet appareil.';
        } else {
          localStorage.setItem(OWNER_KEY, cmd[1]);
          msg = 'Code propriétaire enregistré sur cet appareil : vos messages ne sont plus limités (si le code est correct).';
        }
      } catch {
        msg = 'Impossible d’enregistrer le code sur cet appareil (stockage du navigateur indisponible).';
      }
      bubble('model', msg);
      say(msg);
      autosize();
      counter.textContent = `0/${MAX_QUESTION}`;
      return;
    }
    autosize();
    counter.textContent = `0/${MAX_QUESTION}`;
    ask(q);
  });
  const autosize = () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  };
  input.addEventListener('input', () => {
    counter.textContent = `${input.value.length}/${MAX_QUESTION}`;
    autosize();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  offer.addEventListener('input', () => (offerCount.textContent = `${offer.value.length}/${MAX_OFFER}`));
  offerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = offer.value.trim();
    if (busy) return;
    if (text.length < 30) {
      offerLog.replaceChildren();
      const c = bubble('model', 'Collez le texte complet de l’offre (au moins quelques lignes) pour lancer l’analyse.', offerLog);
      say('Collez le texte complet de l’offre (au moins quelques lignes) pour lancer l’analyse.');
      c.closest('.chat__msg').classList.add('chat__msg--error');
      return;
    }
    offerLog.replaceChildren();
    run({ mode: 'offer', offer: text.slice(0, MAX_OFFER) }, offerLog);
  });

  function selectTab(tab) {
    const isQ = tab === tabQ;
    tabQ.setAttribute('aria-selected', String(isQ));
    tabO.setAttribute('aria-selected', String(!isQ));
    tabQ.tabIndex = isQ ? 0 : -1;
    tabO.tabIndex = isQ ? -1 : 0;
    paneQ.hidden = !isQ;
    paneO.hidden = isQ;
    (isQ ? input : offer).focus();
  }
  tabQ.addEventListener('click', () => selectTab(tabQ));
  tabO.addEventListener('click', () => selectTab(tabO));
  tabs.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = document.activeElement === tabQ ? tabO : tabQ;
    next.focus();
    selectTab(next);
  });

  resetBtn.addEventListener('click', () => {
    controller?.abort();
    history = [];
    offer.value = '';
    offerCount.textContent = `0/${MAX_OFFER}`;
    offerLog.replaceChildren();
    welcome();
    say(GREETING);
    scene?.setTalking(false);
    scene?.setFocus('camera');
    selectTab(tabQ);
  });

  /* ---------- Ouverture / fermeture : « mode scène », l'avatar devient l'interlocuteur ---------- */
  const mobile = window.matchMedia('(max-width: 768px)');
  const GREETING = "Bonjour ! Je suis l'avatar IA d'Emmanuel. Posez-moi vos questions sur son parcours, ses compétences ou ses projets.";

  // La bulle suit la tête de l'avatar à chaque image
  let raf = 0;
  function placeBubble() {
    raf = requestAnimationFrame(placeBubble);
    const h = scene?.getHeadScreen();
    if (!h) return;
    const W = window.innerWidth;
    if (mobile.matches) {
      const sheetTop = panel.getBoundingClientRect().top;
      const top = Math.max(70, h.y + 70);
      speech.style.left = '16px';
      speech.style.right = '16px';
      speech.style.top = top + 'px';
      speech.style.bottom = 'auto';
      speech.style.setProperty('--bubble-max', Math.max(60, sheetTop - top - 48) + 'px'); // 28 px de marges + 20 px d'air
      speech.style.setProperty('--tail-x', Math.min(W - 60, Math.max(30, h.x - 16)) + 'px');
    } else {
      const panelLeft = panel.getBoundingClientRect().left;
      const left = Math.min(h.x + 95, panelLeft - 360);
      speech.style.left = Math.max(16, left) + 'px';
      speech.style.right = 'auto';
      speech.style.bottom = Math.max(16, window.innerHeight - h.y + 30) + 'px';
      speech.style.top = 'auto';
      speech.style.setProperty('--bubble-max', Math.max(120, h.y - 140) + 'px');
      speech.style.setProperty('--tail-x', '28px');
    }
  }

  function open() {
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    fab.setAttribute('aria-expanded', 'true');
    teaser.classList.remove('is-visible');
    document.documentElement.classList.add('chat-open');
    lenis?.stop();
    scene?.setChatMode(true);
    scene?.setFocus('camera');
    if (!busy && !speechContent.textContent) say(GREETING);
    speech.classList.add('is-visible');
    cancelAnimationFrame(raf);
    placeBubble();
    if (!mobile.matches) (paneQ.hidden ? offer : input).focus();
    else closeBtn.focus();
  }
  function close() {
    panel.classList.remove('is-open');
    speech.classList.remove('is-visible');
    fab.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('chat-open');
    lenis?.start();
    scene?.setChatMode(false);
    scene?.setTalking(false);
    scene?.setFocus(null);
    setTimeout(() => {
      if (!panel.classList.contains('is-open')) {
        panel.hidden = true;
        cancelAnimationFrame(raf);
      }
    }, 400);
    fab.focus();
  }
  const isOpen = () => panel.classList.contains('is-open');

  // Quand le visiteur écrit, l'avatar regarde le champ de saisie
  const lookAtField = (field) => () => {
    if (busy) return;
    const r = field.getBoundingClientRect();
    scene?.setFocus({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  input.addEventListener('input', lookAtField(input));
  offer.addEventListener('input', lookAtField(offer));

  fab.addEventListener('click', () => (isOpen() ? close() : open()));
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen() && !document.querySelector('dialog[open]')) close();
  });

  // Petite invitation, une fois par session, après quelques secondes
  let teased = false;
  try {
    teased = sessionStorage.getItem('chat-teased') === '1';
  } catch {
    /* stockage indisponible */
  }
  if (!teased) {
    setTimeout(() => {
      if (isOpen()) return;
      teaser.classList.add('is-visible');
      setTimeout(() => teaser.classList.remove('is-visible'), 6000);
      try {
        sessionStorage.setItem('chat-teased', '1');
      } catch {
        /* stockage indisponible */
      }
    }, 9000);
  }

  welcome();
}
