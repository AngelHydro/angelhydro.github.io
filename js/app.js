// Contenu, navigation, transitions et épée. Les deux époques lisent les mêmes données : l'admin les modifie en direct.
'use strict';
const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)],
    html = document.documentElement;
const doux = u => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2),
    borner = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lienSur = u => (/^https?:\/\//i.test(u || '') ? u : ''); // seules les adresses web sont acceptées

let DATA = JSON.parse($('#contenu').textContent); // réécrit par le mode administrateur
const projets = () => DATA.projets.filter(p => p.visible),
    articles = () => DATA.articles.filter(a => a.visible);
const paras = t =>
    esc(t)
        .split(/\n\s*\n/)
        .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
        .join('');
// images envoyées depuis l'administration mais pas encore déployées : on affiche la copie locale
let LOCALES = {};
const adresse = src => LOCALES[src] || src;
const retro = () => html.classList.contains('retro');

// ---------- rendu du contenu ----------
// Le même HTML est écrit d'avance dans index.html par l'administration (zones « rendu ») : la page se lit sans script.
const htmlProjets = tout =>
    projets()
        .map((p, i) => {
            const suite = recit(p, tout),
                scene = `<div class="scene" data-fig="${esc(p.objet)}"></div>`,
                lien = lienSur(p.lien);
            return `<section class="page projet" data-p="${i}"><h2 class="large">${esc(p.nom)}</h2>${i % 2 ? scene : ''}<div class="texte"><p class="grand">${esc(p.texte)}</p>${htmlTags(p)}${lien ? `<a class="plein" href="${esc(lien)}" target="_blank" rel="noopener">${esc(p.bouton || 'Voir le projet')}</a>` : ''}</div>${i % 2 ? '' : scene}${captures(p)}${suite ? `<div class="suite">${suite}</div>` : ''}</section>`;
        })
        .join('');
const htmlTags = p => `<ul class="etiquettes">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const htmlBlog = () =>
    articles().length
        ? `<section class="page deux"><h2 class="large">Blog</h2><div class="texte">${articles()
              .map(a => `<details class="billet"><summary>${esc(a.titre)}<small>${esc(a.date)}</small></summary>${paras(a.texte)}</details>`)
              .join('')}</div><div class="scene" data-fig="livre"></div></section>`
        : '';
function remplir() {
    $$('[data-t]').forEach(e => {
        const t = DATA.textes[e.dataset.t];
        if (e.tagName === 'DIV') e.innerHTML = paras(t);
        else e.textContent = t;
    });
    const P = projets(),
        A = articles();
    $('#r-liste').innerHTML = P.map((p, i) => `<li><button data-p="${i}">${esc(p.nom)}<small>${esc(p.tags[0])}</small></button></li>`).join('');
    $('#r-objets .long').innerHTML = P.map((p, i) => `<button class="objet" data-p="${i}"><span>${esc(p.nom)}</span></button>`).join('');
    $('#projets').innerHTML = htmlProjets(html.classList.contains('admin'));
    $('#blog').innerHTML = htmlBlog();
    $('#nav-blog').hidden = !A.length;
    $('#lire-carnet').hidden = !A.length;
    Monde.placerObjets(P.map(p => p.objet));
    $$('.boite').forEach(b => [...b.children].forEach((e, i) => e.style.setProperty('--i', i)));
    preparerTitres();
    reveler();
    vitrines($('#moderne'));
    placer();
}
// une photo choisie dans l'administration remplace la photo d'origine, dans le cadre rétro et dans la figure moderne
const ORIGINE = { PORTRAITS: { ...PORTRAITS }, TRAMES: { ...TRAMES } };
function poserPhotos() {
    for (const k of ['moi', 'enfant']) {
        const p = DATA.photos?.[k];
        PORTRAITS[k] = p?.pixels || ORIGINE.PORTRAITS[k];
        TRAMES[k] = p?.points || ORIGINE.TRAMES[k];
    }
    Points.oublier('photo');
}
// le récit d'un projet : une partie laissée vide dans l'admin n'apparaît pas sur le site
const RECIT = [
    ['role', 'Mon rôle'],
    ['obstacle', 'Ce qui a coincé'],
    ['abandon', 'L’idée abandonnée'],
];
const recit = (p, tout) =>
    RECIT.filter(([k]) => p[k] || tout)
        .map(([k, n]) => `<div><h4>${n}</h4><p${p[k] ? '' : ' class="vide"'}>${esc(p[k]) || 'Vide : cette partie reste cachée sur le site.'}</p></div>`)
        .join('');
const captures = p =>
    p.images.length
        ? `<div class="vitrine" data-v="${DATA.projets.indexOf(p)}"><canvas role="img"></canvas><div class="v-bas"><p class="v-leg"></p>${p.images.length > 1 ? `<div class="v-mini">${p.images.map((m, i) => `<button data-im="${i}" aria-label="Image ${i + 1} : ${esc(m.alt)}"><img src="${esc(adresse(m.src))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div></div>`
        : '';
// L'image se développe du gros pixel au net, comme le site passe du rétro au moderne
const PALIERS = [56, 40, 28, 20, 14, 9, 6, 4, 2, 1];
function vitrines(racine) {
    $$('.vitrine', racine).forEach(v => {
        if (v.pret) return;
        v.pret = true;
        const p = DATA.projets[v.dataset.v],
            cv = $('canvas', v),
            x = cv.getContext('2d'),
            net = document.createElement('canvas'),
            mini = document.createElement('canvas');
        let i = -1,
            k = 0,
            jeton = 0;
        const peindre = () => {
            const c = PALIERS[k],
                W = cv.width,
                H = cv.height;
            if (c === 1) {
                x.drawImage(net, 0, 0);
                return;
            }
            const u = c * devicePixelRatio,
                w = Math.max(1, Math.ceil(W / u)),
                h = Math.max(1, Math.ceil(H / u));
            mini.width = w;
            mini.height = h;
            mini.getContext('2d').drawImage(net, 0, 0, W, H, 0, 0, W / u, H / u);
            x.imageSmoothingEnabled = false;
            x.drawImage(mini, 0, 0, w, h, 0, 0, w * u, h * u);
        };
        const composer = im => {
            const d = Math.min(2, devicePixelRatio),
                W = (cv.width = net.width = Math.round(cv.clientWidth * d)),
                H = (cv.height = net.height = Math.round(cv.clientHeight * d)),
                n = net.getContext('2d'),
                iw = im.naturalWidth,
                ih = im.naturalHeight;
            n.fillStyle = '#2B1D40';
            n.fillRect(0, 0, W, H);
            // fond : la même image en gros carrés, assombrie
            const cols = 18,
                t = document.createElement('canvas');
            t.width = cols;
            t.height = Math.ceil((cols * H) / W);
            const q = Math.max(t.width / iw, t.height / ih);
            t.getContext('2d').drawImage(im, (t.width - iw * q) / 2, (t.height - ih * q) / 2, iw * q, ih * q);
            n.imageSmoothingEnabled = false;
            n.globalAlpha = 0.34;
            n.drawImage(t, 0, 0, W, (W / cols) * t.height);
            n.globalAlpha = 1;
            n.imageSmoothingEnabled = true;
            n.imageSmoothingQuality = 'high';
            const m = 0.07 * Math.min(W, H),
                z = Math.min((W - 2 * m) / iw, (H - 2 * m) / ih),
                w = iw * z,
                h = ih * z,
                X = (W - w) / 2,
                Y = (H - h) / 2;
            n.save();
            n.beginPath();
            if (retro()) n.rect(X, Y, w, h);
            else n.roundRect(X, Y, w, h, 12 * d);
            n.clip();
            n.fillStyle = '#E9E0F4';
            n.fillRect(X, Y, w, h);
            n.drawImage(im, X, Y, w, h);
            n.restore();
        };
        const jouer = (vers, pas, fin) => {
            const j = ++jeton;
            (function f() {
                if (j !== jeton) return;
                peindre();
                if (k === vers) return fin && fin();
                k += Math.sign(vers - k);
                setTimeout(f, pas);
            })();
        };
        v.montrer = (n, sec) => {
            if (n === i && !sec) return;
            const im = new Image();
            im.onload = () => {
                const pose = () => {
                    i = n;
                    composer(im);
                    cv.setAttribute('aria-label', p.images[n].alt);
                    $('.v-leg', v).textContent = p.images[n].alt;
                    $$('[data-im]', v).forEach(b => b.setAttribute('aria-current', +b.dataset.im === n));
                    if (calme || sec) {
                        k = PALIERS.length - 1;
                        peindre();
                    } else {
                        k = 0;
                        jouer(PALIERS.length - 1, 62);
                    }
                };
                if (i >= 0 && !calme && !sec) jouer(0, 28, pose);
                else pose();
            };
            im.src = adresse(p.images[n].src);
        };
        // la toile est recomposée quand sa taille à l'écran change, pas quand elle est cachée
        let vue = '';
        new ResizeObserver(() => {
            const taille = cv.clientWidth + 'x' + cv.clientHeight;
            if (!cv.clientWidth || taille === vue) return;
            vue = taille;
            if (i >= 0) v.montrer(i, true);
        }).observe(cv);
        v.addEventListener('click', e => {
            const b = e.target.closest('[data-im]');
            if (b) v.montrer(+b.dataset.im);
        });
        if (racine === fen) v.montrer(0);
        else veilleV.observe(v);
    });
}
const veilleV = new IntersectionObserver(
    es =>
        es.forEach(e => {
            if (e.isIntersecting && !retro()) {
                e.target.montrer(0);
                veilleV.unobserve(e.target);
            }
        }),
    { threshold: 0.35 },
);

// ---------- mise en place ----------
const pan = () => parseFloat(getComputedStyle(html).getPropertyValue('--pan')) || 0,
    largeur = () => html.clientWidth - pan();
Monde.largeur = Points.largeur = largeur;
// au doigt, la barre d'adresse va et vient : la scène se règle sur la hauteur sans barre (100lvh), qui ne bouge pas
const tactile = matchMedia('(pointer: coarse)').matches,
    regle = $('#regle'),
    hauteur = () => (tactile && regle.offsetHeight) || innerHeight;
Monde.hauteur = Points.hauteur = hauteur;
let mesuree = '';
const dimensions = () => largeur() + 'x' + hauteur();
function placer() {
    if (!Monde.pret) return;
    const e = Monde.ech,
        { H } = Monde;
    html.style.setProperty('--e', e + 'px');
    $$('.piece').forEach(p => {
        p.style.top = Monde.Y(+p.dataset.k) * e + 'px';
        p.style.height = H * e + 'px';
    });
    $('#course').style.height = Monde.Y(4) * e + hauteur() + 'px';
    const poser = (b, x, y, w, h, k) => {
        b.style.cssText = `left:${x * e}px;top:${(y - Monde.Y(k)) * e}px;width:${w * e}px;height:${h * e}px`;
    };
    poser($('#b-photo'), Monde.cadre.x, Monde.cadre.y, 52, 58, 1);
    poser($('#b-ecran'), Monde.ecran.x - 6, Monde.ecran.y - 5, 52, 48, 1);
    const B = Monde.banc,
        banc = $('#r-objets'),
        hautB = 62;
    poser(banc, B.a, Monde.etabli - hautB, B.l, hautB + 6, 2);
    $('.long', banc).style.width = B.total * e + 'px';
    $('#astuce-banc').hidden = B.total <= B.l;
    $$('.objet', banc).forEach((b, i) => {
        const o = Monde.objets[i];
        b.style.cssText = `left:${(o.x - B.a - 1) * e}px;top:${(hautB - o.o.h) * e}px;width:${(o.o.w + 2) * e}px;height:${o.o.h * e}px`;
    });
    banc.scrollLeft = Monde.glisse * e;
    $('#r-epee .autel').style.top = (Monde.solTemple + 2 - 76 - Monde.Y(4)) * e + 'px';
}
// les figures du moderne sont calculées une à une, dans les temps morts et hors du voyage : leur première apparition ne saccade pas
const tempsMort = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 80);
let preparation = 0;
function preparerFigures() {
    const n = ++preparation,
        noms = [...new Set([...$$('#moderne .scene').map(s => s.dataset.fig), 'chouette', 'onde'])];
    (function suivante() {
        if (n !== preparation || retro() || !noms.length) return;
        if (!voyage) Points.preparer(noms.shift());
        if (voyage) setTimeout(suivante, 300);
        else tempsMort(suivante);
    })();
}
function mesurer() {
    mesuree = dimensions();
    html.classList.toggle('etroit', largeur() < 760);
    const k = Monde.pret && retro() ? scrollY / Monde.ech / (Monde.H + Monde.F) : null;
    // l'époque cachée est remesurée quand on y revient (epoque)
    if (retro()) Monde.taille();
    else {
        Points.taille();
        preparerFigures();
    }
    $$('.large').forEach(h => {
        if ($('.ligne', h)) h.textContent = h.getAttribute('aria-label');
    });
    preparerTitres();
    if (retro()) placer();
    if (k !== null) {
        scrollTo(0, k * (Monde.H + Monde.F) * Monde.ech);
        Monde.cam = scrollY / Monde.ech;
    }
}

// ---------- caméra et boucle ----------
// le contour de ce qui est écrit : une boîte par ligne de texte et par bouton, une boîte par lettre de titre (hampes et jambages compris)
const mesureur = document.createElement('canvas').getContext('2d');
let metre = {};
// encre d'une lettre au-dessus et au-dessous de la ligne, et place de la ligne dans sa boîte, pour un corps de 1
const mesure = c =>
    (metre[c] ||= (() => {
        mesureur.font = '750 100px Anybody';
        const m = mesureur.measureText(c);
        return {
            haut: m.actualBoundingBoxAscent / 100,
            bas: Math.max(0, m.actualBoundingBoxDescent) / 100,
            ligne: (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 200,
        };
    })());
function contours() {
    const Z = [],
        y0 = scrollY,
        g = pan(),
        H = innerHeight,
        ajoute = (l, t, r, b) => {
            if (b > 0 && t < H && r > l) Z.push({ l: l - g, r: r - g, t, b, y0 });
        };
    for (const o of TI) {
        const G = o.g.getBoundingClientRect();
        if (G.bottom < -40 || G.top > H + 40) continue;
        for (const e of o.L) {
            const c = e.textContent;
            if (!c.trim()) continue;
            const r = e.getBoundingClientRect(),
                { haut, bas, ligne } = mesure(c),
                base = (r.top + r.bottom) / 2 + ligne * o.T,
                m = o.T * 0.03;
            ajoute(r.left + m, base - haut * o.T, r.right - m, base + bas * o.T);
        }
    }
    const plage = document.createRange();
    for (const e of $$('#moderne :is(.texte,.heros .grand,.heros .actions)')) {
        const R = e.getBoundingClientRect();
        if (R.bottom < 0 || R.top > H) continue;
        for (const b of $$('a,button,input,textarea,canvas,img,.vide', e)) {
            const r = b.getBoundingClientRect();
            ajoute(r.left, r.top, r.right, r.bottom);
        }
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        while (w.nextNode())
            if (w.currentNode.data.trim()) {
                plage.selectNodeContents(w.currentNode);
                for (const r of plage.getClientRects()) ajoute(r.left, r.top + r.height * 0.16, r.right, r.bottom - r.height * 0.1);
            }
    }
    for (const e of $$('#moderne .vitrine')) {
        const r = e.getBoundingClientRect();
        ajoute(r.left, r.top, r.right, r.bottom);
    }
    return Z;
}
let etage = -1,
    vol = null,
    image = 0,
    gestes = performance.now() / 1000;
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove'])
    addEventListener(
        ev,
        () => {
            gestes = performance.now() / 1000;
        },
        { passive: true },
    );
function boucle(ms) {
    const t = ms / 1000;
    if (vol) {
        const u = Math.min(1, (t - (vol.t ??= t)) / vol.d),
            s = doux(u);
        const but = typeof vol.b === 'function' ? vol.b() : vol.b;
        scrollTo(0, vol.a + (but - vol.a) * s);
        if (u === 1) {
            const f = vol.fin;
            vol = null;
            f && f();
        }
    }
    if (retro()) {
        Monde.rendu(t, Math.min(scrollY / Monde.ech, Monde.Y(4)));
        couche.style.transform = '';
        $$('.piece').forEach(p => (p.style.transform = `translate3d(0,${-Monde.cam * Monde.ech}px,0)`));
        const k = Math.round(Monde.cam / (Monde.H + Monde.F));
        if (k !== etage) {
            etage = k;
            $$('.piece').forEach(p => p.classList.toggle('la', +p.dataset.k === k));
            $$('#retro nav a').forEach(a => a.classList.toggle('ici', +a.dataset.etage === k));
        }
    } else {
        let best = null,
            bd = 1e9;
        for (const s of $$('#moderne .scene')) {
            const r = s.getBoundingClientRect(),
                d = Math.abs(r.top + r.height / 2 - innerHeight / 2);
            if (d < bd) {
                bd = d;
                best = s;
            }
        }
        if (best && !voyage) Points.viser(((t - sortie < 7 || (t - gestes > 9 && !calme)) && Points.TRAITS[best.dataset.fig]?.secret) || best.dataset.fig, best); // secret : la chouette revient quand plus rien ne bouge
        if (!(++image % 8)) Points.zones = contours();
        Points.rendu(t);
        lettres(t);
    }
    requestAnimationFrame(boucle);
}
const couche = $('#couche');
couche.addEventListener('scroll', () => {
    couche.scrollTop = 0;
});
const glisser = (b, d = 1.1, fin) => {
    if (calme) {
        scrollTo(0, typeof b === 'function' ? b() : b);
        fin && fin();
        return;
    }
    vol = { a: scrollY, b, d, fin };
};
const aller = k => glisser(Monde.Y(k) * Monde.ech, Math.min(2.2, 0.8 + Math.abs(k - Monde.cam / (Monde.H + Monde.F)) * 0.4));
for (const ev of ['wheel', 'touchstart'])
    addEventListener(
        ev,
        () => {
            if (vol && !vol.fin) vol = null;
        },
        { passive: true },
    );
// au clavier, la caméra suit l'élément qui prend le focus
couche.addEventListener('focusin', e => {
    const p = e.target.closest('.piece');
    if (p && !vol && e.target.matches(':focus-visible') && Math.abs(Monde.cam - Monde.Y(+p.dataset.k)) > Monde.H * 0.4) aller(+p.dataset.k);
});

// ---------- vagues : pointeur, clics, navigation ----------
let dernier = null;
const titreSous = (x, y) =>
    TI.find(o => {
        const r = o.g.getBoundingClientRect();
        return y > r.top && y < r.bottom && x > r.left && x < r.right;
    });
const occupe = m => Points.dessus(m.x, m.y) || !!titreSous(m.x, m.y);
const vague = (x, y, a, l) => (retro() ? Monde.onde(x - pan(), y, a, l) : Points.onde(x, y, a));
addEventListener(
    'pointermove',
    e => {
        if (e.pointerType === 'touch') return;
        const m = { x: e.clientX, y: e.clientY };
        if (m.x < pan()) {
            Monde.souris = Points.souris = null;
            return;
        }
        Monde.souris = { x: m.x - pan(), y: m.y };
        Points.souris = { x: m.x - pan(), y: m.y };
        if (!dernier) {
            dernier = m;
            return;
        } // dans le moderne, un seul effet à la fois : sur une figure ou un titre, c'est lui qui répond, pas la vague
        if (Math.hypot(m.x - dernier.x, m.y - dernier.y) > (retro() ? 90 : 60)) {
            dernier = m;
            if (retro() || !occupe(m)) vague(m.x, m.y, retro() ? 0.8 : 0.5);
        }
    },
    { passive: true },
);
html.addEventListener('pointerleave', () => {
    Monde.souris = Points.souris = null;
});
addEventListener(
    'pointerdown',
    e => {
        if (e.clientX >= pan() && !e.target.closest('dialog,.prise')) {
            if (retro()) vague(e.clientX, e.clientY, 2.6, 0);
            else if (Points.dessus(e.clientX, e.clientY)) {
                if (!e.target.closest('.secret')) Points.pousser(e.clientX, e.clientY);
            } else if (!pincer(e) && !e.target.closest('input,textarea,select')) vague(e.clientX, e.clientY, 1.5);
        }
    },
    { passive: true },
);
document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'),
        b = e.target.closest('[data-aller]');
    (b || a)?.blur(); // sinon Espace, tenu devant l'épée, recliquerait ce bouton (Tab repart quand même d'ici)
    if (b) return aller(+b.dataset.aller);
    if (a) {
        e.preventDefault();
        atteindre(a.hash);
    }
});
// une adresse qui finit par #contact, #projets… mène au bon étage ou à la bonne section ; les noms de l'ancien site aussi
const ANCIENS = { home: 'accueil', about: 'a-propos', portfolio: 'projets' },
    ETAGES = { accueil: 0, 'a-propos': 1, blog: 1, projets: 2, contact: 3, epee: 4 };
