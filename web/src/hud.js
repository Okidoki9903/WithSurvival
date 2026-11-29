// DOM HUD: resources, chapter, story banner, in-world labels.
import * as THREE from 'three';
import { CHAPTERS, SPEAKERS } from './story.js';

const v = new THREE.Vector3();

export class HUD {
  constructor() {
    this.money = {
      cash: document.querySelector('[data-k="cash"] b'),
      wood: document.querySelector('[data-k="wood"] b'),
      meat: document.querySelector('[data-k="meat"] b'),
      gold: document.querySelector('[data-k="gold"] b'),
    };
    this.rows = {
      cash: document.querySelector('[data-k="cash"]'),
      wood: document.querySelector('[data-k="wood"]'),
      meat: document.querySelector('[data-k="meat"]'),
      gold: document.querySelector('[data-k="gold"]'),
    };
    this.chapter = document.getElementById('chapter-pill');
    this.banner = document.getElementById('banner');
    this.bannerKicker = document.getElementById('banner-kicker');
    this.bannerTitle = document.getElementById('banner-title');
    this.bannerText = document.getElementById('banner-text');
    this.labels = document.getElementById('labels');
    this.journalList = document.getElementById('journal-list');
    this.badge = document.getElementById('journal-badge');
    this.soundBtn = document.getElementById('btn-sound');
    this.shown = { cash: -1, wood: -1, meat: -1, gold: -1 };
    this.bannerKey = '';
    this.journalKey = '';
  }

  sync(game, camera, width, height) {
    for (const key of Object.keys(this.money)) {
      const value = game.resources[key] | 0;
      if (this.shown[key] !== value) {
        this.money[key].textContent = String(value);
        if (this.shown[key] !== -1 && game.bump === key) {
          const row = this.rows[key];
          row.classList.remove('bump');
          void row.offsetWidth;
          row.classList.add('bump');
        }
        this.shown[key] = value;
      }
    }
    if (game.bump && this.shown[game.bump] === (game.resources[game.bump] | 0)) game.bump = '';

    const chapter = CHAPTERS[game.chapter] || CHAPTERS[1];
    this.chapter.textContent = game.endless
      ? 'Survie sans fin'
      : `${chapter.roman}  ·  ${chapter.title}`;

    if (game.banner) {
      const key = `${game.banner.title}|${game.banner.text}`;
      if (this.bannerKey !== key) {
        this.bannerKey = key;
        this.bannerKicker.textContent = game.banner.kicker || '';
        this.bannerTitle.textContent = game.banner.title || '';
        this.bannerText.textContent = game.banner.text || '';
        this.banner.classList.remove('on');
        void this.banner.offsetWidth;
        this.banner.classList.add('on');
      }
    } else if (this.bannerKey) {
      this.bannerKey = '';
      this.banner.classList.remove('on');
    }

    const count = game.journal.length;
    this.badge.textContent = count ? String(count) : '';
    this.badge.style.display = count ? 'grid' : 'none';

    this._placeLabels(game, camera, width, height);
    document.body.classList.toggle('hurt', game.started && (game.player.hp < 42 || game.player.inv > 0.45));
    this.soundBtn.classList.toggle('off', !game.audio.enabled);
  }

  _placeLabels(game, camera, width, height) {
    const items = game.labels.slice();
    for (const f of game.floats) {
      items.push({ x: f.x, y: f.y, z: f.z, html: f.text, cls: 'floater', color: f.color, life: f.life });
    }
    const layer = this.labels;
    while (layer.children.length < items.length) layer.appendChild(document.createElement('div'));
    while (layer.children.length > items.length) layer.removeChild(layer.lastChild);
    items.forEach((item, i) => {
      const el = layer.children[i];
      v.x = item.x;
      v.y = item.y;
      v.z = item.z;
      v.project(camera);
      const behind = v.z > 1;
      el.className = item.cls || 'tag';
      el.innerHTML = item.html;
      el.style.color = item.color || '';
      el.style.opacity = item.life !== undefined ? String(Math.max(0, item.life)) : '1';
      if (behind) {
        el.style.display = 'none';
        return;
      }
      let x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      if (item.cls === 'bubble') {
        const half = Math.min(120, width * 0.3);
        x = Math.min(width - half - 10, Math.max(half + 10, x));
      }
      el.style.display = 'block';
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    });
  }

  renderJournal(game) {
    const key = game.journal.map((e) => e.id).join('|');
    if (key === this.journalKey) return;
    this.journalKey = key;
    this.journalList.innerHTML = '';
    if (!game.journal.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Le carnet est encore blanc. Marche, et le Gel finira par parler.';
      this.journalList.appendChild(empty);
      return;
    }
    for (const entry of game.journal) {
      const chapter = CHAPTERS[entry.chapter] || CHAPTERS[1];
      const article = document.createElement('article');
      const who = SPEAKERS[Object.keys(SPEAKERS).find((k) => SPEAKERS[k].name === entry.speaker)] ;
      article.innerHTML = `<span class="eyebrow">${chapter.roman} · ${chapter.title}</span><h3>${entry.speaker} <small>${entry.role}</small></h3><p>${entry.text}</p>`;
      if (who) article.querySelector('h3').style.color = who.color;
      this.journalList.appendChild(article);
    }
    this.journalList.scrollTop = this.journalList.scrollHeight;
  }
}
