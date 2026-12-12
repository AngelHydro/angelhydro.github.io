// Effets « jeu rétro » : purement décoratifs.
// Coupés si le visiteur demande moins d'animations, et en mode administrateur
// (rien n'est ajouté dans les zones modifiables, pour ne pas finir dans la sauvegarde).
// Tout est dans un bloc pour ne pas entrer en conflit avec les noms de navigation.js.
{
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const admin = new URLSearchParams(location.search).has('admin');
const survol = matchMedia('(hover: hover)').matches;

// --- Accueil : trame qui ondule comme de l'eau au passage de la souris (ou du doigt) ---
// data-fond="points" : points dorés ; "caracteres" : caractères violets ;
// "mixte" : points dorés qui deviennent des caractères de code quand la vague passe.
const ciel = document.querySelector('.hero-fx');
if (ciel) {
    const ctx = ciel.getContext('2d');
    const enCaracteres = ciel.dataset.fond === 'caracteres';
    const mixte = ciel.dataset.fond === 'mixte'; // points au repos, caractères au passage de la vague
    const PAS = enCaracteres ? 22 : 24;            // écart entre deux cases de la trame
    const GLYPHES = '01{}<>/=+-*;:.#$';            // caractères de la trame, au hasard
    const DENSES = '.:+*#@';                        // du plus calme au plus agité
    const VITESSE = 420, LARGEUR = 46, DUREE = 2.2; // vague : px/s, épaisseur de l'anneau, secondes de vie
    const SUIVI = 70, ECART_ONDES = 34;            // halo : temps de rattrapage (ms) ; une onde tous les 34 px parcourus
    let w, h, dpr, cases = [], ondes = [], actif = false, enCours = false, dernier = null, avant = 0;
    // le halo glisse vers le pointeur (cible) au lieu de sauter, et s'allume / s'éteint en fondu (presence)
    let cible = null, souris = null, presence = 0;

    function dimensionner() {
        dpr = Math.min(devicePixelRatio || 1, 2);
        w = ciel.clientWidth; h = ciel.clientHeight;
        ciel.width = Math.round(w * dpr); ciel.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.font = '600 14px "Pixelify Sans", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        cases = [];
        for (let y = PAS / 2; y < h; y += PAS) for (let x = PAS / 2; x < w; x += PAS) {
            cases.push({ x, y, g: GLYPHES[Math.random() * GLYPHES.length | 0] });
        }
        dessiner(performance.now());
    }
    function dessiner(t) {
        ctx.clearRect(0, 0, w, h);
        ondes = ondes.filter(o => (t - o.t) / 1000 < DUREE);
        for (const c of cases) {
            let force = 0, dx = 0, dy = 0;
            for (const o of ondes) {
                const age = (t - o.t) / 1000;
                const ex = c.x - o.x, ey = c.y - o.y, d = Math.sqrt(ex * ex + ey * ey) || 1;
                const ecart = d - age * VITESSE;
                if (ecart > 3 * LARGEUR || ecart < -3 * LARGEUR) continue; // loin de l'anneau : effet < 0,02 %, invisible
                // anneau qui s'élargit, avec une petite crête secondaire, et qui s'éteint avec le temps
                const vague = Math.exp(-(ecart * ecart) / (LARGEUR * LARGEUR)) * Math.cos(ecart / 14) * Math.exp(-age * 1.6);
                force += Math.abs(vague);
                dx += ex / d * vague * 7; dy += ey / d * vague * 7;
            }
            if (presence > 0.01) { // halo léger sous le pointeur
                const sx = c.x - souris.x, sy = c.y - souris.y;
                force += Math.exp(-(sx * sx + sy * sy) / 9000) * 0.5 * presence;
            }
            force = Math.min(force, 1);
            const x = c.x + dx, y = c.y + dy;
            if (enCaracteres) {
                ctx.fillStyle = force > 0.55 ? '#EBC06A' : '#C0B2D8';
                ctx.globalAlpha = 0.16 + force * 0.84;
                ctx.fillText(force > 0.08 ? DENSES[Math.min(DENSES.length - 1, force * DENSES.length | 0)] : c.g, x, y);
            } else if (mixte && force > 0.12) {
                // la vague révèle le code caché sous les points
                ctx.fillStyle = force > 0.5 ? '#FFFFFF' : '#EBC06A';
                ctx.globalAlpha = 0.35 + force * 0.65;
                ctx.fillText(c.g, x, y);
            } else {
                const taille = 2 + Math.round(force * 4);
                ctx.fillStyle = '#EBC06A';
                ctx.globalAlpha = 0.22 + force * 0.78;
                ctx.fillRect(Math.round(x - taille / 2), Math.round(y - taille / 2), taille, taille);
            }
        }
        ctx.globalAlpha = 1;
    }
    // l'animation ne tourne que tant qu'une onde est en vie (sinon : image fixe, aucun calcul)
    function boucle(t) {
        // rattrapage exponentiel : même fluidité à 60 Hz qu'à 144 Hz
        const k = 1 - Math.exp(-Math.min(t - avant, 100) / SUIVI);
        avant = t;
        if (cible) { souris.x += (cible.x - souris.x) * k; souris.y += (cible.y - souris.y) * k; }
        presence += ((cible ? 1 : 0) - presence) * k;
        dessiner(t);
        const pose = !cible ? presence < 0.01 : Math.abs(cible.x - souris.x) + Math.abs(cible.y - souris.y) < 0.5 && presence > 0.99;
        enCours = actif && (ondes.length > 0 || !pose); // halo arrivé et plus d'onde : image fixe, aucun calcul
        if (enCours) requestAnimationFrame(boucle);
    }
    function relancer() { if (actif && !enCours) { enCours = true; avant = performance.now(); requestAnimationFrame(boucle); } }
    function onde(e, forcer) {
        const r = ciel.getBoundingClientRect();
        const p = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
        if (survol) { cible = p; if (!souris || presence < 0.05) souris = { x: p.x, y: p.y }; } // halo éteint : il renaît sous le pointeur
        // les ondes suivent la distance parcourue (sillage régulier), pas le temps
        if (forcer || !dernier || Math.hypot(p.x - dernier.x, p.y - dernier.y) > ECART_ONDES && p.t - dernier.t > 45) {
            ondes.push(p); dernier = p; if (ondes.length > 16) ondes.shift();
        }
        relancer();
    }
    dimensionner();
    new ResizeObserver(dimensionner).observe(ciel);
    document.fonts?.ready.then(dimensionner); // redessine une fois la police pixel chargée
    if (!calme) {
        new IntersectionObserver(([entree]) => { actif = entree.isIntersecting; relancer(); }).observe(ciel);
        const accueil = ciel.parentElement;
        accueil.addEventListener('pointermove', (e) => onde(e, false), { passive: true });
        accueil.addEventListener('pointerdown', (e) => onde(e, true), { passive: true });
        accueil.addEventListener('pointerleave', () => { cible = null; dernier = null; relancer(); });
    }
}

// --- Terminal de l'accueil : phrases tapées puis effacées ---
const tape = document.querySelector('.hero-term .typed');
if (tape) {
    const phrases = ['crée des sites web', 'code en Python', 'apprend chaque jour', 'attend votre projet'];
    if (calme) {
        tape.textContent = phrases[0];
    } else {
        let n = 0, i = 0, efface = false;
        (function taper() {
            const phrase = phrases[n];
            i += efface ? -1 : 1;
            tape.textContent = phrase.slice(0, i);
            let delai = efface ? 35 : 70;
            if (!efface && i === phrase.length) { efface = true; delai = 1800; }
            else if (efface && i === 0) { efface = false; n = (n + 1) % phrases.length; delai = 400; }
            setTimeout(taper, delai);
        })();
    }
}

// --- Barre d'expérience : progression dans la page et niveau (section) en cours ---
const sections = [...document.querySelectorAll('#home, #about, #portfolio, #contact, #blog')];
if (sections.length) {
    const hud = document.createElement('div');
    hud.className = 'hud';
    hud.setAttribute('aria-hidden', 'true');
    hud.innerHTML = '<span class="hud-niv"></span><span class="hud-barre"><span></span></span><span class="hud-xp"></span>';
    document.body.append(hud);
    const [niv, barre, xp] = [hud.querySelector('.hud-niv'), hud.querySelector('.hud-barre span'), hud.querySelector('.hud-xp')];
    function majHud() {
        const max = document.documentElement.scrollHeight - innerHeight;
        const p = max > 0 ? Math.min(1, scrollY / max) : 0;
        let n = 0;
        sections.forEach((s, k) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) n = k; });
        if (p > 0.995) n = sections.length - 1;
        niv.textContent = n === 0 ? 'START' : 'NIV. ' + n;
        barre.style.transform = `scaleX(${Math.round(p * 20) / 20})`; // avance par crans de 5 %
        xp.textContent = String(Math.round(p * 1000)).padStart(4, '0') + ' XP';
        hud.classList.toggle('hud-cache', scrollY < 40);
    }
    let prevu = false; // une seule mise à jour par image, même si 'scroll' arrive plusieurs fois
    addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(() => { prevu = false; majHud(); }); } }, { passive: true });
    addEventListener('resize', majHud);
    majHud();
}