function atteindre(ancre) {
    const nom = ANCIENS[ancre.slice(1)] || ancre.slice(1);
    if (!Object.hasOwn(ETAGES, nom)) return;
    if (retro()) return aller(ETAGES[nom]);
    const c = document.getElementById(nom);
    glisser(() => c.getBoundingClientRect().top + scrollY, 1.2);
}

// ---------- titres élastiques : la ligne garde sa largeur, les lettres se la partagent ----------
let TI = [];
function preparerTitres() {
    $$('.large').forEach(h => {
        if ($('.ligne', h)) return;
        const t = h.textContent,
            l = html.classList.contains('etroit') && t.length > 9 ? t.split(' ') : [t];
        h.setAttribute('aria-label', t);
        h.innerHTML = l
            .map(m => `<span class="ligne" aria-hidden="true">${[...m].map(c => `<span class="lettre">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</span>`)
            .join('');
    });
    ajuster();
}
function ajuster() {
    if (retro()) return;
    TI = [];
    for (const g of $$('#moderne .ligne')) {
        const L = [...g.children],
            W = g.parentElement.clientWidth;
        g.style.fontSize = '100px';
        const mes = s => {
            L.forEach(e => {
                e.style.fontStretch = s + '%';
            });
            return L.map(e => e.getBoundingClientRect().width / 100);
        };
        const a = mes(50),
            b = mes(150),
            som = v => v.reduce((x, y) => x + y, 0); // ponytail: chasse supposée linéaire entre 50 et 150 %, l'écart est repris par l'ajustement final
        const repos = borner(62 + (9 - L.length) * 9, 62, 118),
            base = som(a) + ((som(b) - som(a)) * (repos - 50)) / 100,
            T = Math.min(W / base, innerHeight * (html.classList.contains('etroit') ? 0.16 : g.closest('h1') ? 0.34 : 0.21)) * 0.995;
        g.style.fontSize = T + 'px';
        const o = { g, L, a, b, T, w: L.map(() => repos), v: L.map(() => 0), s: L.map(() => 0), sv: L.map(() => 0), repos, base, dort: true, vu: false };
        TI.push(o);
        L.forEach(e => {
            e.style.fontStretch = repos + '%';
        });
    }
}
// Chaque lettre est une masse sur un ressort, reliée à ses voisines. La ligne est une boîte de largeur fixe :
// ce qu'une lettre prend, les autres le cèdent. Elles penchent quand on les traverse vite, rebondissent et s'amortissent.
const RAIDEUR = 170,
    FROTTEMENT = 8.5,
    LIEN = 95;
let sourisAvant = null,
    tLettres = 0;
function lettres(t) {
    if (calme) return;
    const m = Points.souris,
        vx = m && sourisAvant ? borner(m.x - sourisAvant.x, -90, 90) : 0;
    sourisAvant = m && { ...m };
    const dt = Math.min(0.033, t - tLettres || 0.016);
    tLettres = t;
    for (const o of TI) {
        const r = o.g.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) {
            o.vu = false;
            continue;
        }
        const n = o.L.length;
        if (!o.vu && r.top < innerHeight * 0.86) {
            o.vu = true;
            o.dort = false;
            for (let i = 0; i < n; i++) o.v[i] += Math.cos(i * 1.7) * 420;
        } // le titre se met en place en rebondissant
        const y = r.top + r.height / 2,
            pres = m ? Math.max(0, 1 - Math.max(0, Math.abs(m.y - y) - r.height / 2) / 60) : 0;
        if (!pres && o.dort) continue;
        o.dort = false;
        const pente = i => (o.b[i] - o.a[i]) / 100,
            chasse = i => o.a[i] + pente(i) * (o.w[i] - 50);
        let x = r.left - pan();
        const c = o.L.map((_, i) => {
                const w = chasse(i) * o.T,
                    k = x + w / 2;
                x += w;
                return k;
            }),
            g = c.map(k => (pres ? Math.exp(-((k - m.x) ** 2) / (2 * (o.T * 0.55) ** 2)) * pres : 0));
        if (vx && pres)
            for (let i = 0; i < n; i++) {
                const cote = Math.sign(c[i] - m.x) * Math.sign(vx);
                o.v[i] -= g[i] * cote * Math.abs(vx) * 5;
                o.sv[i] += g[i] * vx * 2.6;
            }
        const pas = Math.max(1, Math.ceil(dt / 0.009)),
            h = dt / pas,
            S2 = o.L.reduce((s, _, i) => s + pente(i) ** 2, 0);
        for (let q = 0; q < pas; q++) {
            const f = o.w.map((w, i) => {
                const e = o.L[i].textContent.trim() ? g[i] * 62 : 0,
                    av = i ? o.w[i - 1] : w,
                    ap = i < n - 1 ? o.w[i + 1] : w;
                return RAIDEUR * (o.repos + e - w) + LIEN * (av + ap - 2 * w) - FROTTEMENT * o.v[i];
            });
            for (let i = 0; i < n; i++) {
                o.v[i] += f[i] * h;
                o.w[i] += o.v[i] * h;
                o.sv[i] += (-150 * o.s[i] - 7 * o.sv[i]) * h;
                o.s[i] = borner(o.s[i] + o.sv[i] * h, -13, 13);
                if (o.w[i] < 50) {
                    o.w[i] = 50;
                    o.v[i] *= -0.35;
                }
                if (o.w[i] > 150) {
                    o.w[i] = 150;
                    o.v[i] *= -0.35;
                }
            }
            for (let z = 0; z < 5; z++) {
                let er = -o.base,
                    ev = 0;
                for (let i = 0; i < n; i++) {
                    er += chasse(i);
                    ev += pente(i) * o.v[i];
                }
                for (let i = 0; i < n; i++) {
                    o.w[i] = borner(o.w[i] - (er * pente(i)) / S2, 50, 150);
                    if (!z) o.v[i] -= (ev * pente(i)) / S2;
                }
            }
        }
        let bouge = pres > 0;
        o.L.forEach((e, i) => {
            if (Math.abs(o.v[i]) > 1.5 || Math.abs(o.sv[i]) > 1.5 || Math.abs(o.s[i]) > 0.1) bouge = true;
            e.style.fontStretch = o.w[i].toFixed(1) + '%';
            const ht = borner(1 - (o.w[i] - o.repos) * 0.0013, 0.9, 1.09);
            e.style.transform = `skewX(${(-o.s[i]).toFixed(2)}deg) scaleY(${ht.toFixed(3)})`;
        });
        o.dort = !bouge;
    }
}
// un clic écrase la lettre : le choc se propage dans toute la ligne
function pincer(e) {
    if (calme) return false;
    const o = titreSous(e.clientX, e.clientY);
    if (!o) return false;
    o.dort = false;
    o.L.forEach((l, i) => {
        const r = l.getBoundingClientRect(),
            d = (r.left + r.width / 2 - e.clientX) / o.T;
        o.v[i] -= Math.exp(-d * d * 5) * 1500;
        o.sv[i] += Math.sign(d) * Math.exp(-d * d * 1.5) * 130;
    });
    return true;
}
// le texte se découvre ligne après ligne, et une vague part de la figure quand sa section arrive
const veille = new IntersectionObserver(
    es =>
        es.forEach(e => {
            if (!e.isIntersecting || retro()) return;
            $$('.rev', e.target).forEach((c, i) => {
                c.style.setProperty('--d', 120 + i * 90 + 'ms');
                c.classList.add('vu');
            });
            veille.unobserve(e.target);
        }),
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
);
function reveler() {
    $$('#moderne .texte').forEach(t => {
        if (!$('.rev', t)) [...t.children].forEach(e => e.classList.add('rev'));
        veille.observe(t);
    });
    $$('#moderne .scene').forEach(s => arrive.observe(s));
}
const arrive = new IntersectionObserver(
    es =>
        es.forEach(e => {
            if (e.isIntersecting && !retro()) {
                const r = e.boundingClientRect;
                Points.onde(r.left + r.width / 2, r.top + r.height / 2, 1.1);
            }
        }),
    { threshold: 0.6 },
);

// ---------- fenêtre commune : elle sort de l'objet touché, et y retourne ----------
const fen = $('#fenetre');
function ouvrir(depuis, contenu) {
    fen.classList.remove('fermeture');
    $('.contenu', fen).innerHTML = contenu;
    const r = depuis.getBoundingClientRect();
    fen.style.setProperty('--tx', r.left + r.width / 2 - innerWidth / 2 + 'px');
    fen.style.setProperty('--ty', r.top + r.height / 2 - innerHeight / 2 + 'px');
    fen.showModal();
    vague(r.left + r.width / 2, r.top + r.height / 2, 3, 1);
    vitrines(fen);
}
function fermer() {
    if (!fen.open) return;
    clearTimeout(ouvrir.m);
    fen.classList.add('fermeture');
    Promise.allSettled(
        $('.cadre', fen)
            .getAnimations()
            .map(a => a.finished),
    ).then(() => {
        if (!fen.classList.contains('fermeture')) return; // rouverte entre-temps
        fen.close();
        fen.classList.remove('fermeture');
    });
}
$('.fermer').addEventListener('click', fermer);
fen.addEventListener('cancel', e => {
    e.preventDefault();
    fermer();
});
fen.addEventListener('click', e => {
    if (e.target === fen) fermer();
});

const fiche = p => {
    const suite = recit(p);
    return `<div class="fiche">${p.images.length ? captures(p) : `<img alt="" src="${vignette(p.objet)}" class="sprite">`}<div><h3>${esc(p.nom)}</h3><p>${esc(p.texte)}</p>${htmlTags(p)}${lienSur(p.lien) ? `<a class="touche petite" href="${esc(p.lien)}" target="_blank" rel="noopener">${esc(p.bouton || 'Voir le projet')}</a>` : ''}</div>${suite ? `<div class="fiche-recit">${suite}</div>` : ''}</div>`;
};
function vignette(nom) {
    const s = Monde.croquis(nom, 4, 1),
        c = document.createElement('canvas');
    c.width = s.w;
    c.height = s.h;
    const x = c.getContext('2d'),
        im = x.createImageData(s.w, s.h);
    new Uint32Array(im.data.buffer).set(s.d);
    x.putImageData(im, 0, 0);
    return c.toDataURL();
}
$('#r-projets').addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (b) ouvrir($$('#r-objets .objet')[b.dataset.p] || b, fiche(projets()[b.dataset.p]));
});
const viser = i => {
    Monde.vise = i;
    const o = Monde.objets[i],
        B = Monde.banc;
    if (o && (o.x - Monde.glisse < B.a || o.x + o.o.w - Monde.glisse > B.a + B.l))
        $('#r-objets').scrollTo({ left: (o.x - B.a - 12) * Monde.ech, behavior: calme ? 'auto' : 'smooth' });
    $$('#r-projets [data-p]').forEach(b => b.classList.toggle('vise', +b.dataset.p === i));
};
for (const ev of ['pointerover', 'focusin'])
    $('#r-projets').addEventListener(ev, e => {
        const b = e.target.closest('[data-p]');
        viser(b ? +b.dataset.p : -1);
    });
$('#r-projets').addEventListener('pointerleave', () => viser(-1));
$('#lire-carnet').addEventListener('click', e =>
    ouvrir(
        e.currentTarget,
        `<h2 class="carnet">Le carnet</h2>${articles()
            .map(a => `<article class="article"><h3>${esc(a.titre)}</h3><small>${esc(a.date)}</small>${paras(a.texte)}</article>`)
            .join('')}`,
    ),
);

// ---------- la chambre ----------
$('#b-photo').addEventListener('click', e => {
    Monde.photoVise = Monde.photoVise ? 0 : 1;
    const m = Monde.cadre;
    Monde.ondeMonde(m.x + 26, m.y + 29, 2.4, 1);
});
// secrets du moderne : la photo d'enfance apparaît sous le pointeur, un clic la garde ; la chouette se cache dans le logo
$('#secret-photo').addEventListener('click', () => {
    Points.autreVise = Points.autreVise ? 0 : 1;
});
let sortie = -99;
$('#secret-logo').addEventListener('click', e => {
    const r = e.target.getBoundingClientRect();
    const px = e.clientX || r.left + r.width / 2,
        py = e.clientY || r.top + r.height / 2;
    Points.touche = { x: px - pan(), y: py, t: performance.now() / 1000 };
    Points.pousser(px, py, 420);
    sortie = performance.now() / 1000 < sortie + 7 ? -99 : performance.now() / 1000;
});
$('#r-objets').addEventListener(
    'scroll',
    e => {
        Monde.glisse = e.target.scrollLeft / Monde.ech;
    },
    { passive: true },
);
// Programmes d'exemple, à remplacer par ceux d'Angel
const PROGRAMMES = [
    [
        'vache.py',
        () =>
            ' ______________________\n< Meuh. Bienvenue ici. >\n ----------------------\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||',
    ],
    [
        'pile_ou_face.py',
        () =>
            `Je lance la pièce...\nElle tourne...\nElle tourne encore...\n\n${Math.random() < 0.5 ? 'Pile.' : Math.random() < 0.96 ? 'Face.' : 'Elle est tombée sous le lit.'}`,
    ],
    ['compte_a_rebours.py', () => '5\n4\n3\n2\n1\n\nEt voilà. Il ne se passe rien.\nC’était le but.'],
];
let prog = 0;
function lancer() {
    const [nom, f] = PROGRAMMES[prog++ % PROGRAMMES.length],
        t = $('.sortie', fen),
        txt = f();
    t.innerHTML = `<b>angel@dijon:~$</b> python ${nom}\n\n<span></span><i class="curseur"></i>`;
    const s = $('span', t);
    let i = 0;
    clearTimeout(ouvrir.m);
    (function tape() {
        i += calme ? 999 : 2;
        s.textContent = txt.slice(0, i);
        if (i < txt.length) ouvrir.m = setTimeout(tape, 26);
    })();
}
$('#b-ecran').addEventListener('click', e => {
    ouvrir(
        e.currentTarget,
        '<div class="terminal"><div class="sortie" aria-live="polite"></div><div class="actions"><button class="touche petite" id="autre">Un autre programme</button></div></div>',
    );
    lancer();
    $('#autre').onclick = lancer;
});

// ---------- contact ----------
function verifier(f) {
    const faux = $$('[required]', f).find(c => !c.value.trim() || !c.checkValidity());
    $$('input,textarea', f).forEach(c => c.classList.remove('faux'));
    if (!faux) return true;
    void faux.offsetWidth;
    faux.classList.add('faux');
    faux.focus();
    $('.etat', f).textContent = faux.type === 'email' && faux.value ? 'Cette adresse email semble incomplète.' : 'Il manque ce champ.';
    return false;
}
// Envoi par Formspree quand un identifiant est renseigné dans l'administration ; sinon le message s'ouvre dans la messagerie du visiteur
const EMAIL = 'sanchez.angel.contact@proton.me';
async function poster(f) {
    const d = new FormData(f),
        id = (DATA.textes.formspree || '').trim().match(/^(?:https:\/\/formspree\.io\/f\/)?(\w+)$/)?.[1];
    if (!id) {
        location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(d.get('sujet'))}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('nom')}\n${d.get('email')}`)}`;
        return { ok: true, texte: 'Votre messagerie s’ouvre avec le message prêt à envoyer.' };
    }
    try {
        const r = await fetch(`https://formspree.io/f/${id}`, { method: 'POST', headers: { Accept: 'application/json' }, body: d });
        if (r.ok) {
            f.reset();
            return { ok: true, envoye: true };
        }
    } catch {
        /* réseau coupé */
    }
    return { ok: false, texte: `Le message n’est pas parti. Réessayez, ou écrivez à ${EMAIL}.` };
}
const occuper = (f, oui) => {
    f.dataset.envoi = oui ? 1 : '';
    $('.actions button', f).disabled = oui;
};
const dire = (f, t) => {
    $('.etat', f).textContent = t;
};
// vérifie puis envoie ; ne répond rien si le formulaire n'est pas prêt
async function soumettre(f, attente) {
    if (f.dataset.envoi || !verifier(f) || (retro() && vol)) return null;
    occuper(f, true);
    dire(f, attente);
    const r = await poster(f);
    occuper(f, false);
    return r;
}
$('#r-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target,
        r = await soumettre(f, 'La lettre se cachette…');
    if (!r) return;
    if (!r.ok) return dire(f, r.texte);
    const fini = () => dire(f, r.texte || 'Lettre partie avec la chouette.');
    if (calme || !r.envoye || !retro()) return fini();
    dire(f, 'La lettre monte…');
    const partie = Monde.envoyer(),
        arrivee = attendre(350).then(() => new Promise(fin => glisser(0, 1.9, fin)));
    await Promise.all([partie, arrivee]);
    if (retro()) glisser(Monde.Y(3) * Monde.ech, 1.9, fini);
    else fini();
});
$('#m-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target,
        r = await soumettre(f, 'Envoi en cours…');
    if (!r) return;
    dire(f, r.texte || 'Message envoyé, merci.');
    if (!r.envoye) return;
    const s = $('#contact .scene');
    Points.souffler(1500, -2600);
    s.dataset.fig = 'onde';
    setTimeout(() => {
        s.dataset.fig = 'enveloppe';
    }, 2600);
});

