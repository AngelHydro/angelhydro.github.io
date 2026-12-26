// Le monde rétro : la maison d'Angel en coupe, du toit au sanctuaire.
// Tout est dessiné une fois dans un tampon de pixels, puis la caméra, la lumière et les vagues le parcourent.
'use strict';
{
    const C = h => ((255 << 24) | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0;
    const [N, M, V, V2, L, L2, O, OC, OB, OF, BR, BR2] = [
        '#1B1229',
        '#2B1D40',
        '#4A4258',
        '#6A5F80',
        '#C0B2D8',
        '#E9E0F4',
        '#EBC06A',
        '#F8DC9A',
        '#B98A2E',
        '#94691F',
        '#5A3A22',
        '#38243A',
    ].map(C);
    const [MUR, MUR2, MURC, B1, B2, B3] = ['#3D2F52', '#4A3B62', '#33264A', '#7A5030', '#93643A', '#5A3A22'].map(C);
    const [P0, P1, P2, P3, CY, VE, VE2, VE3, CR, RG] = ['#2E2842', '#453E5C', '#5C5476', '#7C7496', '#9FF3FF', '#2F5D34', '#4E8A3E', '#8CC65A', '#C9A779', '#D9685F'].map(
        C,
    );
    const TONS = [BR, OF, OB, O, OC];
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
    const seuil = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
    const mele = (a, b, k) => {
        const f = d => (((a >>> d) & 255) * (1 - k) + ((b >>> d) & 255) * k) & 255;
        return ((255 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)) >>> 0;
    };
    const octo = (x, y) => {
        x = Math.abs(x);
        y = Math.abs(y);
        return Math.max(x, y, (x + y) * 0.7071);
    };
    const borne = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
    const doux = v => {
        v = borne(v);
        return v * v * (3 - 2 * v);
    };

    class Tampon {
        constructor(w, h) {
            this.w = w;
            this.h = h;
            this.d = new Uint32Array(w * h);
        }
        px(x, y, c) {
            x |= 0;
            y |= 0;
            if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
        }
        lis(x, y) {
            return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
        }
        r(x, y, w, h, c) {
            x |= 0;
            y |= 0;
            for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
                this.d.fill(c, j * this.w + Math.max(0, x), j * this.w + Math.max(0, Math.min(this.w, (x + w) | 0)));
        }
        tr(x, y, a, c) {
            if (a > seuil(x, y)) this.px(x, y, c);
        }
        art(lignes, x, y, pal) {
            lignes.forEach((l, j) => {
                for (let i = 0; i < l.length; i++) if (pal[l[i]]) this.px(x + i, y + j, pal[l[i]]);
            });
        }
    }

    // ---------- Objets des projets : (x, y) = coin bas gauche ----------
    const OBJETS = {
        machine: {
            nom: 'Machine à coudre',
            w: 57,
            h: 38,
            f(s, x, y, t = 0) {
                const ai = Math.round(Math.abs(Math.sin(t * 9)) * 3);
                s.r(x, y - 6, 54, 6, O);
                s.r(x, y - 6, 54, 1, OC);
                s.r(x, y - 1, 54, 1, OF);
                s.r(x + 38, y - 26, 13, 20, O);
                s.r(x + 38, y - 26, 2, 20, OC);
                s.r(x + 48, y - 26, 3, 20, OF);
                s.r(x + 6, y - 32, 45, 10, O);
                s.r(x + 6, y - 32, 45, 2, OC);
                s.r(x + 16, y - 23, 23, 1, OF);
                s.r(x + 5, y - 30, 10, 17, O);
                s.r(x + 5, y - 30, 2, 17, OC);
                s.r(x + 13, y - 22, 2, 9, OF);
                s.r(x + 9, y - 13, 2, 4 + ai, L2);
                s.r(x + 7, y - 8, 6, 1, V);
                s.r(x + 51, y - 28, 3, 8, BR);
                s.r(x + 54, y - 27 + (ai > 1 ? 1 : 0), 2, 6, O);
                s.r(x + 30, y - 37, 5, 5, L);
                s.r(x + 29, y - 38, 7, 1, BR);
                s.r(x + 29, y - 33, 7, 1, BR);
                s.r(x + 20, y - 29, 12, 3, N);
                s.r(x + 22, y - 28, 2, 1, O);
                s.r(x + 26, y - 28, 4, 1, O);
            },
        },
        coupe: {
            nom: 'Trophée',
            w: 28,
            h: 32,
            f(s, x, y, t = 0) {
                s.r(x + 5, y - 4, 16, 4, BR);
                s.r(x + 5, y - 4, 16, 1, B2);
                s.r(x + 9, y - 7, 8, 3, OF);
                s.r(x + 11, y - 13, 4, 6, O);
                for (let j = 0; j < 17; j++) {
                    const k = 11 - Math.max(0, j - 8);
                    s.r(x + 13 - k, y - 30 + j, k * 2, 1, O);
                    s.r(x + 13 - k, y - 30 + j, 2, 1, OC);
                    s.r(x + 10 + k, y - 30 + j, 3, 1, OF);
                }
                s.r(x + 1, y - 31, 24, 2, OC);
                for (const d of [-1, 1]) {
                    const X = x + 13 + d * 13;
                    s.r(X - 1, y - 28, 2, 8, O);
                    s.r(X - (d > 0 ? 3 : 0), y - 28, 3, 2, O);
                    s.r(X - (d > 0 ? 4 : 0), y - 20, 4, 2, O);
                }
                s.r(x + 10, y - 26, 1, 7, BR);
                s.r(x + 9, y - 20, 2, 2, BR);
                s.r(x + 15, y - 26, 1, 7, BR);
                s.r(x + 14, y - 20, 2, 2, BR);
                s.r(x + 10, y - 26, 6, 1, BR);
                const e = ((t * 14) | 0) % 70;
                if (t && e < 24)
                    for (let j = 0; j < 15; j++) {
                        const X = x + 3 + e - (j >> 1);
                        if (s.lis(X, y - 29 + j) === O) s.px(X, y - 29 + j, L2);
                    }
            },
        },
        ordi: {
            nom: 'Ordinateur',
            w: 40,
            h: 34,
            f(s, x, y, t = 0) {
                s.r(x, y - 34, 40, 26, L);
                s.r(x, y - 34, 40, 2, L2);
                s.r(x + 37, y - 34, 3, 26, V2);
                s.r(x + 4, y - 30, 31, 18, N);
                s.r(x + 8, y - 8, 24, 4, V2);
                s.r(x + 2, y - 4, 36, 4, L);
                s.r(x + 2, y - 4, 36, 1, L2);
                const n = t ? ((t * 12) | 0) % 74 : 60,
                    lg = [13, 9, 17, 6, 14];
                let r = n;
                lg.forEach((k, j) => {
                    const q = borne(r, 0, k);
                    if (q > 0) s.r(x + 7 + (j === 1 || j === 2 ? 3 : 0), y - 28 + j * 3, q, 1, j % 2 ? O : L);
                    r -= k;
                });
                if ((t * 2) % 1 < 0.5) s.r(x + 7, y - 14, 3, 1, O);
            },
        },
        livre: {
            nom: 'Livre',
            w: 40,
            h: 22,
            f(s, x, y, t = 0) {
                s.r(x, y - 3, 40, 3, BR);
                for (let i = 0; i < 18; i++) {
                    const h = 14 + Math.round(3 * Math.sin(i / 5.5));
                    s.r(x + 2 + i, y - 3 - h, 1, h, L2);
                    s.r(x + 37 - i, y - 3 - h, 1, h, L);
                }
                for (let j = 0; j < 4; j++) {
                    s.r(x + 5, y - 15 + j * 3, 11, 1, V2);
                    s.r(x + 24, y - 15 + j * 3, j === 3 ? 6 : 11, 1, V2);
                }
                s.r(x + 19, y - 17, 2, 15, OF);
                if (t) {
                    const k = Math.round(Math.sin(t * 2) * 2);
                    s.r(x + 30 + k, y - 24, 2, 9, O);
                }
            },
        },
        disquette: {
            nom: 'Disquette',
            w: 30,
            h: 30,
            f(s, x, y) {
                s.r(x, y - 30, 30, 30, C('#4453C4'));
                s.r(x, y - 30, 30, 1, C('#7F8EF0'));
                s.r(x + 27, y - 30, 3, 3, N);
                s.r(x + 28, y - 27, 2, 27, C('#232A70'));
                s.r(x + 8, y - 30, 15, 10, L);
                s.r(x + 17, y - 28, 4, 7, C('#232A70'));
                s.r(x + 4, y - 16, 22, 14, L2);
                s.r(x + 7, y - 12, 14, 1, OF);
                s.r(x + 7, y - 8, 10, 1, OF);
            },
        },
    };
    const HIBOU = [
        '..11...11..',
        '..1111111..',
        '.111111111.',
        '.1ff111ff1.',
        '.1fp111pf1.',
        '.111121111.',
        '.111121111.',
        '11313131311',
        '11131313111',
        '11313131311',
        '11131313111',
        '.113131311.',
        '.111111111.',
        '..1111111..',
        '..2.2.2.2..',
    ];
    // glyphes 3 × 5 cachés sous les points du ciel
    const GLYPHES = ['75557', '26227', '32623', '62326', '12421', '42124', '11244', '07070', '02720', '05250', '02024']; // 0 1 { } < > / = + * ;

    const CELERITE = 105; // vitesse des vagues, en pixels du monde par seconde

    const Monde = (window.Monde = {
        OBJETS,
        HIBOU,
        TONS,
        seuil,
        octo,
        // un objet dessiné seul, dans son propre tampon
        croquis(nom, marge, pied) {
            const o = OBJETS[nom] || OBJETS.livre,
                s = new Tampon(o.w + 2, o.h + marge);
            o.f(s, 1, s.h - pied, 0);
            return s;
        },
        glisse: 0,
        pret: false,
        largeur: () => innerWidth,
        hauteur: () => innerHeight,
        cam: 0,
        ech: 4,
        vagues: [],
        allume: [],
        tension: 0,
        hublot: 1,
        orParti: false,
        aiguille: 0,
        rayonVitrail: 20,
        objets: [],
        vise: -1,
        calme: matchMedia('(prefers-reduced-motion: reduce)').matches,
        // étage k → ligne du monde
        Y(k) {
            return k * (this.H + this.F);
        },
        init(toile) {
            this.toile = toile;
            this.x = toile.getContext('2d');
            this.F = 14;
            this.poussieres = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.4 + Math.random(), p: i }));
            this.fumees = [];
            this.photo = 0;
            this.photoVise = 0;
            this.lettre = null;
            this.souris = null;
            this.halo = 0;
            this.taille();
            this.pret = true;
        },
        taille() {
            const w = this.largeur(),
                h = this.hauteur();
            this.ech = Math.max(2, Math.round(w < 600 ? w / 130 : w < 900 ? w / 200 : Math.min(h / 215, w / 330)));
            this.W = Math.ceil(w / this.ech);
            this.H = Math.ceil(h / this.ech);
            this.etroit = this.W < 240;
            this.toile.width = this.W;
            this.toile.height = this.H + 1;
            this.toile.style.width = this.W * this.ech + 'px';
            this.toile.style.height = (this.H + 1) * this.ech + 'px';
            this.im = this.x.createImageData(this.W, this.H + 1);
            this.sortie = new Uint32Array(this.im.data.buffer);
            this.sc = new Tampon(this.W, this.H + 1);
            this.dx = new Float32Array(this.W * (this.H + 1));
            this.dy = new Float32Array(this.W * (this.H + 1));
            this.fo = new Float32Array(this.W * (this.H + 1));
            this.base = new Uint32Array(this.sc.d.length);
            this.cle = null;
            this.batir();
        },
        toit(x) {
            return this.faite ? this.faite[borne(x | 0, 0, this.W - 1)] : 0;
        },
        ligneToit(x) {
            return Math.round(this.pic.y + Math.abs(x - this.pic.x) * this.pente);
        },
        batir() {
            const { W, H, F, etroit } = this,
                HT = this.Y(4) + H,
                s = (this.net = new Tampon(W, HT + 4));
            this.pic = { x: Math.round(W * (etroit ? 0.62 : 0.68)), y: Math.round(H * (etroit ? 0.6 : 0.5)) };
            this.pente = (H + F + (etroit ? 26 : 46) - this.pic.y) / this.pic.x;
            this.faite = Int32Array.from({ length: W }, (_, x) => this.ligneToit(x));
            // petit écran : le sol est à mi-hauteur, la boîte de texte occupe le dessous
            const sol = k => this.Y(k) + (etroit ? Math.round(H * 0.5) : H - 20);
            this.sol = sol;
            this.ciel();
            this.combles(s, sol);
            this.atelier(s, sol);
            this.cave(s, sol);
            this.temple(s);
            this.tube(s);
            // version éteinte : même dessin, noyé dans la nuit
            this.nuit = new Uint32Array(s.d.length);
            const memo = new Map();
            for (let i = 0; i < s.d.length; i++) {
                const c = s.d[i];
                if (!c) continue;
                let n = memo.get(c);
                if (!n) memo.set(c, (n = mele(c, N, 0.7)));
                this.nuit[i] = n;
            }
            this.facade();
            const m = this.lampe;
            this.lumieres = [
                { k: 1, x: m.x - 4, y: m.y + 6, R: etroit ? 150 : 260 },
                { k: 2, x: this.suspension.x, y: this.suspension.y + 26, R: etroit ? 150 : 270 },
                ...this.bougies.map(b => ({ k: 3, x: b.x, y: b.y, R: etroit ? 120 : 190, tremble: 1 })),
                { k: 4, x: W >> 1, y: this.Y(4) + H * 0.52, R: etroit ? 185 : 175, temple: 1 },
            ];
            this.placerObjets();
        },
        ciel() {
            const { W, H } = this,
                s = (this.fond = new Tampon(W, H * 2));
            for (let y = 0; y < s.h; y++) {
                const t = y / H;
                for (let x = 0; x < W; x++) {
                    s.px(x, y, t < 0.5 ? N : M);
                    if (t < 0.5) s.tr(x, y, (t - 0.1) / 0.4, M);
                    else s.tr(x, y, ((t - 0.5) / 0.5) * 0.8, V);
                }
            }
            const r = this.etroit ? 10 : 14,
                cx = Math.round(W * (this.etroit ? 0.86 : 0.9)),
                cy = Math.round(H * (this.etroit ? 0.575 : 0.2));
            this.lunePos = { x: cx, y: cy };
            for (let y = -r * 3; y <= r * 3; y++)
                for (let x = -r * 3; x <= r * 3; x++) {
                    const o = octo(x, y);
                    if (o <= r && octo(x + r * 0.42, y + r * 0.3) > r * 0.86) s.px(cx + x, cy + y, x + y < r * 0.8 ? OC : O);
                    else if (o < r * 3) {
                        const c = s.lis(cx + x, cy + y);
                        s.tr(cx + x, cy + y, (1 - o / r / 3) * 0.7, c === N ? M : c === M ? V : c);
                    }
                }
            // nuages : tuile de 512 px qui défile
            const n = (this.nuages = new Tampon(512, H));
            let g = 7;
            const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
            for (let k = 0; k < 7; k++) {
                const X = al() * 512,
                    Y = H * (0.08 + al() * 0.6),
                    w = 26 + al() * 46;
                for (let q = 0; q < 6; q++) {
                    const bx = X + (q / 5 - 0.5) * w * 1.5,
                        br = w * (0.13 + 0.17 * Math.sin((q / 5) * Math.PI));
                    for (let y = -br | 0; y <= 2; y++)
                        for (let x = (-br * 1.7) | 0; x < br * 1.7; x++)
                            if ((x / 1.7) ** 2 + y * y < br * br) {
                                const px = (((bx + x) % 512) + 512) % 512,
                                    py = Y + y;
                                n.px(px, py, y < -br * 0.55 ? V2 : V);
                            }
                }
            }
        },
        combles(s, sol) {
            const { W, H, etroit } = this,
                bas = this.Y(1) + H;
            for (let x = 0; x < W; x++) {
                const t = this.toit(x);
                for (let j = -1; j < 11; j++) {
                    const a = x - this.pic.x,
                        u = (((a + j) % 16) + 16) % 16,
                        v = (((a - j * 2) % 16) + 16) % 16; // tuiles vernissées en losanges, comme à Dijon
                    s.px(x, t + j, j < 1 ? OC : j > 8 ? BR2 : u < 3 || v < 3 ? OC : u > 11 ? C('#9C3B34') : v > 10 ? C('#3C6B4A') : O);
                }
                for (let y = t + 11; y < bas; y++) {
                    const p = x % 22;
                    s.px(x, y, p === 0 ? MURC : p === 1 ? MUR2 : MUR);
                    if (y - t < 60) s.tr(x, y, 0.7 - (y - t - 11) / 50, MURC);
                }
                for (let j = 11; j < 17; j++) s.px(x, t + j, j === 11 ? B2 : j === 16 ? BR2 : B1); // chevron
            }
            const S = sol(1),
                dx = etroit ? W - 66 : Math.round(W * 0.64),
                dl = etroit ? 54 : W - 14 - dx,
                dt = S - 40;
            // plancher
            s.r(0, S, W, bas - S, B1);
            s.r(0, S, W, 1, B2);
            for (let y = S; y < bas; y++) for (let x = 0; x < W; x++) if (((y - S) % 7 === 0 && y > S) || (x * 3 + (((y - S) / 7) | 0) * 37) % 89 < 1) s.px(x, y, B3);
            // tapis
            const tx = Math.round(W * (etroit ? 0.1 : 0.3)),
                tl = etroit ? 70 : 120;
            for (let j = 0; j < 9; j++) for (let x = -j; x < tl + j; x++) s.px(tx + x, S + 4 + j, j === 0 || j === 8 ? OF : (x + j) % 12 < 4 ? O : C('#6B4FA0'));
            // lucarne octogonale : on voit le ciel au travers
            const f = (this.lucarne = { x: Math.round(W * (etroit ? 0.78 : 0.6)), y: this.Y(1) + (etroit ? 40 : 52), r: etroit ? 15 : 24 });
            for (let y = -f.r - 4; y <= f.r + 4; y++)
                for (let x = -f.r - 4; x <= f.r + 4; x++) {
                    const o = octo(x, y);
                    if (o <= f.r) s.px(f.x + x, f.y + y, 0);
                    else if (o <= f.r + 4) s.px(f.x + x, f.y + y, x + y < 0 ? B2 : B3);
                }
            s.r(f.x - 1, f.y - f.r, 2, f.r * 2, B1);
            s.r(f.x - f.r, f.y - 1, f.r * 2, 2, B1);
            // cadre du portrait
            const c = (this.cadre = etroit ? { x: 8, y: this.Y(1) + 50 } : { x: Math.round(W * 0.74), y: this.Y(1) + 28 });
            s.r(c.x + 2, c.y + 3, 52, 58, MURC);
            s.r(c.x, c.y, 52, 58, OF);
            s.r(c.x + 1, c.y + 1, 50, 56, O);
            s.r(c.x + 1, c.y + 1, 50, 1, OC);
            s.r(c.x + 3, c.y + 3, 46, 52, BR);
            // bureau
            s.r(dx, dt, dl, 4, B2);
            s.r(dx, dt, dl, 1, O);
            s.r(dx, dt + 4, dl, 1, BR2);
            s.r(dx + 3, dt + 5, 4, 35, B3);
            s.r(dx + dl - 34, dt + 5, 30, 35, B1);
            for (let k = 0; k < 3; k++) {
                s.r(dx + dl - 32, dt + 7 + k * 11, 26, 9, B2);
                s.r(dx + dl - 21, dt + 11 + k * 11, 4, 1, O);
            }
            // vieil ordinateur
            const e = (this.ecran = { x: dx + (etroit ? 6 : 14), y: dt - 42, w: 38, h: 24 });
            s.r(e.x - 5, e.y - 5, 50, 36, L);
            s.r(e.x - 5, e.y - 5, 50, 1, L2);
            s.r(e.x + 42, e.y - 5, 3, 36, V2);
            s.r(e.x - 1, e.y - 1, 40, 26, V2);
            s.r(e.x, e.y, 38, 24, N);
            s.r(e.x + 32, e.y + 27, 6, 1, OF);
            s.r(e.x + 6, e.y + 31, 28, 5, V2);
            s.r(e.x - 7, e.y + 36, 54, 6, L);
            s.r(e.x - 7, e.y + 36, 54, 1, L2);
            for (let i = 0; i < 24; i++) s.r(e.x - 5 + i * 2, e.y + 38 + (i % 2), 1, 1, V2);
            // lampe de bureau, tasse, livres
            const l = (this.lampe = { x: dx + (etroit ? 52 : 76), y: dt - 30 });
            if (!etroit) {
                s.r(l.x - 4, dt - 2, 12, 2, OF);
                s.r(l.x + 1, dt - 20, 2, 18, OF);
                s.r(l.x - 1, dt - 27, 2, 8, OF);
                s.r(l.x - 5, dt - 31, 5, 4, OF);
                for (let j = 0; j < 6; j++) s.r(l.x - 9 - (j >> 1), dt - 33 + j, 9 + (j >> 1), 1, j ? O : OC);
                s.r(l.x - 10, dt - 27, 7, 1, L2);
            }
            if (!etroit) {
                const q = dx + 90;
                [
                    [RG, 20],
                    [C('#4E8A3E'), 22],
                    [C('#4453C4'), 18],
                    [O, 21],
                ].forEach(([k, w], j) => {
                    s.r(q + (j % 2) * 2, dt - 4 - j * 4, w, 4, k);
                    s.r(q + (j % 2) * 2 + 3, dt - 3 - j * 4, 2, 2, L2);
                });
            }
            this.tasse = { x: dx + (etroit ? 200 : 66), y: dt };
            s.r(this.tasse.x, dt - 6, 6, 6, L2);
            s.r(this.tasse.x + 6, dt - 5, 2, 3, L2);
            // lit, à gauche
            if (!etroit) {
                s.r(0, S - 24, 74, 20, C('#6B4FA0'));
                s.r(0, S - 24, 74, 2, C('#8F76C2'));
                for (let i = 0; i < 74; i++) if ((i >> 3) % 2) s.r(i, S - 14, 1, 10, C('#5A4090'));
                s.r(0, S - 30, 24, 8, L2);
                s.r(74, S - 34, 5, 34, B1);
                s.r(74, S - 34, 5, 1, O);
                s.r(0, S - 4, 74, 4, B3);
            }
            this.dalle(s, 1);
        },
        dalle(s, k) {
            const y = this.Y(k) + this.H,
                { W, F } = this;
            s.r(0, y, W, F, BR2);
            s.r(0, y, W, 2, B3);
            s.r(0, y + F - 2, W, 2, B3);
            for (let x = 9; x < W; x += 34) {
                s.r(x, y + 3, 14, F - 6, B1);
                s.r(x, y + 3, 14, 1, B2);
                s.r(x + 4, y + 6, 6, 3, B3);
            }
        },
        atelier(s, sol) {
            const { W, H, etroit } = this,
                y0 = this.Y(2),
                S = sol(2) + 20,
                tb = (this.etabli = S - (etroit ? 24 : 50)),
                fin = y0 + H;
            for (let y = y0; y < tb; y++)
                for (let x = 0; x < W; x++) {
                    const j = (y - y0) % 12,
                        b = (((y - y0) / 12) | 0) * 19;
                    s.px(x, y, j === 0 ? MURC : j === 1 ? MUR2 : (x + b) % 53 === 0 ? MURC : MUR);
                }
            for (const x of etroit ? [0] : [0, Math.round(W * 0.47)]) {
                s.r(x, y0, 7, tb - y0, B1);
                s.r(x, y0, 1, tb - y0, B2);
                s.r(x + 6, y0, 1, tb - y0, B3);
            }
            s.r(0, y0, W, 7, B1);
            s.r(0, y0 + 6, W, 1, B3);
            // étagère : bobines du club couture et boîtes
            const ex = etroit ? 14 : Math.round(W * 0.56),
                ey = y0 + (etroit ? 38 : 58),
                el = etroit ? W - 40 : 112;
            s.r(ex, ey, el, 4, B2);
            s.r(ex, ey, el, 1, O);
            s.r(ex, ey + 4, el, 1, MURC);
            s.r(ex + 6, ey + 4, 3, 6, B3);
            s.r(ex + el - 9, ey + 4, 3, 6, B3);
            [O, L, C('#7FE0A8'), RG, C('#7F8EF0'), OB, L2].slice(0, etroit ? 5 : 7).forEach((c, k) => {
                const X = ex + 5 + k * 15;
                s.r(X, ey - 11, 10, 2, B2);
                s.r(X + 1, ey - 9, 8, 7, c);
                s.r(X + 1, ey - 7, 8, 1, BR2);
                s.r(X + 1, ey - 4, 8, 1, BR2);
                s.r(X, ey - 2, 10, 2, B3);
            });
            // horloge
            this.horloge = etroit ? null : { x: Math.round(W * 0.52) + 2, y: y0 + 40 };
            if (this.horloge) {
                const h = this.horloge;
                for (let y = -10; y <= 10; y++)
                    for (let x = -10; x <= 10; x++) {
                        const o = octo(x, y);
                        if (o <= 10) s.px(h.x + x, h.y + y, o > 8 ? O : L2);
                    }
            }
            this.suspension = { x: Math.round(W * (etroit ? 0.78 : 0.74)), y: y0 + 7 };
            // établi
            s.r(0, tb, W, fin - tb, B1);
            s.r(0, tb, W, 2, O);
            s.r(0, tb + 2, W, 2, B2);
            for (let y = tb + 4; y < fin; y++)
                for (let x = 0; x < W; x++) if ((y - tb) % 12 === 0 || (x * 3 + (((y - tb) / 12) | 0) * 37) % 97 < 2 || seuil(x, y) < (y - tb) / 110) s.px(x, y, B3);
            this.dalle(s, 2);
        },
        cave(s, sol) {
            const { W, H, etroit } = this,
                y0 = this.Y(3),
                S = sol(3);
            for (let y = y0; y < y0 + H; y++)
                for (let x = 0; x < W; x++) {
                    const j = ((y - y0) / 11) | 0,
                        a = (x + (j % 2) * 12 + j * 5) % 25,
                        b = (y - y0) % 11;
                    s.px(x, y, a === 0 || b === 0 ? P0 : a === 1 || b === 1 ? P2 : ((((x + (j % 2) * 12 + j * 5) / 25) | 0) * 7 + j * 13) % 9 === 0 ? P2 : P1);
                }
            // voûte
            const cx = W / 2;
            for (let x = 0; x < W; x++) {
                const h = Math.round(((x - cx) / cx) ** 2 * 34);
                s.r(x, y0, 1, h + 4, P0);
                s.r(x, y0 + h + 4, 1, 3, P3);
            }
            s.r(0, S, W, y0 + H - S, P2);
            s.r(0, S, W, 1, P3);
            for (let y = S + 1; y < y0 + H; y++) for (let x = 0; x < W; x++) if ((y - S) % 7 === 0 || (x + (((y - S) / 7) | 0) * 13) % 27 === 0) s.px(x, y, P0);
            // étagère de pots de moutarde (Dijon oblige)
            const ex = etroit ? 8 : Math.round(W * 0.57),
                ey = y0 + (etroit ? 74 : 92),
                n = etroit ? 4 : 5;
            s.r(ex, ey, n * 13 + 5, 3, B1);
            s.r(ex, ey, n * 13 + 5, 1, B2);
            for (let k = 0; k < n; k++) {
                const X = ex + 4 + k * 13;
                s.r(X, ey - 10, 9, 10, k % 2 ? O : L2);
                s.r(X + 1, ey - 12, 7, 2, k % 2 ? BR : OF);
                s.r(X + 1, ey - 7, 7, 4, k % 2 ? L2 : O);
                s.r(X + 3, ey - 6, 3, 1, BR);
            }
            // tonneau
            const t = etroit ? null : { x: Math.round(W * 0.57), y: S };
            if (t) {
                for (let j = 0; j < 40; j++) {
                    const w = 17 + Math.round(4 * Math.sin((j / 39) * Math.PI));
                    s.r(t.x + 20 - w, t.y - 40 + j, w * 2, 1, j % 13 < 2 ? OF : B1);
                    for (let i = -w; i < w; i += 7) if (j % 13 >= 2) s.px(t.x + 20 + i, t.y - 40 + j, B3);
                }
                s.r(t.x + 4, t.y - 40, 32, 1, B2);
            }
            this.bougies = etroit
                ? [
                      { x: 20, y: S - 14 },
                      { x: W - 34, y: y0 + 60 },
                  ]
                : [
                      { x: t.x + 20, y: t.y - 52 },
                      { x: Math.round(W * 0.08), y: S - 18 },
                  ];
            for (const b of this.bougies) {
                s.r(b.x - 2, b.y + 4, 5, etroit && b.y < S - 20 ? 6 : 8, L2);
                s.r(b.x - 4, b.y + (etroit && b.y < S - 20 ? 10 : 12), 9, 2, OF);
            }
            if (!etroit) s.r(this.bougies[1].x - 8, S - 4, 17, 4, B1);
            // départ du tube : la machine à lettres
            const m = (this.boite = { x: W - (etroit ? 32 : 52), y: S - 46 }),
                w = etroit ? 32 : 48;
            s.r(m.x, m.y, w, 46, OF);
            s.r(m.x + 1, m.y + 1, w - 3, 44, O);
            s.r(m.x + 1, m.y + 1, w - 3, 1, OC);
            s.r(m.x + w - 4, m.y + 2, 2, 43, OB);
            s.r(m.x + 5, m.y + 8, w - 14, 4, N);
            s.r(m.x + 5, m.y + 7, w - 14, 1, OC);
            s.r(m.x + 8, m.y + 20, 13, 9, L2);
            for (let k = 0; k < 6; k++) {
                s.px(m.x + 8 + k, m.y + 20 + k, V2);
                s.px(m.x + 20 - k, m.y + 20 + k, V2);
            }
            s.r(m.x + 6, m.y + 36, w - 16, 5, OF);
            // la dalle cède : racines et pierre vers le sanctuaire
            const y = y0 + H;
            s.r(0, y, W, this.F, P0);
            for (let x = 0; x < W; x++) {
                s.r(x, y, 1, 3 + ((x * 7) % 5), P2);
                s.r(x, y + this.F - 2 - ((x * 5) % 4), 1, 6, P0);
            }
        },
        temple(s) {
            const { W, H, etroit } = this,
                y0 = this.Y(4),
                S = (this.solTemple = y0 + H - (etroit ? (H < 250 ? 44 : 74) : Math.max(34, Math.ceil(132 / this.ech)))),
                cx = W >> 1;
            for (let y = y0; y < y0 + H; y++)
                for (let x = 0; x < W; x++) {
                    const j = ((y - y0) / 15) | 0,
                        a = (x + (j % 2) * 17) % 34,
                        b = (y - y0) % 15;
                    s.px(x, y, a === 0 || b === 0 ? N : b === 1 ? P1 : P0);
                }
            // nef : trois arches octogonales en profondeur
            const R = Math.round(Math.min(W * 0.46, H * 0.46)),
                cy = y0 + Math.round(H * 0.5);
            for (let y = y0; y < S; y++)
                for (let x = 0; x < W; x++) {
                    const d = Math.abs(x - cx),
                        o = y < cy ? octo(x - cx, y - cy) : d;
                    if (o < R - 34) s.px(x, y, M);
                    else if (o < R - 30) s.px(x, y, P2);
                    else if (o < R - 20) s.px(x, y, P0);
                    else if (o < R - 15) s.px(x, y, P2);
                    else if (o < R - 4) s.px(x, y, P1);
                    else if (o < R) s.px(x, y, P3);
                }
            // vitrail : l'octogone ouvert du logo
            const vr = (this.rayonVitrail = etroit ? 13 : 20),
                vy = (this.vitrail = y0 + Math.round(H * (etroit ? 0.13 : 0.19)));
            for (let y = -vr - 2; y <= vr + 2; y++)
                for (let x = -vr - 2; x <= vr + 2; x++) {
                    const o = octo(x, y);
                    if (o <= vr + 2) s.px(cx + x, vy + y, o > vr ? P3 : this.enOr(x, y) ? OC : C('#34609A'));
                }
            // colonnes
            for (const d of etroit ? [] : [-1, 1]) {
                const X = cx + d * (R + 24);
                s.r(X - 9, y0, 18, S - y0, P2);
                s.r(X - 9, y0, 2, S - y0, P3);
                s.r(X + 5, y0, 4, S - y0, P1);
                s.r(X - 1, y0, 1, S - y0, P1);
                s.r(X - 13, S - 8, 26, 8, P3);
                s.r(X - 13, S - 1, 26, 1, P1);
                s.r(X - 13, y0 + 20, 26, 7, P3);
            }
            // sol et marches
            s.r(0, S, W, H, P1);
            for (let y = S; y < y0 + H; y++)
                for (let x = 0; x < W; x++) {
                    const j = ((y - S) / 8) | 0,
                        k = (x - cx) * (1 - j * 0.07);
                    if ((y - S) % 8 === 0 || Math.abs((((k + j * 11) % 30) + 30) % 30) < 1) s.px(x, y, P0);
                    else if ((y - S) % 8 === 1) s.px(x, y, P2);
                }
            for (let j = 0; j < 3; j++) {
                const w = 50 - j * 7;
                s.r(cx - w, S + 2 - j * 3 + 3, w * 2, 3, P2);
                s.r(cx - w, S + 2 - j * 3 + 3, w * 2, 1, P3);
            }
            // racines et mousse
            let g = 11;
            const al = () => (g = (g * 16807) % 2147483647) / 2147483647;
            for (let k = 0; k < (etroit ? 7 : 16); k++) {
                let x = al() * W,
                    n = 12 + al() * 44;
                for (let j = 0; j < n; j++) {
                    x += Math.sin(j / 5 + k) * 0.5;
                    s.px(x, y0 - 6 + j, j % 6 < 2 ? VE2 : VE);
                    if (j % 7 === 3) {
                        s.px(x + 1, y0 - 6 + j, VE3);
                        s.px(x - 1, y0 - 5 + j, VE2);
                    }
                }
            }
            for (let x = 0; x < W; x++) {
                const h = Math.max(0, Math.round(Math.sin(x / 9) * 1.5 + Math.sin(x / 23) * 2 + (Math.abs(x - cx) / W) * 5 - 1));
                s.r(x, S - h, 1, h, x % 5 ? VE : VE2);
                if (x % 11 === 0 && h) s.px(x, S - h - 1, VE3);
            }
        },
        tube(s) {
            const x = (this.tubeX = this.W - (this.etroit ? 9 : 12)),
                y1 = this.boite.y;
            this.tubeHaut = this.toit(x) - 12;
            for (let y = this.tubeHaut; y < y1; y++) {
                const j = (y - this.tubeHaut) % 40;
                for (let i = 0; i < 9; i++) {
                    if (j < 4) s.px(x + i, y, i < 2 ? OC : i > 6 ? OF : O);
                    else if (i === 0 || i === 8) s.px(x + i, y, V2);
                    else s.px(x + i, y, i === 2 ? L : mele(s.lis(x + i, y) || N, CY, 0.22));
                }
            }
            s.r(x - 2, this.tubeHaut - 3, 13, 4, O);
            s.r(x - 2, this.tubeHaut - 3, 13, 1, OC);
        },
        facade() {
            const { W, H } = this,
                b = this.Y(1) + H,
                f = (this.devant = new Tampon(W, b)),
                cl = mele(CR, N, 0.58),
                cs = mele(CR, N, 0.66),
                bo = mele(BR, N, 0.45),
                bc = mele(B2, N, 0.5);
            const o = (this.oeilDeBoeuf = { x: this.pic.x, y: this.pic.y + (this.etroit ? 44 : 52), r: this.etroit ? 11 : 15 });
            for (let x = 0; x < W; x++)
                for (let y = this.toit(x) + 11; y < b; y++) {
                    const a = x - this.pic.x,
                        j = y - this.pic.y,
                        p = ((a % 40) + 40) % 40,
                        q = ((j % 46) + 46) % 46;
                    let c = seuil(x, y) < 0.12 ? cs : cl;
                    if (y - this.toit(x) < 17) c = cs;
                    if (p < 4 || q < 4) c = p === 0 || q === 0 ? bc : bo;
                    else {
                        const d = (Math.floor(a / 40) + Math.floor(j / 46)) & 1 ? p : 43 - p;
                        if (Math.abs(d - q * 0.87 - 2) < 2) c = bo;
                    }
                    f.px(x, y, c);
                }
            for (let y = -o.r - 3; y <= o.r + 3; y++)
                for (let x = -o.r - 3; x <= o.r + 3; x++) {
                    const k = octo(x, y);
                    if (k <= o.r + 3) f.px(o.x + x, o.y + y, k > o.r ? bc : Math.abs(x) < 1 || Math.abs(y) < 1 ? bo : k > o.r - 4 ? O : OC);
                }
            for (let y = -46; y <= 46; y++)
                for (let x = -46; x <= 46; x++) {
                    const k = octo(x, y);
                    if (k > o.r + 3 && k < 46) {
                        const c = f.lis(o.x + x, o.y + y);
                        if (c && (1 - k / 46) * 1.1 > seuil(x + 64, y + 64)) f.px(o.x + x, o.y + y, mele(c, O, 0.4));
                    }
                }
            // distance de chaque pixel à l'œil-de-bœuf : la façade s'ouvre en suivant cette valeur
            this.ecart = new Float32Array(W * b);
            for (let y = 0; y < b; y++) for (let x = 0; x < W; x++) this.ecart[y * W + x] = octo(x - o.x, y - o.y) + (seuil(x, y) - 0.5) * 22;
            // cheminée
            const cx = (this.cheminee = { x: Math.round(this.pic.x - W * (this.etroit ? 0.26 : 0.17)) });
            cx.y = this.toit(cx.x) - 16;
            const s = this.net;
            s.r(cx.x, cx.y, 14, this.toit(cx.x) - cx.y + 6, C('#7A4338'));
            for (let y = cx.y; y < this.toit(cx.x) + 5; y += 4) {
                s.r(cx.x, y, 14, 1, C('#5A2E2C'));
                s.r(cx.x + ((y / 4) % 2 ? 4 : 9), y, 1, 4, C('#5A2E2C'));
            }
            s.r(cx.x - 2, cx.y - 3, 18, 4, C('#9C5A48'));
            this.nichoir = { x: this.pic.x - 5, y: this.pic.y - 15 };
        },
        placerObjets(liste) {
            if (liste) this.liste = liste;
            if (!this.liste) return;
            const L_ = this.liste.map(k => OBJETS[k] || OBJETS.livre),
                { W, etroit } = this;
            // l'établi : si les objets n'y tiennent pas, il défile sous le doigt ou la molette
            const a = etroit ? 0 : Math.round(W * 0.49) + 4,
                l = W - (etroit ? 10 : 14) - a,
                tot = L_.reduce((s, o) => s + o.w, 0),
                g = Math.max(etroit ? 14 : 10, (l - tot) / (L_.length + 1));
            this.banc = { a, l, total: Math.max(l, Math.round(tot + g * (L_.length + 1))) };
            this.glisse = Math.min(this.glisse, this.banc.total - l);
            let x = a + g;
            this.objets = [];
            L_.forEach(o => {
                this.objets.push({ o, x: Math.round(x), y: this.etabli, saut: 0 });
                x += o.w + g;
            });
        },
        // les pixels d'or du hublot : l'horloge du voyage part d'eux et revient exactement sur eux
        enOr(x, y) {
            const v = this.rayonVitrail,
                o = octo(x, y);
            return o <= v && o > v - 5 && !(x > 0 && y > -v * 0.55 && y < -1) && !(x < 0 && y > 1 && y < v * 0.55);
        },
        angleAiguille() {
            return Math.PI / 4 + this.aiguille;
        },
        anneau() {
            const v = this.rayonVitrail,
                A = [];
            for (let y = -v; y <= v; y++) for (let x = -v; x <= v; x++) if (this.enOr(x, y)) A.push({ x, y });
            return A;
        },
        // ---------- vagues ----------
        onde(cx, cy, force = 1, lum = 0) {
            this.ondeMonde(cx / this.ech, cy / this.ech + this.cam, force, lum);
        },
        // rayon : taille qu'a déjà la vague au départ
        ondeMonde(x, y, a, lum = 0, rayon = 0) {
            if (this.calme) return;
            this.vagues.push({ x, y, t: this.t - rayon / CELERITE, a, lum });
            if (this.vagues.length > 9) this.vagues.shift();
        },
        champ(x, y) {
            let dx = 0,
                dy = 0,
                f = 0;
            for (const o of this.vagues) {
                const g = this.t - o.t,
                    ex = x - o.x,
                    ey = y - o.y,
                    d = Math.sqrt(ex * ex + ey * ey) || 1,
                    e = d - g * CELERITE;
                if (e > 26 || e < -44) continue;
                const v = (Math.exp((-e * e) / 120) + 0.3 * Math.exp(-((e + 24) ** 2) / 90)) * Math.exp(-g * 1.3) * o.a * Math.min(1, g * 8);
                f += v;
                dx += (ex / d) * v;
                dy += (ey / d) * v;
            }
            return [dx * 1.4, dy * 1.4, f];
        },
        // ---------- une image ----------
        rendu(t, camVoulue) {
            const dt = Math.min(0.05, t - (this.t || t));
            this.t = t;
            const { W, H, sc } = this,
                HH = H + 1;
            const avant = this.cam;
            this.cam += (camVoulue - this.cam) * (this.calme ? 1 : 1 - Math.exp(-dt * 9));
            if (Math.abs(camVoulue - this.cam) < 0.02) this.cam = camVoulue;
            this.vit = this.cam - avant;
            const cy = Math.floor(this.cam),
                frac = this.cam - cy;
            this.vagues = this.vagues.filter(o => t - o.t < 2.8);
            // les pièces s'allument quand on y entre
            for (let k = 1; k < 5; k++) {
                const la = Math.abs(this.cam - this.Y(k)) < H * 0.52;
                if (la && !this.allume[k]) {
                    this.allume[k] = 0.001;
                    const l = this.lumieres.find(q => q.k === k);
                    this.ondeMonde(l.x, l.y, 2.4, 1);
                }
                if (this.allume[k]) this.allume[k] = this.calme ? 1 : Math.min(1, this.allume[k] + dt / 1.1);
            }
            const vise = this.souris ? 1 : 0;
            this.halo += (vise - this.halo) * Math.min(1, dt * 7);
            if (Math.abs(vise - this.halo) < 0.005) this.halo = vise;
            const LU = [];
            const bal = this.calme ? 0 : Math.sin(t * 1.3) * 3 + this.champ(this.suspension.x, this.suspension.y + 26)[0] * 3;
            for (const l of this.lumieres) {
                const a = this.allume[l.k] || 0;
                if (!a) continue;
                const e = 1 - (1 - a) ** 3;
                let R = l.R * e * (l.temple ? 1 - this.tension * 0.35 : 1);
                if (l.tremble) R *= 0.94 + 0.06 * Math.sin(t * 7 + l.x) * Math.sin(t * 3.1);
                LU.push({ x: l.x + (l.k === 2 ? bal * 2 : 0), y: l.y, R });
            }
            if (this.halo > 0.02 && this.souris) this.sourisL = { x: this.souris.x / this.ech, y: this.souris.y / this.ech + this.cam };
            if (this.halo > 0.02 && this.sourisL) LU.push({ ...this.sourisL, R: 34 * this.halo });
            const ouv = (this.ouverture = this.calme ? (this.cam > H * 0.4 ? 9e3 : 0) : doux((this.cam - H * 0.06) / (H * 0.62)) * (Math.max(W, H * 1.3) * 1.25 + 60)),
                defil = this.calme ? 0 : t * 2.2;
            // le décor ne change que si la caméra, les nuages ou une lumière ont bougé : sinon on reprend le précédent
            const cle = [cy, ouv, Math.floor(defil), ...LU.flatMap(l => [l.x, l.y, l.R])].join();
            if (cle === this.cle) sc.d.set(this.base);
            else {
                this.eclairer(cy, ouv, defil, LU);
                this.base.set(sc.d);
                this.cle = cle;
            }
            this.signes = [];
            this.vivants(t, dt, cy, bal);
            // déplacement des pixels par les vagues, comme à la surface de l'eau
            const S = this.sortie,
                V_ = this.vagues;
            const force = this.tension,
                tr = force > 0.05 && !this.calme ? Math.round(Math.sin(t * 60) * force * 1.4) : 0;
            if (!V_.length && !tr) S.set(sc.d);
            else {
                this.dx.fill(0);
                this.dy.fill(0);
                this.fo.fill(0);
                for (const o of V_) {
                    const g = t - o.t,
                        r = g * CELERITE,
                        am = Math.exp(-g * 1.3) * o.a * Math.min(1, g * 8),
                        oy = o.y - cy,
                        r0 = Math.max(0, r - 32),
                        r1 = r + 20,
                        a0 = r0 * r0,
                        a1 = r1 * r1;
                    for (let y = Math.max(0, (oy - r1) | 0); y < Math.min(HH, oy + r1); y++) {
                        const ey = y - oy;
                        for (let x = Math.max(0, (o.x - r1) | 0); x < Math.min(W, o.x + r1); x++) {
                            const ex = x - o.x,
                                d2 = ex * ex + ey * ey;
                            if (d2 < a0 || d2 > a1) continue;
                            const d = Math.sqrt(d2) || 1,
                                e = d - r,
                                v = (Math.exp((-e * e) / 80) - 0.4 * Math.exp(-((e + 15) ** 2) / 90)) * am,
                                i = y * W + x;
                            this.dx[i] += (ex / d) * v;
                            this.dy[i] += (ey / d) * v;
                            if (v > 0) this.fo[i] += o.lum ? v * 1.4 : v * 0.55;
                        }
                    }
                }
                for (let y = 0, i = 0; y < HH; y++)
                    for (let x = 0; x < W; x++, i++) {
                        const X = borne(x - Math.round(this.dx[i] * 1.5) + tr, 0, W - 1),
                            Y = borne(y - Math.round(this.dy[i] * 1.5), 0, HH - 1),
                            c = sc.d[Y * W + X],
                            f = this.fo[i];
                        S[i] =
                            f > 0.3 && f * 0.8 > seuil(x, y + cy) && (cy > this.devant.h || y + cy > this.toit(x))
                                ? mele(c, force > 0.05 ? CY : OC, Math.min(0.62, f * 0.4))
                                : c;
                    }
            }
            // les symboles passent après la réfraction : la vague les porte sans les casser
            for (const [X, Y, n, c, g] of this.signes) {
                const G = n < 2 ? null : n < 3 ? [2, 7, 2] : g,
                    h = G ? G.length : 2,
                    w = G ? 3 : 2;
                for (let j = 0; j < h; j++)
                    for (let i = 0; i < w; i++) {
                        if (G && !((G[j] >> (2 - i)) & 1)) continue;
                        const x = X + i - 1,
                            y = Y + j - (h >> 1);
                        if (x >= 0 && x < W && y >= 0 && y < HH) S[y * W + x] = c;
                    }
            }
            this.x.putImageData(this.im, 0, 0);
            this.toile.style.transform = `translate3d(0,${-frac * this.ech}px,0)`;
        },
        // le décor, pixel par pixel : ciel, façade qui s'ouvre, pièces éclairées ou éteintes
        eclairer(cy, ouv, defil, LU) {
            const { W, H, sc, net, nuit, fond, nuages, devant } = this,
                HH = H + 1;
            for (let y = 0; y < HH; y++) {
                const wy = y + cy,
                    b = wy * W,
                    L2_ = LU.filter(l => Math.abs(l.y - wy) < l.R),
                    dv = wy < devant.h;
                for (let x = 0; x < W; x++) {
                    const i = b + x;
                    let c = net.d[i];
                    const o = y * W + x;
                    if (dv && devant.d[i]) {
                        const d = this.ecart[i];
                        if (d > ouv) {
                            sc.d[o] = devant.d[i];
                            continue;
                        }
                        if (d > ouv - 5 && ouv > 6) {
                            sc.d[o] = O;
                            continue;
                        }
                    }
                    if (!c) {
                        let sy = wy - Math.floor(cy * 0.3),
                            sx = x;
                        if (wy > H) {
                            sy = borne(wy - this.lucarne.y + this.lunePos.y + 4, 0, H - 1) | 0;
                            sx = borne(x - this.lucarne.x + this.lunePos.x + 6, 0, W - 1) | 0;
                        }
                        const n = nuages.d[(sy % nuages.h) * 512 + (((x + defil) | 0) & 511)];
                        c = fond.d[Math.min(sy, fond.h - 1) * W + sx];
                        sc.d[o] = n && c !== OC && c !== O && seuil(x, sy) < 0.5 ? n : c;
                        continue;
                    }
                    if (wy < this.toit(x) + 11 && wy < devant.h) {
                        const m = octo(x - this.lunePos.x, wy - 30) / W;
                        sc.d[o] = 1 - m * 1.1 > seuil(x, wy) ? mele(c, N, 0.12) : mele(c, N, 0.42);
                        continue;
                    }
                    let lu = 0;
                    for (const l of L2_) {
                        const ex = x - l.x,
                            ey = wy - l.y,
                            d2 = ex * ex + ey * ey;
                        if (d2 < l.R * l.R) {
                            const v = (1 - Math.sqrt(d2) / l.R) * 1.9;
                            if (v > lu) lu = v;
                        }
                    }
                    sc.d[o] = lu > seuil(x, wy) ? c : nuit[i];
                }
            }
        },
        // ---------- tout ce qui bouge ----------
        vivants(t, dt, cy, bal) {
            const { W, H, sc, etroit } = this,
                vu = k => Math.abs(this.cam - this.Y(k)) < H + 10,
                T = this.calme ? 0 : t;
            if (this.cam < H * 1.1) {
                // toit, ciel de points, chouette, fumée
                for (let gy = 3; gy < H + cy; gy += 6) {
                    const y = gy - Math.floor(cy * 0.7);
                    if (y > H || y < 0) continue;
                    for (let gx = 3; gx < W; gx += 6) {
                        const wy = y + cy;
                        if (wy > this.toit(gx) - 6 || (Math.abs(gx - this.cheminee.x - 7) < 12 && wy > this.cheminee.y - 8)) continue;
                        const [dx, dy, f] = this.champ(gx, wy),
                            s = this.calme ? 0 : Math.sin(gx * 0.045 + T * 0.9 + Math.sin(gy * 0.06 + T * 0.45) * 1.6),
                            X = gx + Math.round(dx),
                            Y = y + Math.round(dy + s * 1.3);
                        // un point sur deux devient un symbole : il gonfle, s'écrit, puis redevient un point ; ses voisins restent des points et lui laissent la place
                        if (f > 0.1 && !(Math.abs(X - this.nichoir.x - 5) < 9 && Math.abs(wy - this.nichoir.y - 6) < 11)) {
                            const rang = ((gx - 3) / 6 + (gy - 3) / 6) & 1;
                            this.signes.push([
                                X,
                                Y,
                                rang ? 1 : f > 0.34 ? 3 : f > 0.2 ? 2 : 1,
                                rang ? mele(C('#2B1D40'), O, 0.75) : f > 0.85 ? L2 : O,
                                GLYPHES[(gx * 7 + gy * 13) % GLYPHES.length],
                            ]);
                        } else {
                            const c = sc.lis(X, Y);
                            if (c) sc.px(X, Y, mele(c, O, 0.24 + Math.max(0, s) * 0.46));
                        }
                    }
                }
                if (!this.calme && Math.random() < dt * 5) this.fumees.push({ x: this.cheminee.x + 6 + Math.random() * 3, y: this.cheminee.y - 4, a: 0 });
                this.fumees = this.fumees.filter(f => (f.a += dt) < 5);
                for (const f of this.fumees) {
                    const [ex] = this.champ(f.x, f.y);
                    f.y -= dt * 7;
                    f.x += Math.sin(f.a * 1.7 + f.y * 0.1) * dt * 5 + dt * 3 + ex * 0.2;
                    const r = 1 + f.a * 0.9;
                    for (let j = -r; j <= r; j++)
                        for (let i = -r; i <= r; i++)
                            if (i * i + j * j < r * r && seuil((f.x + i) | 0, (f.y + j) | 0) > f.a / 5) sc.px(f.x + i, f.y + j - cy, f.a < 1.4 ? L : V2);
                }
                if (!this.lettre || this.lettre.phase < 2) this.hibou(t, this.nichoir.x, this.nichoir.y - cy);
            }
            if (vu(1)) {
                // la chambre
                const e = this.ecran,
                    ex = e.x,
                    ey = e.y - cy,
                    on = this.allume[1];
                sc.r(ex, ey, e.w, e.h, on ? C('#13261D') : N);
                if (on) {
                    const n = this.calme ? 60 : ((T * 16) | 0) % 118,
                        lg = [
                            [0, 12, 1],
                            [4, 20, 0],
                            [4, 14, 0],
                            [8, 18, 2],
                            [0, 9, 1],
                            [4, 23, 0],
                            [0, 6, 1],
                        ];
                    let r = n;
                    lg.forEach(([a, k, c], j) => {
                        const q = borne(r, 0, k);
                        for (let i = 0; i < q; i++) if ((i * 7 + j * 3) % 5) sc.px(ex + 3 + a + i, ey + 3 + j * 3, [C('#7FE0A8'), O, L2][c]);
                        r -= k;
                    });
                    if ((T * 2) % 1 < 0.5) sc.r(ex + 3, ey + 21, 3, 1, C('#7FE0A8'));
                    {
                        const s = ((T * 9) | 0) % e.h;
                        for (let i = 0; i < e.w; i++) {
                            const c = sc.lis(ex + i, ey + s);
                            if (c) sc.px(ex + i, ey + s, mele(c, C('#7FE0A8'), 0.22));
                        }
                    }
                }
                const c = this.cadre;
                this.photo += borne(this.photoVise - this.photo, -dt * 1.4, dt * 1.4);
                const A = PORTRAITS.moi,
                    B = PORTRAITS.enfant;
                for (let y = 0; y < 50; y++)
                    for (let x = 0; x < 44; x++) {
                        const m = this.photo * 1.5 - octo(x - 22, y - 25) / 64 > seuil(x, y) * 0.5 && this.photo > 0;
                        const k = TONS[+(m ? B : A)[y * 44 + x]];
                        if (this.allume[1]) sc.px(c.x + 4 + x, c.y + 4 + y - cy, k);
                    }
                for (let k = 0; k < 3; k++) {
                    const a = (T * 0.5 + k / 3) % 1;
                    if (on && !this.calme) sc.px(this.tasse.x + 2 + Math.sin(a * 6 + k) * 2, this.tasse.y - 8 - a * 12 - cy, a < 0.6 ? L : V2);
                }
                // guirlande le long du toit
                for (let x = etroit ? 4 : 12; x < W - 4; x += 9) {
                    const y = this.toit(x) + 20 + Math.round(Math.sin((x / 9) * 1.6) * 2) - cy;
                    sc.r(x, y - 2, 1, 2, BR2);
                    const k = Math.sin(T * 2.2 + x * 0.9) > -0.2;
                    sc.r(x - 1, y, 2, 3, on && k ? [OC, C('#9FF3FF'), C('#F0A0B8')][((x / 9) % 3) | 0] : V);
                }
            }
            if (vu(2)) {
                // l'atelier
                const q = this.suspension,
                    y = q.y - cy,
                    bx = q.x + bal;
                for (let j = 0; j < 22; j++) sc.px(q.x + (bal * j) / 22, y + j, N);
                for (let j = 0; j < 8; j++) sc.r(bx - 4 - j, y + 22 + j, 9 + j * 2, 1, j ? OB : O);
                sc.r(bx - 5, y + 30, 11, 2, this.allume[2] ? OC : V);
                const h = this.horloge;
                if (h) {
                    const d = new Date(),
                        a = (d.getMinutes() / 30) * Math.PI,
                        b = (((d.getHours() % 12) + d.getMinutes() / 60) / 6) * Math.PI;
                    for (let k = 0; k < 7; k++) sc.px(h.x + Math.sin(a) * k + 0.5, h.y - Math.cos(a) * k - cy + 0.5, N);
                    for (let k = 0; k < 5; k++) sc.px(h.x + Math.sin(b) * k + 0.5, h.y - Math.cos(b) * k - cy + 0.5, RG);
                    const p = Math.sin(T * 3) * 4;
                    for (let k = 0; k < 12; k++) sc.px(h.x + (p * k) / 12, h.y + 10 + k - cy, OF);
                    sc.r(h.x + p - 1, h.y + 22 - cy, 4, 4, O);
                }
                const B = this.banc,
                    K = {
                        r: (x, y, w, h, c) => {
                            x |= 0;
                            const x0 = Math.max(x, B.a),
                                x1 = Math.min(x + (w | 0), B.a + B.l);
                            if (x1 > x0) sc.r(x0, y, x1 - x0, h, c);
                        },
                        px: (x, y, c) => {
                            if (x >= B.a && x < B.a + B.l) sc.px(x, y, c);
                        },
                        lis: (x, y) => sc.lis(x, y),
                    };
                this.objets.forEach((q, i) => {
                    const X = q.x - Math.round(this.glisse);
                    if (X > B.a + B.l || X + q.o.w < B.a) return;
                    const la = this.vise === i;
                    q.saut += ((la ? 1 : 0) - q.saut) * Math.min(1, dt * 10);
                    const y = q.y - cy - Math.round(q.saut * 4 + (la ? Math.sin(T * 5) : 0));
                    for (let k = 2; k < q.o.w - 2; k++) K.px(X + k, q.y - cy, B3);
                    q.o.f(K, X, y, la || this.allume[2] >= 1 ? T : 0);
                    if (!this.allume[2])
                        for (let j = 0; j < q.o.h; j++)
                            for (let k = 0; k < q.o.w; k++) {
                                const c = sc.lis(X + k, y - 1 - j);
                                if (c) K.px(X + k, y - 1 - j, mele(c, N, 0.65));
                            }
                });
            }
            if (vu(3))
                for (const b of this.bougies) {
                    const on = this.allume[3],
                        f = Math.round(Math.sin(T * 9 + b.x) * 1 + this.champ(b.x, b.y)[0] * 3),
                        y = b.y - cy;
                    if (on) {
                        sc.r(b.x - 1, y - 1, 3, 5, O);
                        sc.r(b.x, y - 4, 1, 3, OC);
                        sc.px(b.x + borne(f, -2, 2), y - 5, OC);
                        sc.r(b.x, y, 1, 3, L2);
                    }
                }
            if (vu(3)) {
                // gouttes qui tombent de la voûte
                const g = (T * 0.55) % 1,
                    gx = Math.round(W * 0.5),
                    y0 = this.Y(3) + 6,
                    S = this.sol(3) + 9,
                    y = y0 + (S - y0) * Math.min(1, g * 1.8) ** 2;
                if (g * 1.8 < 1) sc.r(gx, y - cy, 1, 3, CY);
                else {
                    const r = (g - 0.555) * 26;
                    for (let a = 0; a < 40; a++) {
                        const q = (a / 40) * 6.283;
                        if (seuil(a, 1) > g - 0.3) sc.px(gx + Math.cos(q) * r, S - cy + Math.sin(q) * r * 0.28, CY);
                    }
                }
                for (let i = -9; i < 9; i++) sc.px(gx + i, S - cy + (i & 1), P3);
            }
            if (vu(4)) {
                // le sanctuaire
                const cx = W >> 1,
                    vy = this.vitrail - cy,
                    S = this.solTemple - cy,
                    hb = this.hublot,
                    on = (this.allume[4] || 0) * hb,
                    f = this.tension,
                    vr = this.rayonVitrail;
                // le hublot est une horloge arrêtée : l'aiguille tressaute chaque seconde, tourne quand on tire l'épée, et tout son or part dans le voyage
                const verre = mele(C('#34609A'), N, 0.78 * (1 - hb));
                if (hb < 1 || this.orParti)
                    for (let y = -vr; y <= vr; y++)
                        for (let x = -vr; x <= vr; x++)
                            if (octo(x, y) <= vr) {
                                const c = sc.lis(cx + x, vy + y);
                                if (c) sc.px(cx + x, vy + y, this.orParti && this.enOr(x, y) ? verre : mele(c, N, 0.78 * (1 - hb)));
                            }
                if (!this.calme) {
                    if (f > 0.01) this.aiguille += dt * (1 + f * 15);
                    else this.aiguille += (Math.round(this.aiguille / Math.PI) * Math.PI - this.aiguille) * Math.min(1, dt * 7);
                }
                if (hb > 0.02 && !this.orParti) {
                    const an = this.angleAiguille() + (f < 0.01 && !this.calme && T % 1 < 0.1 ? 0.13 : 0),
                        ca = Math.cos(an),
                        sa = Math.sin(an),
                        L = vr * 0.52,
                        h = mele(N, OC, hb * (0.3 + 0.7 * on));
                    for (let k = -L; k <= L; k += 0.5) for (const e of [-0.5, 0.5]) sc.px(Math.round(cx + ca * k - sa * e), Math.round(vy + sa * k + ca * e), h);
                }
                if (on)
                    for (let y = Math.max(0, vy); y < Math.min(H + 1, S); y++) {
                        const w = 10 + (y - vy) * 0.2 + f * 14;
                        for (let x = (cx - w) | 0; x <= cx + w; x++) {
                            const a = (1 - Math.abs(x - cx) / w) * 0.55 * on * (0.8 + 0.2 * Math.sin(T * 1.1 + x * 0.2)) + f * 0.4 * hb;
                            if (a > seuil(x, y + cy)) {
                                const c = sc.lis(x, y);
                                if (c) sc.px(x, y, mele(c, f > 0.1 ? CY : OC, 0.22 + f * 0.25));
                            }
                        }
                    }
            }
            // poussières dans la lumière : dérivent au repos, soufflées par les vagues
            if (!this.calme)
                for (const p of this.poussieres) {
                    const cyan = this.cam > this.Y(3) + H * 0.5,
                        wx = p.x * W,
                        sy = p.y * H,
                        [ex, ey, f] = this.champ(wx, sy + cy);
                    p.x += ((Math.sin(T * 0.4 * p.v + p.p) * 1.6 + ex * 26) * dt) / W;
                    p.y += (((cyan ? -5 - this.tension * 60 : 2.2) * p.v + ey * 26) * dt) / H - (this.vit * 0.5) / H;
                    if (p.y > 1.02) p.y -= 1.04;
                    if (p.y < -0.02) p.y += 1.04;
                    p.x = (p.x + 1) % 1;
                    if (sy + cy < this.toit(wx | 0) + 14 || (sy + cy < this.devant.h && octo(wx - this.oeilDeBoeuf.x, sy + cy - this.oeilDeBoeuf.y) > this.ouverture))
                        continue;
                    const a = Math.sin(T * p.v + p.p);
                    if (a > -0.3 || f > 0.1) sc.px(wx, sy, cyan ? CY : f > 0.2 ? OC : O);
                    if (cyan && a > 0.7) sc.px(wx, sy + 1, CY);
                }
            this.poste(t, cy);
        },
        hibou(t, x, y) {
            const T = this.calme ? 1 : t,
                cligne = T % 4.3 < 0.16 || T % 7 < 0.1,
                m = this.sourisL && this.souris ? this.sourisL : null,
                d = m ? Math.sign(Math.round((m.x - x - 5) / 14)) : (((T * 0.3) | 0) % 3) - 1;
            HIBOU.forEach((l, j) => {
                for (let i = 0; i < l.length; i++) {
                    const k = l[i];
                    if (k === '.') continue;
                    let c = { 1: L, 2: O, 3: V2, f: L2, p: L2 }[k];
                    if (cligne && (k === 'f' || k === 'p')) c = V2;
                    this.sc.px(x + i, y + j, c);
                }
            });
            if (!cligne)
                for (const e of [2, 7]) {
                    this.sc.r(x + e, y + 3, 2, 2, OC);
                    this.sc.r(x + e + (d > 0 ? 1 : 0), y + 3 + (m && m.y > this.nichoir.y + 8 ? 1 : 0), 1, 1, N);
                }
        },
        // ---------- la lettre remonte toute la maison par le tube, la chouette l'emporte ----------
        // tenue quand la chouette s'éloigne avec la lettre
        envoyer() {
            return new Promise(partie => (this.lettre = { phase: 0, t: this.t, partie }));
        },
        poste(t, cy) {
            const l = this.lettre;
            if (!l) return;
            const { sc } = this,
                g = t - l.t,
                X = this.tubeX;
            if (l.phase === 0) {
                l.y = this.boite.y - doux(g / 2.3) * (this.boite.y - this.tubeHaut + 4);
                sc.r(X + 1, l.y - cy, 7, 10, L2);
                sc.r(X + 1, l.y - cy, 7, 1, O);
                sc.r(X + 1, l.y + 9 - cy, 7, 1, O);
                sc.r(X + 3, l.y + 3 - cy, 3, 3, RG);
                for (let k = 1; k < 6; k++) sc.r(X + 2 + (k % 3) * 2, l.y + 10 + k * 5 - cy, 1, 3, CY);
                if (g > 2.3) {
                    l.phase = 1;
                    l.t = t;
                }
            } else {
                if (l.phase === 1 && g > 0.35) {
                    l.phase = 2;
                    l.t = t;
                    l.sx = this.nichoir.x;
                    l.sy = this.nichoir.y;
                }
                let x,
                    y,
                    u = l.phase === 2 ? g : 0;
                if (l.phase === 1) {
                    sc.r(X - 1, this.tubeHaut - 10 - Math.sin((g / 0.35) * 1.57) * 8 - cy, 9, 6, L2);
                    return;
                }
                if (u < 0.7) {
                    const k = doux(u / 0.7);
                    x = l.sx + (X - 8 - l.sx) * k;
                    y = l.sy + (this.tubeHaut - 26 - l.sy) * k - Math.sin(k * 3.14) * 14;
                } else {
                    const k = (u - 0.7) / 1.7;
                    x = X - 8 - k * k * (X + 40) * 0.75 - k * 20;
                    y = this.tubeHaut - 26 - k * (this.tubeHaut + 6) * 0.9;
                }
                const bat = Math.sin(t * 16) > 0;
                sc.art(
                    bat
                        ? ['11.......11', '1311...1131', '.133111331.', '..11f1f11..', '...11211...', '...11111...', '....111....']
                        : ['...11111...', '...1f1f1...', '.113121311.', '1331111 1331', '11..111..11', '....111....'],
                    x,
                    y - cy,
                    { 1: L, 2: O, 3: V2, f: OC },
                );
                if (u > 0.55) {
                    sc.r(x + 2, y + 7 - cy, 8, 5, L2);
                    sc.r(x + 5, y + 9 - cy, 2, 1, RG);
                }
                if (u > 1.9) l.partie();
                if (u > 2.6) l.phase = 3;
            }
        },
    });
}
