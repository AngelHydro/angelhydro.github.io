// Transforme n'importe quelle photo en portrait du site, dans le navigateur :
// 44 × 50 pixels en 5 tons pour le cadre de la chambre, 58 × 62 points pour la version moderne.
// La photo d'origine n'est jamais envoyée : seul ce dessin est enregistré.
'use strict';
const Photos = {
    BAYER: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
    REGLAGES: { zoom: 1, x: 50, y: 40, clair: 50, fond: true },

    // l'image recadrée au format demandé, en niveaux de gris, avec un masque : 1 sur la personne, 0 sur le fond
    lire(image, w, h, r) {
        const t = document.createElement('canvas'),
            c = t.getContext('2d', { willReadFrequently: true });
        const e = Math.max(w / image.width, h / image.height) * r.zoom;
        t.width = w;
        t.height = h;
        c.fillStyle = '#808080';
        c.fillRect(0, 0, w, h);
        c.imageSmoothingQuality = 'high';
        c.drawImage(image, ((w - image.width * e) * r.x) / 100, ((h - image.height * e) * r.y) / 100, image.width * e, image.height * e);
        const d = c.getImageData(0, 0, w, h).data,
            gris = new Float32Array(w * h);
        for (let i = 0; i < gris.length; i++) gris[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
        return { gris, masque: r.fond ? this.detourer(d, w, h) : this.ovale(w, h) };
    },

    ovale(w, h) {
        const m = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = ((x / w - 0.5) / 0.47) ** 2 + ((y / h - 0.52) / 0.49) ** 2 < 1 ? 1 : 0;
        return m;
    },

    // le fond est ce qu'on atteint depuis les bords (haut et côtés) sans franchir de changement net de couleur
    detourer(d, w, h) {
        const m = new Uint8Array(w * h).fill(1),
            file = [];
        const ecart = (i, j) => Math.hypot(d[i * 4] - d[j * 4], d[i * 4 + 1] - d[j * 4 + 1], d[i * 4 + 2] - d[j * 4 + 2]);
        const partir = i => {
            if (m[i]) {
                m[i] = 0;
                file.push([i, i]);
            }
        };
        for (let x = 0; x < w; x++) partir(x);
        for (let y = 0; y < h * 0.6; y++) {
            partir(y * w);
            partir(y * w + w - 1);
        }
        while (file.length) {
            const [i, source] = file.pop(),
                x = i % w;
            for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
                if (j < 0 || j >= m.length || !m[j] || ecart(i, j) > 13 || ecart(source, j) > 62) continue;
                m[j] = 0;
                file.push([j, source]);
            }
        }
        // fond trop chargé ou visage mangé : mieux vaut un simple ovale
        const seul = this.principal(m, w);
        const reste = seul.reduce((a, b) => a + b, 0) / m.length;
        return reste < 0.22 || reste > 0.93 ? this.ovale(w, h) : seul;
    },

    // étale les tons de la personne du plus sombre au plus clair, et creuse les traits par rapport à leur voisinage
    tons({ gris, masque }, w, h, clair) {
        const v = [...gris].filter((_, i) => masque[i]).sort((a, b) => a - b);
        const a = v[(v.length * 0.05) | 0],
            b = v[(v.length * 0.96) | 0],
            g = 2 ** ((50 - clair) / 32);
        const flou = this.flou(gris, masque, w, h, Math.round(w / 11));
        return gris.map((l, i) => Math.min(1, Math.max(0, (l + (l - flou[i]) * 0.9 - a) / Math.max(0.05, b - a))) ** g);
    },

    // moyenne des voisins, sans mélanger la personne et le fond (sommes cumulées)
    flou(gris, masque, w, h, r) {
        const S = new Float64Array((w + 1) * (h + 1)),
            N = new Float64Array((w + 1) * (h + 1)),
            sortie = new Float32Array(w * h);
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                const i = y * w + x,
                    o = (y + 1) * (w + 1) + x + 1;
                S[o] = (masque[i] ? gris[i] : 0) + S[o - 1] + S[o - w - 1] - S[o - w - 2];
                N[o] = masque[i] + N[o - 1] + N[o - w - 1] - N[o - w - 2];
            }
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                const x0 = Math.max(0, x - r),
                    x1 = Math.min(w, x + r + 1),
                    y0 = Math.max(0, y - r) * (w + 1),
                    y1 = Math.min(h, y + r + 1) * (w + 1);
                const somme = T => T[y1 + x1] - T[y1 + x0] - T[y0 + x1] + T[y0 + x0];
                sortie[y * w + x] = somme(S) / Math.max(1, somme(N));
            }
        return sortie;
    },

    // ne garde que le plus grand morceau du masque : les miettes de fond disparaissent
    principal(m, w) {
        const vu = new Uint8Array(m.length);
        let mieux = [];
        for (let d = 0; d < m.length; d++) {
            if (!m[d] || vu[d]) continue;
            const morceau = [d];
            vu[d] = 1;
            for (let k = 0; k < morceau.length; k++) {
                const i = morceau[k],
                    x = i % w;
                for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
                    if (j >= 0 && j < m.length && m[j] && !vu[j]) {
                        vu[j] = 1;
                        morceau.push(j);
                    }
            }
            if (morceau.length > mieux.length) mieux = morceau;
        }
        const s = new Uint8Array(m.length);
        for (const i of mieux) s[i] = 1;
        return s;
    },

    convertir(image, r) {
        // on travaille en 4 fois plus fin, puis chaque point prend la moyenne de sa case
        const reduire = (W, H) => {
            const k = 4,
                w = W * k,
                h = H * k,
                L = this.lire(image, w, h, r),
                T = this.tons(L, w, h, r.clair),
                S = [];
            for (let y = 0; y < H; y++)
                for (let x = 0; x < W; x++) {
                    let s = 0,
                        n = 0;
                    for (let j = 0; j < k; j++)
                        for (let i = 0; i < k; i++) {
                            const o = (y * k + j) * w + x * k + i;
                            if (L.masque[o]) {
                                s += T[o];
                                n++;
                            }
                        }
                    S.push(n >= (k * k) / 2 ? s / n : -1);
                }
            return S;
        };
        const points = reduire(58, 62)
            .map(l => (l < 0 ? '0' : Math.round((1.6 + l * 6.6) * 4).toString(36)))
            .join('');
        const pixels = reduire(44, 50)
            .map((l, i) => {
                if (l < 0) return 3;
                const s = (this.BAYER[(((i / 44) | 0) % 4) * 4 + ((i % 44) % 4)] + 0.5) / 16;
                return Math.min(4, Math.floor(l * 4 + s));
            })
            .join('');
        return { pixels, points };
    },

    // aperçus dans le panneau : le cadre de la chambre, puis les points
    dessiner(toile, { pixels, points }, sorte) {
        const c = toile.getContext('2d');
        if (sorte === 'pixels') {
            toile.width = 44;
            toile.height = 50;
            [...pixels].forEach((t, i) => {
                c.fillStyle = ['#5A3B1E', '#94691F', '#C2912F', '#EBC06A', '#F8DC9A'][t];
                c.fillRect(i % 44, (i / 44) | 0, 1, 1);
            });
        } else {
            toile.width = 58 * 6;
            toile.height = 62 * 6;
            c.fillStyle = '#EBC06A';
            [...points].forEach((p, i) => {
                const t = (parseInt(p, 36) / 4) * 0.78;
                c.fillRect((i % 58) * 6 + 3 - t / 2, ((i / 58) | 0) * 6 + 3 - t / 2, t, t);
            });
        }
    },
};