// ---------- l'épée : mêmes règles que sur le site actuel ----------
const QUARTS = 12,
    QUART_MS = 250,
    svg = $('.legende'),
    coeurs = $$('.coeurs i');
let quarts = QUARTS,
    minuteur = null,
    enPause = false;
const fente = () => {
    const r = svg.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height * 0.68];
};
function afficher() {
    coeurs.forEach((c, k) => c.style.setProperty('--q', borner(quarts - k * 4, 0, 4)));
    const f = (QUARTS - quarts) / QUARTS;
    html.style.setProperty('--force', f);
    Monde.tension = f;
}
function arreter() {
    clearTimeout(minuteur);
    minuteur = null;
    quarts = QUARTS;
    afficher();
    html.classList.remove('epee-tiree');
}
const auSanctuaire = () => retro() && Math.abs(Monde.cam - Monde.Y(4)) < Monde.H * 0.3;
let rates = 0;
const dernierQuart = () => Math.min(1300, QUART_MS + rates * 350); // après chaque Game over, le bon moment dure plus longtemps
function tirer() {
    quarts = QUARTS;
    afficher();
    html.classList.add('epee-tiree');
    (function pas() {
        minuteur = setTimeout(
            () => {
                quarts--;
                afficher();
                if (quarts % 2) {
                    const [x, y] = fente();
                    Monde.onde(x - pan(), y, 1 + (QUARTS - quarts) * 0.14, 0);
                }
                if (quarts) pas();
                else gameOver();
            },
            quarts === 1 ? dernierQuart() : QUART_MS,
        );
    })();
}
function lacher() {
    if (quarts === 1) retirer();
    else {
        const tot = quarts > 1;
        arreter();
        if (tot) $('#annonce').textContent = 'Trop tôt : l’épée résiste.';
    }
}
function eclats() {
    if (calme) return;
    const [x, y] = fente(),
        T = ['#FFFFFF', '#9FF3FF', '#EBC06A', '#E6FDFF'];
    for (let k = 0; k < 30; k++) {
        const e = document.createElement('i'),
            a = -Math.PI * (0.1 + 0.8 * Math.random()),
            d = 60 + Math.random() * 190;
        e.className = 'eclat';
        e.style.cssText = `left:${x}px;top:${y}px;background:${T[k % 4]}`;
        ($('#passage') || document.body).append(e);
        e.animate(
            [
                { transform: 'none', opacity: 1 },
                { transform: `translate(${Math.round((Math.cos(a) * d) / 6) * 6}px,${Math.round((Math.sin(a) * d) / 6) * 6}px)`, opacity: 1, offset: 0.7 },
                { transform: `translate(${Math.round((Math.cos(a) * d * 1.1) / 6) * 6}px,${Math.round((Math.sin(a) * d * 0.8) / 6) * 6}px)`, opacity: 0 },
            ],
            { duration: 700 + Math.random() * 400, easing: 'steps(12)' },
        ).onfinish = () => e.remove();
    }
}
function epoque(moderne) {
    html.classList.toggle('moderne', moderne);
    html.classList.toggle('retro', !moderne);
    $('#moderne').hidden = !moderne;
    $('#retro').hidden = moderne;
    $(moderne ? '#epee .place-epee' : '#r-epee .place-epee').append(svg);
    html.classList.remove('epee-tiree');
    vol = null;
    Monde.tension = 0;
    if (moderne) {
        html.classList.add('epee-retiree');
        scrollTo(0, 0);
        Points.taille();
        ajuster();
        preparerFigures();
    } else {
        html.classList.remove('epee-retiree');
        Monde.taille();
        Monde.hublot = 1;
        Monde.orParti = false;
        placer();
        etage = -1;
        const y = Monde.Y(4) * Monde.ech;
        scrollTo(0, y);
        Monde.cam = y / Monde.ech;
        $$('.piece').forEach(p => (p.style.transform = `translate3d(0,${-y}px,0)`));
    }
}
// Le voyage : l'épée remonte toute la maison pendant que les années défilent de part et d'autre de la lame,
// de 1991 (la première Master Sword) à aujourd'hui ; quand on la replante, elles redescendent.
const PASSE = 1991,
    PRESENT = new Date().getFullYear(),
    stop = e => e.preventDefault();