// --- Cartes : inclinaison 3D et reflet qui suivent la souris ---
if (!calme && !admin && survol) {
    document.querySelectorAll('.project-card, .blog-card').forEach(carte => {
        carte.addEventListener('pointermove', (e) => {
            const r = carte.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            carte.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
            carte.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
            carte.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
            carte.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
        carte.addEventListener('pointerleave', () => {
            ['--rx', '--ry', '--mx', '--my'].forEach(p => carte.style.removeProperty(p));
        });
    });
}

// --- Clic : petite explosion de pixels ---
if (!calme && !admin) {
    const TEINTES = ['#EBC06A', '#C0B2D8', '#FFFFFF', '#E0AC45'];
    addEventListener('pointerdown', (e) => {
        for (let k = 0; k < 8; k++) {
            const px = document.createElement('i');
            const angle = k / 8 * Math.PI * 2 + Math.random() * 0.4;
            const dist = 28 + Math.random() * 22;
            px.className = 'px-eclat';
            px.style.left = e.clientX + 'px';
            px.style.top = e.clientY + 'px';
            px.style.background = TEINTES[k % TEINTES.length];
            px.style.setProperty('--dx', Math.round(Math.cos(angle) * dist / 4) * 4 + 'px');
            px.style.setProperty('--dy', Math.round(Math.sin(angle) * dist / 4) * 4 + 'px');
            px.addEventListener('animationend', () => px.remove());
            document.body.append(px);
        }
    }, { passive: true });
}

// --- Épée de légende (bas de page) : maintenir Espace pour la retirer ---
// Chaque quart de cœur perdu prend QUART_MS. Relâcher sur le dernier quart retire l'épée ;
// relâcher avant recharge la barre ; tout perdre, c'est le game over.
const epee = document.querySelector('.legende');
if (epee && !admin) {
    const QUARTS = 12, QUART_MS = 250;
    const coeurs = [...document.querySelectorAll('.coeurs i')];
    const html = document.documentElement;
    let visible = false, quarts = QUARTS, minuteur = null, enPause = false;

    new IntersectionObserver(([entree]) => { visible = entree.isIntersecting; }).observe(epee);

    function afficher() {
        coeurs.forEach((c, k) => c.style.setProperty('--q', Math.max(0, Math.min(4, quarts - k * 4))));
        html.style.setProperty('--force', (QUARTS - quarts) / QUARTS); // la lumière du socle grandit quand les cœurs baissent
    }
    function arreter() {
        clearInterval(minuteur);
        minuteur = null;
        quarts = QUARTS;
        afficher();
        html.classList.remove('epee-tiree');
    }
    // Ce qui « arrive » dans la nouvelle époque au moment où l'onde le touche
    const ARRIVANTS = 'main > div > h2, .project-card, .blog-card, .filter-btn, .hero-cta a, .home-content img, .home-content h1, '
        + '.about-content img, .about-content2 img, .about > p, .contact-item, .contact-form, .footer-content, .continuer, '
        + '.logo, .nav-links a, .hud';
    const ONDE_MS = 1900; // même durée que l'animation « onde » du CSS (rayon de 0 à 170vmax)
    // Chaque élément visible joue sa petite arrivée quand le front de l'onde l'atteint (distance à la fente / vitesse).
    // Web Animations : s'ajoute par-dessus les animations CSS des éléments sans les relancer.
    function arrivees(versModerne, x, y) {
        const vitesse = Math.max(innerWidth, innerHeight) * 1.7 / ONDE_MS; // px par ms
        const hd = [
            { opacity: 0, transform: 'translateY(16px) scale(0.97)', filter: 'brightness(1.4) blur(4px)' },
            { opacity: 1, transform: 'none', filter: 'none' },
        ];
        const pixel = [ // allumage d'écran rétro : écrasé, éclat, petit rebond de pixels
            { opacity: 0, transform: 'scaleY(0.1)', filter: 'brightness(3)' },
            { opacity: 1, transform: 'translateY(-6px)', filter: 'brightness(1.6)', offset: 0.4 },
            { transform: 'translateY(3px)', offset: 0.7 },
            { opacity: 1, transform: 'none', filter: 'none' },
        ];
        document.querySelectorAll(ARRIVANTS).forEach((el) => {
            const b = el.getBoundingClientRect();
            if (b.bottom < 0 || b.top > innerHeight || !b.width) return; // seulement ce qu'on voit
            const d = Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y);
            el.animate(versModerne ? hd : pixel, {
                delay: d / vitesse,
                duration: versModerne ? 700 : 480,
                easing: versModerne ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'steps(6, end)',
                fill: 'backwards', // avant l'arrivée, l'élément attend dans son état de départ
            });
        });
    }
    // Saut dans le temps, dans un sens comme dans l'autre : la nouvelle époque s'étend en cercle depuis
    // la fente du socle (View Transitions), et chaque élément y arrive quand l'onde le touche.
    // Sans View Transitions : flash blanc qui masque le changement.
    const annonce = document.getElementById('annonce-epoque');
    function sautDansLeTemps(versModerne) {
        enPause = true;
        annonce.textContent = versModerne ? 'L’épée est retirée : le site passe en version moderne.' : 'L’épée est replantée : retour au site rétro.';
        if (calme) { html.classList.toggle('moderne', versModerne); enPause = false; return; }
        const r = epee.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height * 0.68; // la fente du socle
        html.style.setProperty('--saut-x', x + 'px');
        html.style.setProperty('--saut-y', y + 'px');
        // Les deux époques n'ont pas tout à fait la même hauteur : on garde le socle à la même place à l'écran
        const changer = () => {
            const avant = epee.getBoundingClientRect().top;
            html.classList.toggle('moderne', versModerne);
            scrollBy({ top: epee.getBoundingClientRect().top - avant, behavior: 'instant' });
        };
        // anneau de lumière qui court sur le front de l'onde (affiché par-dessus la page pendant la transition)
        const anneau = document.createElement('div');
        anneau.className = 'onde-lumiere';
        anneau.setAttribute('aria-hidden', 'true');
        const finir = () => { html.classList.remove('saut'); anneau.remove(); enPause = false; };
        if (document.startViewTransition) {
            html.classList.add('saut');
            document.startViewTransition(() => { changer(); document.body.append(anneau); arrivees(versModerne, x, y); })
                .finished.finally(() => setTimeout(finir, 600));
            return;
        }
        const lumiere = document.createElement('div');
        lumiere.className = 'saut-temps';
        lumiere.setAttribute('aria-hidden', 'true');
        document.body.append(lumiere);
        setTimeout(changer, 800);
        setTimeout(() => lumiere.remove(), 1800);
        setTimeout(finir, 1800);
    }
    // Éclats de pixels qui jaillissent de la fente en éventail vers le haut (même effet que le clic, en plus grand)
    function eclats() {
        if (calme) return;
        const r = epee.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height * 0.68;
        const TEINTES = ['#FFFFFF', '#9FF3FF', '#EBC06A', '#E6FDFF'];
        for (let k = 0; k < 24; k++) {
            const px = document.createElement('i');
            const angle = -Math.PI * (0.1 + 0.8 * Math.random()); // entre 18° et 162° au-dessus de l'horizontale
            const dist = 50 + Math.random() * 110;
            px.className = 'px-eclat px-eclat-grand';
            px.style.left = x + (Math.random() - 0.5) * 30 + 'px';
            px.style.top = y + 'px';
            px.style.background = TEINTES[k % TEINTES.length];
            px.style.setProperty('--dx', Math.round(Math.cos(angle) * dist / 6) * 6 + 'px'); // calé sur une grille de 6 px
            px.style.setProperty('--dy', Math.round(Math.sin(angle) * dist / 6) * 6 + 'px');
            px.addEventListener('animationend', () => px.remove());
            document.body.append(px);
        }
    }
    // Épée retirée : saut vers le site moderne
    function retirer() {
        arreter();
        enPause = true;
        eclats();
        html.classList.add('epee-retiree');
        setTimeout(() => sautDansLeTemps(true), calme ? 0 : 800); // l'épée sort, la fente éclate, puis l'onde part
    }
    // A : l'épée redescend dans le socle, puis saut retour vers le site rétro
    function replanter() {
        enPause = true;
        html.classList.remove('epee-retiree');
        setTimeout(() => { eclats(); sautDansLeTemps(false); }, calme ? 0 : 900); // la lame touche le fond : éclats, puis l'onde
    }
    // Plus de cœur : écran « Game over », puis retour à l'écran titre (l'accueil)
    function gameOver() {
        arreter();
        enPause = true;
        const ecran = document.createElement('div');
        ecran.className = 'game-over';
        ecran.setAttribute('role', 'alert'); // annoncé par les lecteurs d'écran
        ecran.innerHTML = '<p class="game-over-titre">Game over</p><p class="game-over-suite">Retour à l’écran titre…</p>';
        document.body.append(ecran);
        setTimeout(() => {
            document.getElementById('home').scrollIntoView({ behavior: 'instant' });
            document.getElementById('main').focus({ preventScroll: true }); // le clavier repart du haut, pas du footer
            ecran.remove();
            enPause = false;
        }, 2500);
    }
    // Espace ne doit rien voler aux champs, boutons et liens (saisie, activation au clavier)
    const interactif = (cible) => cible.closest?.('input, textarea, select, button, a, [contenteditable]');
    const estEspace = (e) => e.code === 'Space' || e.key === ' ';

    // On commence à tirer : les cœurs apparaissent et se vident quart par quart
    function tirer() {
        quarts = QUARTS;
        afficher();
        html.classList.add('epee-tiree');
        minuteur = setInterval(() => {
            quarts--;
            afficher();
            if (quarts === 0) gameOver();
        }, QUART_MS);
    }
    // On lâche : sur le dernier quart l'épée vient, sinon on repart de zéro
    function lacher() {
        if (quarts === 1) retirer(); else arreter();
    }

    // Clavier : Espace maintenu
    addEventListener('keydown', (e) => {
        if (!estEspace(e) || interactif(e.target)) return;
        if (minuteur) { e.preventDefault(); return; } // répétition automatique de la touche : on ignore
        if (!visible || e.repeat || enPause || html.classList.contains('epee-retiree')) return;
        e.preventDefault(); // en bas de page, pas de défilement
        tirer();
    });
    addEventListener('keyup', (e) => {
        if (estEspace(e) && minuteur) lacher();
    });
    // Tactile (et souris) : appui maintenu sur l'épée pour la retirer, appui sur le socle vide pour la replanter
    epee.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || enPause || minuteur) return;
        if (html.classList.contains('epee-retiree')) { replanter(); return; }
        e.preventDefault();
        epee.setPointerCapture(e.pointerId); // le doigt peut glisser un peu sans tout annuler
        tirer();
    });
    epee.addEventListener('pointerup', () => { if (minuteur) lacher(); });
    epee.addEventListener('pointercancel', arreter);
    epee.addEventListener('contextmenu', (e) => e.preventDefault()); // pas de menu sur appui long
    // A (la lettre tapée, donc aussi en AZERTY ; sans Ctrl/Cmd/Alt pour laisser « tout sélectionner ») replante l'épée
    addEventListener('keydown', (e) => {
        if (e.key?.toLowerCase() !== 'a' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || interactif(e.target)) return;
        if (!visible || enPause || !html.classList.contains('epee-retiree')) return;
        replanter();
    });
    addEventListener('blur', arreter); // touche relâchée hors de l'onglet : on repart de zéro
    afficher();
}
}
