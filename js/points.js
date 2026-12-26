// Le site moderne : une seule nappe de points. Au repos elle ondule doucement, une vague la traverse
// à chaque geste, et les points se regroupent pour dessiner la figure de la section affichée.
'use strict';
const Points = (window.Points = {
    PAS: 24,
    OR: '#EBC06A',
    G: '{}<>/=;()01+*',
    ondes: [],
    fig: null,
    souris: null,
    presence: 0,
    zones: [],
    largeur: () => innerWidth,
    calme: matchMedia('(prefers-reduced-motion: reduce)').matches,
    cache: {},
    autre: 0,
    tour: 0,
    autreVise: 0,
    loupe: 0,
    init(toile) {
        this.toile = toile;
        this.c = toile.getContext('2d');
        this.p = [];
        this.taille();
    },
    taille() {
        const d = Math.min(2, devicePixelRatio || 1);
        this.W = this.largeur();
        this.H = innerHeight;
        this.toile.width = this.W * d;
        this.toile.height = this.H * d;
        this.toile.style.width = this.W + 'px';
        this.toile.style.height = this.H + 'px';
        this.c.setTransform(d, 0, 0, d, 0, 0);
        const anciens = this.p.filter(q => q.plus),
            s = this.PAS;
        this.p = [];
        this.maisons = {};
        this.bords ||= {};
        this.trame = [];
        for (let y = s / 2; y < this.H + s; y += s)
            for (let x = s / 2; x < this.W; x += s) {
                const q = { hx: x, hy: y };
                this.trame.push(q);
                this.p.push(q, { hx: x + s / 2, hy: y + s / 2, inter: 1 });
            }
        // la trame reste entière ; une seconde population, invisible au repos, dessine les figures
        for (let i = 0; i < 2800; i++) {
            const a = anciens[i],
                h = this.trame[(i * 37) % this.trame.length];
            this.p.push({ hx: h.hx, hy: h.hy, x: a ? a.x : h.hx, y: a ? a.y : h.hy, plus: 1, k: 0.7 + ((i * 37) % 100) / 170 });
        }
        this.p.forEach((q, i) => Object.assign(q, { vx: 0, vy: 0, ox: 0, oy: 0, t: 2, a: 0, g: (i * 7) % this.G.length, but: null, fin: false, m0: 0 }));
        this.symboles(d);
        this.fig = null;
    },
    // les symboles sont dessinés une fois, puis étirés : ils peuvent grandir et rétrécir sans à-coup
    symboles(d) {
        const n = (this.CASE = 40 * d),
            a = (this.planche = document.createElement('canvas')),
            c = a.getContext('2d');
        a.width = n * this.G.length;
        a.height = n * 2;
        c.font = `600 ${30 * d}px "Pixelify Sans",monospace`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        [this.OR, '#FFFFFF'].forEach((k, j) => {
            c.fillStyle = k;
            [...this.G].forEach((g, i) => c.fillText(g, (i + 0.5) * n, (j + 0.5) * n));
        });
    },
    // figure = liste de [x, y, taille] dans un carré de 400
    figure(nom) {
        if (!nom) return [];
        if (window.FIG[nom]) return window.FIG[nom];
        if (this.cache[nom]) return this.cache[nom];
        const F = [];
        // les deux photos partagent la même trame : chaque point connaît sa taille dans l'une et dans l'autre
        if (nom === 'photo') {
            const taille = (t, i) => parseInt(t[i], 36) / 4;
            for (let i = 0; i < 58 * 62; i++) {
                const a = taille(TRAMES.moi, i),
                    b = taille(TRAMES.enfant, i);
                if (a || b) F.push([27 + (i % 58) * 6, 33 + ((i / 58) | 0) * 6, a, 0, 0, b]);
            }
            return (this.cache[nom] = F);
        }
        if (nom === 'chouette') {
            Monde.HIBOU.forEach((l, j) => {
                for (let i = 0; i < 11; i++) {
                    const c = l[i];
                    if (c === '.') continue;
                    for (let b = 0; b < 3; b++)
                        for (let a = 0; a < 3; a++)
                            F.push([
                                200 + (i * 3 + a - 16) * 8,
                                200 + (j * 3 + b - 22) * 8,
                                c === '3' ? 3.4 : c === '2' ? 9.5 : c === '1' ? 6.4 : a === 1 && b === 1 ? 2 : 9.5,
                            ]);
                }
            });
            return (this.cache[nom] = F);
        }
        if (nom === 'cadran') {
            const oc = (r, n) => {
                for (let i = 0; i < n; i++) {
                    const a = (i / n) * Math.PI * 2,
                        m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) * 0.7071);
                    F.push([200 + (Math.cos(a) / m) * r, 200 + (Math.sin(a) / m) * r, r > 170 ? 5 : 3.4]);
                }
            };
            oc(192, 190);
            oc(176, 120);
            oc(140, 60);
            for (let h = 0; h < 12; h++)
                for (let k = 0; k < (h % 3 ? 3 : 6); k++) {
                    const a = (h / 6) * Math.PI,
                        r = 168 - k * 7;
                    for (const e of h % 3 ? [0] : [-4, 4]) F.push([200 + Math.sin(a) * r + Math.cos(a) * e, 200 - Math.cos(a) * r + Math.sin(a) * e, 5]);
                }
        } else {
            // un objet du monde rétro, relu pixel par pixel
            const o = Monde.OBJETS[nom] || Monde.OBJETS.livre,
                w = o.w + 2,
                h = o.h + 6,
                d = new Uint32Array(w * h),
                px = (x, y, c) => {
                    x |= 0;
                    y |= 0;
                    if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = c;
                };
            const s = {
                px,
                lis: (x, y) => d[y * w + x],
                r: (x, y, a, b, c) => {
                    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) px(x + i, y + j, c);
                },
            };
            o.f(s, 1, h - 2, 0);
            const u = Math.min(380 / w, 330 / h);
            for (let y = 0; y < h; y++)
                for (let x = 0; x < w; x++) {
                    const c = d[y * w + x];
                    if (!c) continue;
                    const l = ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + ((c >> 16) & 255) * 0.11) / 255;
                    if (l > 0.16) F.push([200 + (x + 0.5 - w / 2) * u, 200 + (y + 0.5 - h / 2) * u, u * (0.28 + l * 0.62)]);
                }
        }
        return (this.cache[nom] = F);
    },
    // associe deux nuages de même taille en gardant les voisins voisins : on coupe les deux en deux, encore et encore,
    // puis on échange les paires qui se croisent. Rend, pour chaque point de A, son indice dans B
    apparier(A, B, soin = 0) {
        const n = A.length,
            a = Int32Array.from(A, (_, i) => i),
            b = Int32Array.from(a);
        const couper = (l, h) => {
            if (h - l < 6) return;
            let x0 = 1e9,
                x1 = -1e9,
                y0 = 1e9,
                y1 = -1e9;
            for (let i = l; i < h; i++) {
                const q = B[b[i]];
                if (q.x < x0) x0 = q.x;
                if (q.x > x1) x1 = q.x;
                if (q.y < y0) y0 = q.y;
                if (q.y > y1) y1 = q.y;
            }
            const v = x1 - x0 > y1 - y0 ? 'x' : 'y',
                m = (l + h) >> 1;
            a.subarray(l, h).sort((i, j) => A[i][v] - A[j][v]);
            b.subarray(l, h).sort((i, j) => B[i][v] - B[j][v]);
            couper(l, m);
            couper(m, h);
        };
        couper(0, n);
        for (let k = n > 1 ? soin : 0; k > 0; k--) {
            const i = (Math.random() * n) | 0,
                j = (i + 1 + ((Math.random() ** 3 * (n - 1)) | 0)) % n,
                p = A[a[i]],
                q = A[a[j]],
                P = B[b[i]],
                Q = B[b[j]];
            if ((p.x - q.x) * (P.x - Q.x) + (p.y - q.y) * (P.y - Q.y) < 0) {
                const z = b[i];
                b[i] = b[j];
                b[j] = z;
            }
        }
        const R = new Int32Array(n);
        for (let i = 0; i < n; i++) R[a[i]] = b[i];
        return R;
    },
    // où va chaque point d'une figure quand elle se défait : la figure se déplie sur la trame comme un tissu
    maison(nom, T) {
        if (this.maisons[nom]) return this.maisons[nom];
        const n = T.length,
            C = T.map(b => ({ x: b[0], y: b[1] })),
            L = T.map((_, i) => {
                const h = this.trame[((i * this.trame.length) / n) | 0];
                return { x: h.hx, y: h.hy };
            }),
            R = this.apparier(C, L, 30000);
        return (this.maisons[nom] = T.map((_, i) => L[R[i]]));
    },
    // change de figure. Chaque point rejoint la place libre la plus proche ; s'il en manque, des points se dédoublent, s'il y en a trop, ils fusionnent
    viser(nom, scene) {
        if (this.fig === nom && this.scene === scene) return;
        const change = this.fig !== nom;
        if (change) {
            this.avant = this.fig;
            this.tc = performance.now() / 1000;
        }
        this.fig = nom;
        if (this.scene !== scene) this.haut = null;
        this.scene = scene;
        if (!change) return;
        const T = this.figure(nom),
            D = this.p.filter(q => q.but),
            m = D.length,
            n = T.length,
            t = performance.now() / 1000;
        if (!n) {
            for (const q of D) q.but = null;
            return;
        }
        const M = this.maison(nom, T),
            N = Math.min(2800, Math.max(m, n)),
            libres = this.p.filter(q => q.plus && !q.but),
            r = scene ? scene.getBoundingClientRect() : { left: 0, top: 0, width: 1, height: 1 },
            e = Math.min(r.width, r.height) / 400,
            cx = r.left + r.width / 2 - this.gauche(),
            cy = r.top + r.height / 2;
        for (let i = m; i < N; i++) {
            const q = libres[i - m],
                o = m ? D[(((i - m) * m) / (N - m)) | 0] : M[((i * n) / N) | 0];
            q.x = o.x;
            q.y = o.y;
            q.t = m ? o.t : 2;
            q.a = m ? o.a : 0;
            q.ox = q.oy = q.vx = q.vy = 0;
            D.push(q);
        }
        const J = Array.from({ length: N }, (_, i) => ((i * n) / N) | 0),
            R = this.apparier(
                D,
                J.map(i => ({ x: cx + (T[i][0] - 200) * e, y: cy + (T[i][1] - 200) * e })),
                70000,
            ),
            pris = new Uint8Array(n);
        // le changement part de l'endroit touché, sinon du cœur de la figure, et se propage comme une vague
        const o = this.touche && t - this.touche.t < 0.5 ? this.touche : { x: cx, y: cy },
            loin = Math.max(...D.map(q => Math.hypot(q.x - o.x, q.y - o.y)), 1);
        D.forEach((q, i) => {
            const j = J[R[i]];
            q.but = T[j];
            q.hx = M[j].x;
            q.hy = M[j].y;
            q.fin = !!pris[j];
            pris[j] = 1;
            q.sx = q.x;
            q.sy = q.y;
            q.st = q.t;
            q.sa = q.a;
            q.m0 = t + (Math.hypot(q.x - o.x, q.y - o.y) / loin) * 0.32;
        });
    },
    vider() {
        this.fig = this.scene = null;
        for (const q of this.p)
            if (q.but) {
                q.but = null;
                q.a = 0;
            }
    },
    // une figure a changé de dessin (nouvelle photo) : tout ce qui en dépend est à recalculer
    oublier(nom) {
        delete this.cache[nom];
        delete this.maisons[nom];
        delete this.bords[nom];
        if (this.fig === nom) this.fig = null;
    },
    // distance au contour d'une figure, sur une grille de 4 unités, calculée une fois par figure
    contour(nom) {
        if (!nom) return null;
        if (this.bords[nom]) return this.bords[nom];
        const n = 130,
            d = new Float32Array(n * n).fill(999),
            F = this.figure(nom).filter(b => Math.max(b[2], b[5] || 0) > 1);
        let pas = 12;
        for (let i = 1; i < F.length; i++) {
            const x = Math.abs(F[i][0] - F[i - 1][0]);
            if (x > 2 && F[i][1] === F[i - 1][1]) pas = Math.min(pas, x);
        }
        for (const [x, y] of F) {
            const X = Math.round((x + 60) / 4),
                Y = Math.round((y + 60) / 4);
            for (let j = -2; j < 3; j++)
                for (let i = -2; i < 3; i++) {
                    const o = (Y + j) * n + X + i,
                        v = Math.max(Math.abs((X + i) * 4 - 60 - x), Math.abs((Y + j) * 4 - 60 - y)) - pas / 2;
                    if (v < d[o]) d[o] = v;
                }
        }
        const p = (o, q, c) => {
            if (d[q] + c < d[o]) d[o] = d[q] + c;
        };
        for (let y = 1; y < n - 1; y++)
            for (let x = 1; x < n - 1; x++) {
                const o = y * n + x;
                p(o, o - 1, 4);
                p(o, o - n, 4);
                p(o, o - n - 1, 5.66);
                p(o, o - n + 1, 5.66);
            }
        for (let y = n - 2; y > 0; y--)
            for (let x = n - 2; x > 0; x--) {
                const o = y * n + x;
                p(o, o + 1, 4);
                p(o, o + n, 4);
                p(o, o + n + 1, 5.66);
                p(o, o + n - 1, 5.66);
            }
        return (this.bords[nom] = d);
    },
    // distance en pixels entre un point de l'écran et la figure affichée (négative dedans) ; pendant une transformation, on glisse d'un contour à l'autre
    ecart(x, y) {
        const P = this.pose;
        if (!P) return 999;
        const lire = nom => {
            const d = this.contour(nom);
            if (!d) return 999;
            let X = (x - P.cx) / P.e,
                Y = (y - P.cy) / P.e;
            if (nom === 'cadran') {
                const c = Math.cos(this.tour),
                    s = Math.sin(this.tour),
                    k = X;
                X = X * c + Y * s;
                Y = Y * c - k * s;
            }
            X = (X + 260) / 4;
            Y = (Y + 260) / 4;
            if (X < 1 || Y < 1 || X >= 128 || Y >= 128) return 999;
            const i = X | 0,
                j = Y | 0,
                u = X - i,
                v = Y - j,
                o = j * 130 + i;
            return ((d[o] * (1 - u) + d[o + 1] * u) * (1 - v) + (d[o + 130] * (1 - u) + d[o + 131] * u) * v) * P.e;
        };
        const b = lire(this.fig);
        if (P.u >= 1) return b;
        const a = lire(this.avant);
        return a + (b - a) * P.u;
    },
    gauche() {
        return this.toile.getBoundingClientRect().left;
    },
    onde(x, y, a = 1) {
        if (this.calme) return;
        this.touche = { x: x - this.gauche(), y, t: performance.now() / 1000 };
        this.ondes.push({ ...this.touche, a });
        if (this.ondes.length > 14) this.ondes.shift();
    },
    // une houle : une crête large qui pousse les points devant elle, puis une seconde plus basse
    champ(x, y, t) {
        let dx = 0,
            dy = 0,
            f = 0;
        for (const o of this.ondes) {
            const g = t - o.t,
                ex = x - o.x,
                ey = y - o.y,
                d = Math.sqrt(ex * ex + ey * ey) || 1,
                e = d - g * 420;
            if (e > 75 || e < -145) continue;
            const am = Math.exp(-g * (o.a < 1 ? 2.2 : 1.1)) * o.a * Math.min(1, g * 7),
                v = (Math.exp((-e * e) / 760) + 0.2 * Math.exp(-((e + 74) ** 2) / 500)) * am,
                p = Math.min(1, d / 60) * v * 11;
            f = Math.max(f, v) + 0.15 * Math.min(f, v);
            dx += (ex / d) * p;
            dy += (ey / d) * p;
        }
        return [dx, dy, 1 - Math.exp(-f * 1.4)];
    },
    // reprend l'horloge du voyage point par point, là où elle se trouve : la figure suivante se formera à partir d'elle
    prendre(P, tour) {
        const g = this.gauche(),
            L = this.p.filter(q => q.plus),
            T = this.figure('cadran');
        this.vider();
        this.tour = tour;
        this.fig = 'cadran';
        P.forEach((o, i) => {
            const q = L[i];
            if (!q) return;
            Object.assign(q, { but: T[i], x: o.x - g, y: o.y, ox: 0, oy: 0, vx: 0, vy: 0, t: o.t, a: 1, fin: false, m0: -9 });
        });
    },
    souffler(vx, vy) {
        for (const q of this.p)
            if (q.but) {
                q.vx += vx * q.k + (Math.random() - 0.5) * 500;
                q.vy += vy * q.k + (Math.random() - 0.5) * 300;
            }
    },
    rendu(t) {
        const dt = Math.min(0.034, t - (this.t || t)) || 0.016;
        this.t = t;
        const { c, W, H, calme } = this;
        c.clearRect(0, 0, W, H);
        this.ondes = this.ondes.filter(o => t - o.t < 2.4);
        const T = calme ? 0 : t,
            r = this.scene && this.scene.getBoundingClientRect(),
            g = this.gauche(),
            cx = r ? r.left + r.width / 2 - g : 0,
            cy = r ? r.top + r.height / 2 : 0,
            e = r ? Math.min(r.width, r.height) / 400 : 1,
            cadran = this.fig === 'cadran',
            photo = this.fig === 'photo',
            dY = r && this.haut != null ? cy - this.haut : 0,
            houle = this.ondes.length > 0,
            fondu = (a, b, x) => {
                x = Math.max(0, Math.min(1, (x - a) / (b - a)));
                return x * x * (3 - 2 * x);
            };
        const m = this.souris;
        // plus la figure s'éloigne du centre, plus elle se défait : c'est la molette qui l'ouvre et la referme
        const ec = r ? Math.min(1, Math.max(0, (Math.abs(cy - H / 2) / H - 0.3) / 0.38)) : 1,
            sc = calme ? 0 : ec * ec * (3 - 2 * ec);
        this.presence += ((m ? 1 : 0) - this.presence) * Math.min(1, dt * 9);
        if (m) this.ms = m;
        this.haut = r ? cy : null;
        this.pose = r && sc < 0.98 ? { cx, cy, e, u: fondu(0, 1, (t - (this.tc || 0)) / 0.85), sc } : null;
        this.dz = scrollY;
        if (!calme) this.tour -= dt * 0.12;
        this.autre += Math.max(-dt * 1.6, Math.min(dt * 1.6, this.autreVise - this.autre));
        for (const q of this.p) {
            const b = q.but;
            if (q.inter && !houle) continue;
            if (!b && !q.plus) {
                this.grain(q, t, T, r, cx, cy, e, sc, houle, fondu);
                continue;
            }
            if (!b) {
                q.a *= Math.exp(-9 * dt);
                if (q.a < 0.02) {
                    q.a = 0;
                    continue;
                }
                c.globalAlpha = q.a;
                c.fillStyle = this.OR;
                c.fillRect(q.x - q.t / 2, q.y - q.t / 2, q.t, q.t);
                continue;
            }
            let tx, ty, ts, ta;
            if (b) {
                let X = (b[0] - 200) * e,
                    Y = (b[1] - 200) * e;
                ts = b[2] * e * 0.78;
                ta = 1;
                if (cadran) {
                    const co = Math.cos(this.tour),
                        si = Math.sin(this.tour),
                        x = X;
                    X = x * co - Y * si;
                    Y = x * si + Y * co;
                } else if (photo) {
                    const ici = m && this.presence > 0.02 ? Math.exp(-((((cx + X - this.ms.x) ** 2 + (cy + Y - this.ms.y) ** 2) / 5200) ** 2)) * this.presence : 0,
                        d = Math.hypot(b[0] - 200, b[1] - 200) / 300,
                        au = Math.max(0, Math.min(1, (this.autre * 1.5 - d) * 4)),
                        z = au + ici - 2 * au * ici;
                    ts = (b[2] + (b[5] - b[2]) * z) * e * 0.78;
                }
                tx = cx + X;
                ty = cy + Y;
                if (!calme && !cadran) ty += Math.sin(b[0] * 0.02 + b[1] * 0.012 - T * 1.2) * 2.2;
                if (sc) {
                    tx += (q.hx - tx) * sc;
                    ty += (q.hy - ty) * sc;
                    ts += (2 - ts) * sc;
                    ta *= 1 - sc * 0.8;
                }
            }
            // le trajet est écrit d'avance (départ et arrivée en douceur) ; par-dessus, un ressort encaisse les pichenettes et l'élan de la molette
            const u = calme ? 1 : Math.max(0, Math.min(1, (t - q.m0) / 0.68)),
                k = u < 0.5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2;
            let eclat = 0;
            if (u < 1) {
                q.sy += dY;
                tx = q.sx + (tx - q.sx) * k;
                ty = q.sy + (ty - q.sy) * k;
                ts = q.st + (ts - q.st) * k;
                ta = q.sa + (ta - q.sa) * k;
                eclat = Math.sin(Math.PI * k) * Math.min(1, Math.hypot(tx - q.sx, ty - q.sy) / 40);
            } else if (q.fin) {
                q.but = null;
                q.fin = false;
                q.a = 0;
                continue;
            }
            if (calme) q.ox = q.oy = 0;
            else {
                q.oy -= dY * 0.4 * (q.k - 0.6);
                const am = Math.exp(-11 * dt),
                    kk = 95 * q.k;
                q.vx = (q.vx - q.ox * kk * dt) * am;
                q.vy = (q.vy - q.oy * kk * dt) * am;
                q.ox += q.vx * dt;
                q.oy += q.vy * dt;
            }
            q.x = tx + q.ox;
            q.y = ty + q.oy;
            q.t = photo && u === 1 ? q.t + (ts - q.t) * Math.min(1, dt * 14) : ts;
            q.a = ta;
            if (q.a < 0.01 || q.y < -20 || q.y > H + 20) continue;
            let x = q.x,
                y = q.y,
                voile = 1;
            if (!photo && sc < 0.5 && this.presence > 0.02 && this.ms) {
                const sx = x - this.ms.x,
                    sy = y - this.ms.y,
                    d2 = sx * sx + sy * sy;
                if (d2 < 4e4) {
                    const d = Math.sqrt(d2) || 1,
                        v = Math.exp(-d2 / 7000) * this.presence * 12;
                    x += (sx / d) * v;
                    y += (sy / d) * v;
                }
            }
            // une figure en train de se défaire s'efface devant les textes et les champs
            if (sc > 0.1) voile = 1 - Math.min(1, sc * 1.5) * 0.85 * (1 - this.libre(x, y));
            c.globalAlpha = Math.min(1, q.a * voile);
            c.fillStyle = eclat > 0.93 ? '#FFF3D6' : eclat > 0.45 ? '#F8DC9A' : this.OR;
            c.fillRect(x - q.t / 2, y - q.t / 2, q.t, q.t);
        }
        if (this.fig === 'logo' && sc < 0.3 && !calme) this.yeux(t, cx, cy, e);
        c.globalAlpha = 1;
    },
    // 0 sur un texte, 1 dès qu'on en sort : la trame remplit tout l'espace libre, jusqu'entre les lettres
    libre(x, y, a = 2, b = 13) {
        let k = 1;
        for (const z of this.zones) {
            const o = this.dz - z.y0,
                dy = Math.max(z.t - o - y, 0, y - z.b + o);
            if (dy > b) continue;
            const dx = Math.max(z.l - x, 0, x - z.r);
            if (dx > b) continue;
            const d = Math.hypot(dx, dy);
            if (d < b) k = Math.min(k, Math.max(0, (d - a) / (b - a)));
        }
        return k;
    },
    // un point de la trame : au repos il respire, et quand la houle passe il grossit, devient un symbole, puis redevient un point
    grain(q, t, T, r, cx, cy, e, sc, houle, fondu) {
        const c = this.c,
            s = this.calme ? 0 : Math.sin(q.hx * 0.011 + T * 0.85 + Math.sin(q.hy * 0.014 + T * 0.4) * 1.7),
            y0 = q.hy + s * 3;
        let dx = 0,
            dy = 0,
            f = 0;
        if (houle) [dx, dy, f] = this.champ(q.hx, y0, t);
        const repos = q.inter ? 0 : 0.12 + Math.max(0, s) * 0.1;
        if (f < 0.02) {
            if (q.inter) return;
            f = 0;
        } else {
            const X = q.hx + dx,
                Y = y0 + dy;
            let v = this.libre(X, Y);
            if (v && this.pose) v *= 1 - (1 - fondu(-1, 7, this.ecart(X, Y))) * (1 - this.pose.sc);
            f *= v;
            if (!v) return;
        }
        // au pied d'une figure ou d'une lettre le symbole rapetisse au lieu de disparaître : c'est lui qui dessine le contour
        const x = q.hx + dx,
            y = y0 + dy,
            g = q.inter ? fondu(0.3, 0.55, f) : fondu(0.18, 0.4, f),
            p = 2 + (q.inter ? 1.2 : 2.4) * fondu(0.02, 0.4, f) * (1 - g);
        c.globalAlpha = (repos + (0.7 - repos) * fondu(0.02, 0.4, f)) * (1 - g);
        if (c.globalAlpha > 0.01) {
            c.fillStyle = this.OR;
            c.fillRect(x - p / 2, y - p / 2, p, p);
        }
        if (g > 0.02) {
            const n = this.CASE,
                h = 9 + (q.inter ? 7 : 10) * g,
                b = fondu(0.6, 0.78, f),
                z = q.g * n;
            c.globalAlpha = g * (0.5 + 0.5 * f);
            c.drawImage(this.planche, z, 0, n, n, x - h / 2, y - h / 2, h, h);
            if (b > 0.02) {
                c.globalAlpha = b;
                c.drawImage(this.planche, z, n, n, n, x - h / 2, y - h / 2, h, h);
            }
        }
    },
    // indice : par moments, quelqu'un regarde par l'ouverture du logo
    yeux(t, cx, cy, e) {
        const u = t % 7.5,
            o = u > 2.2 && u < 5.6 ? (u > 3.9 && u < 4.05 ? 0.15 : Math.min(1, (u - 2.2) * 6, (5.6 - u) * 6)) : 0;
        if (o <= 0) return;
        const c = this.c,
            m = this.souris;
        c.globalAlpha = 1;
        for (const X of [108, 134]) {
            const x = cx + (X - 200) * e,
                y = cy - 14 * e,
                h = 17 * e * o;
            c.fillStyle = '#F8DC9A';
            c.fillRect(x - 8.5 * e, y - h / 2, 17 * e, h);
            if (o > 0.5) {
                const a = m ? Math.atan2(m.y - y, m.x - x) : t * 0.8;
                c.fillStyle = '#1B1229';
                c.fillRect(x + Math.cos(a) * 4 * e - 4 * e, y + Math.sin(a) * 4 * e - 4 * e, 8 * e, 8 * e);
            }
        }
    },
    // une pichenette : les points voisins sont chassés puis reviennent
    pousser(x, y, a = 1100) {
        x -= this.gauche();
        for (const q of this.p)
            if (q.but) {
                const dx = q.x - x,
                    dy = q.y - y,
                    d = Math.hypot(dx, dy) || 1,
                    v = Math.exp((-d * d) / 26000) * a * (0.6 + q.k * 0.6);
                q.vx += (dx / d) * v;
                q.vy += (dy / d) * v;
            }
    },
    // la figure est-elle sous ce point de l'écran ?
    dessus(x, y) {
        return this.ecart(x - this.gauche(), y) < 6;
    },
});