function compteur(hote) {
    const el = document.createElement('div'),
        g = document.createElement('b'),
        d = document.createElement('b');
    el.id = 'annees';
    el.setAttribute('aria-hidden', 'true');
    el.append(g, d);
    hote.append(el);
    el.poser = (x, y) => {
        el.style.left = x + 'px';
        el.style.top = y + 'px';
    };
    el.regler = u => {
        const n = String(Math.round(PASSE + (PRESENT - PASSE) * u));
        g.textContent = n.slice(0, 2);
        d.textContent = n.slice(2);
        el.classList.toggle('neuf', n >= '2000');
    };
    return el;
}
// Le hublot du sanctuaire et l'horloge ne font qu'un. À l'aller, son anneau d'or se détache et descend autour de l'épée ; l'aiguille avance
// cran par cran jusqu'à l'an 2000, puis s'allonge jusqu'aux bords de l'écran et balaie le décor : derrière elle, l'époque a changé.
// L'épée rejoint alors le bas de la page, où on la retrouvera, et l'horloge devient le logo. Le retour fait le chemin inverse, à rebours.
let voyage = null;
const TOUR = Math.PI * 2;
const hublot = () => ({
    x: pan() + ((Monde.W >> 1) + 0.5) * Monde.ech,
    y: (Monde.vitrail + 0.5 - Monde.Y(4)) * Monde.ech,
    s: ((Monde.rayonVitrail - 1.5) * Monde.ech * 400) / 192,
});
const entre = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s + (b.s - a.s) * k, u: (a.u || 0) + ((b.u || 0) - (a.u || 0)) * k });
const poseRetro = () => {
    const r = svg.getBoundingClientRect(),
        u = r.height / 80;
    return { x: r.left + r.width / 2, y: r.top + 22 * u, s: Math.min(u / 0.0053, largeur() * 0.96, innerHeight * 0.8), u };
};
const attendre = ms => new Promise(f => setTimeout(f, ms)),
    derouler = (ms, pas) =>
        new Promise(fin => {
            const t0 = performance.now();
            (function f() {
                const u = borner((performance.now() - t0) / ms);
                pas(u);
                if (u < 1) requestAnimationFrame(f);
                else fin();
            })();
        });
// tout ce qui traverse les époques : l'horloge et ses aiguilles, l'épée sur son socle, l'année
function horloge() {
    const boite = document.createElement('div'),
        toile = document.createElement('canvas'),
        d = Math.min(2, devicePixelRatio || 1),
        c = toile.getContext('2d'),
        v = svg.cloneNode(true);
    v.setAttribute('class', 'vol-epee');
    boite.id = 'passage';
    boite.setAttribute('aria-hidden', 'true');
    toile.width = innerWidth * d;
    toile.height = innerHeight * d;
    boite.append(toile, v);
    document.body.append(boite);
    // p : l'épée ; q : le cadran ; angle : la grande aiguille ; main : longueur des aiguilles ; rayon : force du trait qui balaie l'écran
    const e = {
            p: null,
            q: null,
            tour: 0,
            angle: 0,
            sens: 1,
            main: 0,
            rayon: 0,
            lueur: 0,
            leve: -34,
            chute: 0,
            neuf: false,
            cachee: false,
            an: 0,
            petite: null,
            l1: 0.78,
            l2: 0.4,
            bord: 0.1,
            voile: 1,
            fonte: 0,
            manuel: false,
        },
        an = compteur(boite);
    let vivante = true;
    const F = Points.figure('cadran').map(b => {
        const X = b[0] - 200,
            Y = b[1] - 200;
        return { r: Math.hypot(X, Y), a: Math.atan2(Y, X), t: b[2] };
    });
    // chaque point du cadran a son pixel dans l'anneau du hublot ; fonte = 1 : il y est, exactement
    let O = null;
    const loger = cale => {
        const A = Monde.anneau(),
            u = (Monde.ech * 400) / hublot().s,
            N = Math.max(F.length, A.length),
            co = Math.cos(cale),
            si = Math.sin(cale),
            f = Array.from({ length: N }, (_, i) => F[((i * F.length) / N) | 0]),
            p = Array.from({ length: N }, (_, i) => {
                const o = A[((i * A.length) / N) | 0],
                    x = o.x * u,
                    y = o.y * u;
                return { x: x * co + y * si, y: y * co - x * si };
            }),
            R = Points.apparier(
                f.map(o => ({ x: Math.cos(o.a) * o.r, y: Math.sin(o.a) * o.r })),
                p,
                60000,
            );
        O = f.map((o, i) => ({ x: Math.cos(o.a) * o.r, y: Math.sin(o.a) * o.r, t: o.t, X: p[R[i]].x, Y: p[R[i]].y, d: ((i * 61) % 97) / 97 }));
    };
    const fondus = () => {
        const k = e.q.s / 400,
            co = Math.cos(e.tour),
            si = Math.sin(e.tour);
        for (const o of O) {
            const m = lisse(borner(e.fonte * 1.45 - o.d * 0.45)),
                x = o.x + (o.X - o.x) * m,
                y = o.y + (o.Y - o.y) * m,
                t0 = Math.max(1.5, o.t * k * 0.78),
                t = t0 + (Monde.ech - t0) * m;
            c.fillStyle = m > 0.5 ? '#F8DC9A' : Points.OR;
            c.fillRect(e.q.x + (x * co - y * si) * k - t / 2, e.q.y + (x * si + y * co) * k - t / 2, t, t);
        }
    };
    const points = () =>
        F.map(f => {
            const r = (f.r * e.q.s) / 400,
                a = f.a + e.tour;
            return { x: e.q.x + Math.cos(a) * r, y: e.q.y + Math.sin(a) * r, t: Math.max(1.5, ((f.t * e.q.s) / 400) * 0.78), a };
        });
    const carre = (x, y, t) => {
        if (e.neuf) c.fillRect(x - t / 2, y - t / 2, t, t);
        else {
            const G = 4,
                n = Math.max(4, Math.round(t / G) * G);
            c.fillRect(Math.round((x - n / 2) / G) * G, Math.round((y - n / 2) / G) * G, n, n);
        }
    };
    const trait = (angle, r0, r1, pas, t, cote = 0) => {
        const ca = Math.sin(angle),
            sa = -Math.cos(angle);
        for (let r = r0; r < r1; r += pas) carre(e.q.x + ca * r - sa * cote, e.q.y + sa * r + ca * cote, t);
    };
    function dessiner() {
        const { p, q } = e,
            W = innerWidth,
            H = innerHeight,
            R = q.s * 0.48,
            grain = Math.max(3, (q.s / 400) * 4.6) * (1 - e.fonte) + Monde.ech * 1.5 * e.fonte;
        v.style.cssText = `left:${p.x - 24 * p.u}px;top:${p.y - 22 * p.u}px;width:${48 * p.u}px;height:${80 * p.u}px;--leve:${e.leve}px`;
        an.poser(p.x, p.y);
        an.style.fontSize = p.s * 0.24 + 'px';
        an.style.gap = p.u * 27 + 'px';
        an.style.opacity = e.an;
        boite.style.transform = e.chute ? `translateY(${e.chute * H * 1.05}px)` : '';
        c.setTransform(d, 0, 0, d, 0, 0);
        c.clearRect(0, 0, W, H);
        toile.style.opacity = e.voile;
        if (!e.cachee) {
            // le trait de lumière : un cœur blanc bordé d'or, suivi d'une traîne tramée
            if (e.rayon > 0) {
                const L = Math.hypot(W, H);
                for (let k = 7; k > 0; k--) {
                    c.globalAlpha = e.rayon * 0.34 * (1 - k / 8);
                    c.fillStyle = k > 3 ? '#9FF3FF' : Points.OR;
                    trait(e.angle - e.sens * k * 0.011, R * 0.2 + (k % 2) * 8, L, 16, 7);
                }
                c.globalAlpha = e.rayon;
                c.fillStyle = Points.OR;
                trait(e.angle, 0, L, 6, 6, -e.sens * 5);
                c.fillStyle = '#FFFFFF';
                trait(e.angle, 0, L, 5, 6);
                c.globalAlpha = 1;
            }
            // le cadran : les points que l'aiguille vient de dépasser s'allument, puis s'éteignent
            if (O) fondus();
            else
                for (const o of points()) {
                    const der = ((((e.angle - Math.PI / 2 - o.a) * e.sens) % TOUR) + TOUR) % TOUR,
                        g = e.lueur * borner(1 - der / 0.8);
                    c.fillStyle = g > 0.45 ? '#FFF6DC' : g > 0.15 ? '#F8DC9A' : Points.OR;
                    carre(o.x, o.y, o.t * (1 + g * 0.7));
                }
            if (e.main > 0) {
                c.fillStyle = '#F8DC9A';
                trait(e.angle, R * e.bord, R * (e.bord + e.l1 * e.main), grain * 1.35, grain * 1.2);
                c.fillStyle = Points.OR;
                trait(e.petite ?? e.angle / 12, R * e.bord, R * (e.bord + e.l2 * e.main), grain * 1.35, grain * (1.5 - 0.3 * (1 - e.main)));
            }
        }
    }
    function image() {
        if (vivante) {
            if (!e.manuel) dessiner();
            requestAnimationFrame(image);
        }
    }
    return {
        e,
        an,
        points,
        dessiner,
        loger,
        entier() {
            O = null;
        },
        lancer() {
            html.classList.add('voyage');
            addEventListener('wheel', stop, { passive: false });
            addEventListener('touchmove', stop, { passive: false });
            image();
        },
        finir() {
            vivante = false;
            boite.remove();
            voyage = null;
            gestes = performance.now() / 1000;
            html.classList.remove('voyage', 'saut', 'retour', 'arrivee');
            removeEventListener('wheel', stop);
            removeEventListener('touchmove', stop);
            enPause = false;
        },
    };
}
// départ et arrivée sans à-coup (vitesse et accélération nulles aux deux bouts) ; la taille suit une courbe régulière à l'œil
const lisse = u => u * u * u * (u * (u * 6 - 15) + 10);
const voler = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, s: a.s * (b.s / a.s) ** k });
// au hublot, les deux aiguilles n'en font qu'une : la grande d'un côté du centre, la petite dans son prolongement
const REPOS = { l1: 0.5, l2: 0.5, bord: 0 },
    MARCHE = { l1: 0.78, l2: 0.4, bord: 0.1 },
    tailler = (e, a, b, k) => {
        for (const n in a) e[n] = a[n] + (b[n] - a[n]) * k;
    };
const annee = a => (a - PASSE) / (PRESENT - PASSE);
// l'aiguille fait un tour d'écran ; le nouveau décor n'existe que derrière elle
async function balayer(h, moderne, changer, pas) {
    const { e } = h;
    e.sens = moderne ? 1 : -1;
    html.classList.add('saut');
    html.classList.toggle('retour', !moderne);
    const regler = k => {
        html.style.setProperty('--balai', k * 360 + 'deg');
        html.style.setProperty('--axe-x', e.q.x + 'px');
        html.style.setProperty('--axe-y', e.q.y + 'px');
    };
    regler(0);
    let vue = null;
    if (document.startViewTransition) {
        vue = document.startViewTransition(changer);
        await vue.updateCallbackDone;
        try {
            await vue.ready;
        } catch {
            /* onglet masqué : on continue sans le balayage */
        }
    } else changer();
    const a0 = e.angle;
    e.manuel = true;
    await derouler(1500, u => {
        let k = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
        if (!moderne) k = Math.floor(k * 40 + 0.001) / 40; // en 1991, l'image saute
        pas(k, u);
        e.angle = a0 + e.sens * k * TOUR;
        e.rayon = Math.min(1, u * 10, (1 - u) * 10);
        e.lueur = 1;
        regler(k);
        h.dessiner(); // même image pour l'aiguille et pour le décor qu'elle découvre
    });
    regler(1.01);
    e.manuel = false;
    e.rayon = 0;
    if (vue) {
        vue.skipTransition();
        try {
            await vue.finished;
        } catch {
            /* déjà finie */
        }
    }
    html.classList.remove('saut', 'retour');
}
async function partir() {
    const h = (voyage = horloge()),
        { e } = h,
        hub = hublot(),
        R = poseRetro(),
        W = largeur(),
        H = innerHeight,
        s = Math.min(W * 0.92, H * 0.7, Math.max(300, H - 270)),
        M = { x: pan() + W / 2, y: H * 0.5, s, u: s * 0.0053 };
    // l'aiguille tournait déjà vite : elle garde son élan et ralentit jusqu'à midi
    vol = null;
    Object.assign(e, { p: R, q: hub, main: 1, neuf: true, fonte: 1, voile: 0, ...REPOS });
    h.loger(0);
    h.an.regler(0);
    h.lancer();
    await derouler(130, u => {
        e.angle = Monde.angleAiguille() + Math.PI / 2;
        e.petite = e.angle + Math.PI;
        e.voile = u;
    });
    let g0 = (e.angle % TOUR) - TOUR;
    while (g0 > -4.4) g0 -= TOUR;
    const p0 = g0 + Math.PI;
    e.angle = g0;
    e.petite = p0;
    Monde.orParti = true;
    // l'or du hublot se détache pixel par pixel et devient le cadran en descendant ; le verre et le rayon s'éteignent derrière lui
    await derouler(1350, u => {
        const k = lisse(u),
            f = (1 - u) ** 3;
        e.q = voler(hub, R, k);
        e.fonte = 1 - doux(borner(u * 1.7));
        e.angle = g0 * f;
        e.petite = p0 * f;
        tailler(e, REPOS, MARCHE, k);
        Monde.hublot = 1 - doux(borner(u * 1.8));
        e.an = doux(borner(u * 4 - 3));
    });
    h.entier();
    Object.assign(e, { petite: null, angle: 0, neuf: false, fonte: 0, ...MARCHE });
    // douze crans, de plus en plus rapides : chaque cran dépasse un peu, puis se cale
    for (let n = 1; n <= 12; n++) {
        const a0 = e.angle,
            a1 = (n * TOUR) / 12;
        h.an.regler(annee(PASSE + Math.round(n * 0.75)));
        await derouler(150 - n * 8, u => {
            e.lueur = 1;
            e.angle = a0 + (a1 - a0) * (1 - Math.cos(u * 5.2) * Math.exp(-u * 4.2));
        });
        e.angle = a1;
    }
    e.neuf = true;
    await attendre(90);
    await balayer(
        h,
        true,
        () => {
            epoque(true);
            html.classList.remove('voyage');
            html.classList.add('arrivee');
            Points.fig = Points.scene = null;
        },
        (k, u) => {
            e.p = e.q = entre(R, M, doux(u));
            h.an.regler(annee(2000 + (PRESENT - 2000) * k));
        },
    );
    await derouler(320, u => {
        e.main = 1 - u;
        e.lueur = 1 - u;
    });
    const P = h.points();
    e.cachee = true;
    voyage = null;
    Points.prendre(P, e.tour);
    html.classList.remove('arrivee');
    await derouler(850, u => {
        e.chute = Math.max(0.0001, u ** 3);
    });
    h.finir();
}
async function revenir() {
    const r = $('#epee .scene').getBoundingClientRect(),
        h = (voyage = horloge()),
        { e } = h,
        M = { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width, u: r.width * 0.0053 },
        t0 = Points.tour,
        t1 = (Math.round(t0 / (Math.PI / 2)) * Math.PI) / 2;
    let R;
    Object.assign(e, { p: M, q: M, tour: t0, neuf: true, sens: -1, an: 0 });
    h.an.regler(1);
    Points.vider();
    h.lancer();
    // le cadran se redresse, les aiguilles poussent, puis deux tours à rebours pendant que l'épée prend son élan
    await derouler(480, u => {
        e.tour = t0 + (t1 - t0) * doux(u);
        e.main = borner(u * 1.6 - 0.5);
        e.an = borner(u * 2);
    });
    await derouler(1350, u => {
        const k = doux(u);
        e.angle = -k * TOUR * 2;
        e.lueur = borner(u * 5) * borner((1 - u) * 6, 0.35);
        h.an.regler(annee(PRESENT + (2000 - PRESENT) * k));
        e.leve = u < 0.82 ? -34 - 7 * Math.sin(((u / 0.82) * Math.PI) / 2) : -41 * (1 - ((u - 0.82) / 0.18) ** 2.4);
    });
    e.leve = 0;
    e.angle = -TOUR * 2;
    eclats();
    Points.onde(M.x, M.y + 20 * M.u, 2);
    h.an.classList.add('choc');
    await attendre(170);
    e.neuf = false;
    await balayer(
        h,
        false,
        () => {
            epoque(false);
            Monde.hublot = 0;
            Monde.orParti = true;
            Monde.allume[4] = 1;
            R = poseRetro();
        },
        (k, u) => {
            e.p = e.q = entre(M, R, doux(u));
            h.an.regler(annee(1999 + (PASSE - 1999) * k));
        },
    );
    // l'horloge remonte d'un seul geste : elle tourne, rapetisse, et chacun de ses points va reprendre sa place parmi les pixels d'or du hublot
    const hub = hublot(),
        rampe = e.tour,
        fin = rampe - Math.PI / 2,
        g0 = e.angle % TOUR,
        p0 = (e.angle / 12) % TOUR,
        g1 = -Math.PI / 4 - TOUR,
        p1 = (Math.PI * 3) / 4 - TOUR;
    h.loger(fin);
    e.neuf = true;
    e.petite = p0;
    await derouler(1700, u => {
        const k = lisse(u);
        e.lueur = 0;
        e.an = 1 - doux(borner(u * 4));
        e.q = voler(R, hub, k);
        e.tour = rampe + (fin - rampe) * k;
        e.angle = g0 + (g1 - g0) * k;
        e.petite = p0 + (p1 - p0) * k;
        tailler(e, MARCHE, REPOS, k);
        e.fonte = doux(borner(u * 2.1 - 1.1));
        Monde.hublot = 0.35 * doux(borner(u * 2.5 - 1.5));
    });
    // l'or est rentré : le verre s'éclaire, le rayon descend jusqu'à l'épée, une onde part de l'anneau
    Monde.ondeMonde(Monde.W >> 1, Monde.vitrail, 1.3, 1, Monde.rayonVitrail);
    await derouler(650, u => {
        Monde.hublot = 0.35 + 0.65 * doux(u);
    });
    Monde.hublot = 1;
    Monde.aiguille = 0;
    Monde.orParti = false;
    await derouler(220, u => {
        e.voile = 1 - u;
    });
    svg.style.display = 'none';
    svg.getBoundingClientRect();
    svg.style.display = '';
    h.finir();
}
function sauter(moderne) {
    enPause = true;
    $('#annonce').textContent = moderne ? 'L’épée est retirée : le site passe en version moderne.' : 'L’épée est replantée : retour au site rétro.';
    if (calme) {
        epoque(moderne);
        enPause = false;
        return;
    }
    if (moderne) partir();
    else revenir();
}
function retirer() {
    clearTimeout(minuteur);
    minuteur = null;
    enPause = true;
    quarts = QUARTS;
    html.classList.remove('epee-tiree');
    html.classList.add('epee-retiree');
    Monde.tension = 1;
    eclats();
    rates = 0;
    const [x, y] = fente();
    Monde.onde(x - pan(), y, 2.6, 1);
    setTimeout(() => sauter(true), calme ? 0 : 520);
}
function replanter() {
    if (!enPause) sauter(false);
}
function gameOver() {
    rates++;
    arreter();
    enPause = true;
    const f = $('#fin-partie');
    f.hidden = false;
    $('button', f).focus();
}
$('#fin-partie button').addEventListener('click', () => {
    $('#fin-partie').hidden = true;
    enPause = false;
});
// un bouton resté sélectionné mais sorti de l'écran ne compte pas
const interactif = c => {
        const i = c.closest?.('input,textarea,select,button:not(.prise),a,dialog,#admin');
        if (!i || !i.matches('button,a') || i.closest('dialog,#admin')) return i;
        const r = i.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) return i;
        i.blur();
        return null;
    },
    espace = e => e.code === 'Space' || e.key === ' ';
addEventListener('keydown', e => {
    if (!espace(e) || interactif(e.target)) return;
    if (minuteur) {
        e.preventDefault();
        return;
    }
    if (!auSanctuaire() || enPause) return;
    e.preventDefault();
    if (!e.repeat) tirer();
});
addEventListener('keyup', e => {
    if (!espace(e)) return;
    if (e.target.matches?.('.prise')) e.preventDefault();
    if (minuteur) lacher();
});
const pr = $('#prise-r');
pr.addEventListener('pointerdown', e => {
    if (e.button || enPause || minuteur) return;
    e.preventDefault();
    pr.focus({ preventScroll: true });
    pr.setPointerCapture(e.pointerId);
    tirer();
});
pr.addEventListener('pointerup', () => {
    if (minuteur) lacher();
});
pr.addEventListener('pointercancel', arreter);
pr.addEventListener('contextmenu', e => e.preventDefault());
$('#prise-m').addEventListener('click', replanter);
addEventListener('keydown', e => {
    if (e.key?.toLowerCase() !== 'a' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || interactif(e.target) || retro()) return;
    replanter();
});
addEventListener('blur', () => {
    if (minuteur) arreter();
});

// ---------- démarrage ----------
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
html.classList.toggle('etroit', largeur() < 760);
Monde.init($('#monde'));
Points.init($('#points'));
poserPhotos();
remplir();
afficher();
let rm;
addEventListener('resize', () => {
    clearTimeout(rm);
    rm = setTimeout(() => dimensions() !== mesuree && mesurer(), 120);
});
document.fonts?.load('750 90px Anybody').then(() => {
    metre = {};
    ajuster();
});
document.fonts?.load('600 30px "Pixelify Sans"').then(() => Points.symboles(Math.min(2, devicePixelRatio || 1)));
document.fonts?.ready.then(placer);
requestAnimationFrame(boucle);
mesuree = dimensions();
atteindre(location.hash);
addEventListener('hashchange', () => atteindre(location.hash));
// efface le jeton qu'une ancienne administration gardait dans localStorage, lisible par les autres sites de angelhydro.github.io
try {
    localStorage.removeItem('admin-token');
} catch {
    /* stockage bloqué : rien à effacer */
}

// ---------- administration : chargée seulement sur demande (#admin) ----------
function administrer() {
    if (location.hash !== '#admin' || top !== window || $('script[src="js/admin.js"]')) return;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/admin.css' }));
    for (const src of ['js/photos.js', 'js/admin.js']) document.head.append(Object.assign(document.createElement('script'), { src, async: false }));
}
if (/^\?admin\b/.test(location.search)) history.replaceState(null, '', location.pathname + '#admin'); // ancienne adresse
addEventListener('hashchange', administrer);
administrer();
