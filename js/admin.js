// Mode administrateur (adresse du site suivie de #admin) : à gauche les formulaires, à droite le vrai site qui change à chaque frappe.
// « Mettre en ligne » enregistre dans le dépôt GitHub : les nouvelles images, puis index.html (bloc « contenu » et zones « rendu »).
// Le jeton GitHub reste dans sessionStorage, jusqu'à « Quitter » ou la fermeture de l'onglet. Jamais dans localStorage : les autres dépôts publiés
// sur angelhydro.github.io/<dépôt>/ partagent la même origine, donc le même stockage.
'use strict';
{
    const A = $('#admin'),
        copie = (o = DATA) => JSON.parse(JSON.stringify(o)),
        raison = err => (err.message === 'Failed to fetch' ? 'GitHub est injoignable.' : err.message);
    let onglet = 'projets',
        ouvert = null,
        enLigne = copie(),
        annule = null,
        note = '',
        envoi = false;
    const photos = {}; // photo en cours de réglage : { image, reglages }
    const IC = { h: '<path d="M4 12l6-6 6 6"/>', b: '<path d="M4 8l6 6 6-6"/>' },
        ic = k => `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">${IC[k]}</svg>`;
    const L = () => (onglet === 'projets' ? DATA.projets : DATA.articles),
        titre = o => o.nom ?? o.titre,
        rang = () => projets().indexOf(DATA.projets[ouvert]); // place du projet ouvert parmi ceux qui sont visibles
    const change = () => JSON.stringify(enLigne) !== JSON.stringify(DATA);
    const champ = (id, nom, val, aide = '', zone = 0) =>
        `<label>${nom}${aide ? `<small>${aide}</small>` : ''}${zone ? `<textarea id="a-${id}" data-c="${id}" rows="${zone}">${esc(val)}</textarea>` : `<input id="a-${id}" data-c="${id}" value="${esc(val)}">`}</label>`;

    function corps() {
        if (onglet === 'textes')
            return (
                champ('accroche', 'Phrase d’accueil', DATA.textes.accroche, '', 3) +
                champ('retro', 'À propos, dans la chambre', DATA.textes.retro, 'Laissez une ligne vide pour changer de paragraphe.', 8) +
                champ('moderne', 'À propos, version moderne', DATA.textes.moderne, '', 9) +
                champ(
                    'formspree',
                    'Identifiant Formspree',
                    DATA.textes.formspree,
                    'Il fait arriver les messages du formulaire dans votre boîte mail. Vide, le formulaire ouvre la messagerie du visiteur.',
                )
            );
        if (onglet === 'photos')
            return `<p>Choisissez une photo : elle est transformée toute seule en portrait du site. Un visage bien éclairé sur un fond uni donne le meilleur résultat.</p>${[
                ['moi', 'Votre portrait'],
                ['enfant', 'La photo cachée'],
            ]
                .map(([k, n]) => {
                    const r = photos[k]?.reglages,
                        curseur = (c, t, a, b, pas) =>
                            `<label>${t}<input type="range" id="a-${k}-${c}" data-photo="${k}" data-r="${c}" min="${a}" max="${b}" step="${pas}" value="${r[c]}"></label>`;
                    return `<div class="a-photo"><h3>${n}</h3><div class="a-vues"><canvas data-vue="${k},pixels" role="img" aria-label="Aperçu rétro"></canvas><canvas data-vue="${k},points" role="img" aria-label="Aperçu moderne"></canvas></div><label>Changer la photo<input type="file" accept="image/*" id="a-photo-${k}" data-choix="${k}"></label>${r ? curseur('zoom', 'Zoom', 1, 4, 0.05) + curseur('x', 'Gauche, droite', 0, 100, 1) + curseur('y', 'Haut, bas', 0, 100, 1) + curseur('clair', 'Luminosité', 0, 100, 1) + `<label class="a-case"><input type="checkbox" id="a-${k}-fond" data-photo="${k}" data-r="fond" ${r.fond ? 'checked' : ''}>Retirer le fond</label>` : ''}${DATA.photos[k] ? `<button class="a-lien" data-origine="${k}">Revenir à la photo de départ</button>` : ''}</div>`;
                })
                .join('')}`;
        const l = L(),
            P = onglet === 'projets';
        if (ouvert === null)
            return `${P ? '' : '<p>Le blog reste caché tant qu’aucun article n’est publié.</p>'}${l.map((o, i) => `<div class="a-ligne"><button data-ouvre="${i}">${P ? `<img alt="" src="${vignette(o.objet)}">` : ''}<span>${esc(titre(o)) || 'Sans titre'}<small>${o.visible ? 'Visible' : 'Brouillon'}</small></span></button><button class="a-ic" data-bouge="${i},-1" aria-label="Monter ${esc(titre(o))}" ${i ? '' : 'disabled'}>${ic('h')}</button><button class="a-ic" data-bouge="${i},1" aria-label="Descendre ${esc(titre(o))}" ${i < l.length - 1 ? '' : 'disabled'}>${ic('b')}</button></div>`).join('')}<p class="a-ajout"><button class="a-btn" data-ajoute>${P ? 'Ajouter un projet' : 'Écrire un article'}</button></p>`;
        const o = l[ouvert],
            retour = `<button class="a-lien" data-retour>Retour à la liste</button>`,
            fin = `<label class="a-case"><input type="checkbox" id="a-visible" data-c="visible" ${o.visible ? 'checked' : ''}>${P ? 'Visible sur le site' : 'Publier l’article'}</label><button class="a-lien a-suppr" data-supprime>Supprimer</button>`;
        if (!P)
            return (
                retour +
                champ('titre', 'Titre', o.titre) +
                champ('date', 'Date affichée', o.date, 'Par exemple : janvier 2027') +
                champ('texte', 'Article', o.texte, 'Laissez une ligne vide pour changer de paragraphe.', 12) +
                fin
            );
        return (
            retour +
            champ('nom', 'Nom', o.nom) +
            champ('texte', 'Description', o.texte, '', 3) +
            `<fieldset class="a-obj"><legend>Objet sur l’établi</legend><div>${Object.entries(Monde.OBJETS)
                .map(
                    ([k, v]) =>
                        `<label><input type="radio" name="objet" id="a-objet-${k}" data-c="objet" value="${k}" ${o.objet === k ? 'checked' : ''} aria-label="${v.nom}"><img alt="" src="${vignette(k)}"></label>`,
                )
                .join('')}</div></fieldset>` +
            champ('tags', 'Étiquettes', o.tags.join(', '), 'Séparées par des virgules.') +
            champ('lien', 'Adresse du projet', o.lien, 'Laissez vide s’il n’y a rien à ouvrir.') +
            `<p class="a-erreur" id="a-err-lien" ${o.lien && !lienSur(o.lien) ? '' : 'hidden'}>L’adresse doit commencer par https://</p>` +
            champ('bouton', 'Texte du bouton', o.bouton) +
            champ('role', 'Mon rôle', o.role, 'Ce que vous avez fait vous-même. Vide, la partie reste cachée.', 3) +
            champ('obstacle', 'Ce qui a coincé', o.obstacle, '', 3) +
            champ('abandon', 'L’idée abandonnée', o.abandon, '', 3) +
            `<p class="a-sous">Images</p>${o.images.map((m, i) => `<div class="a-img"><img alt="" src="${esc(adresse(m.src))}"><input id="a-alt-${i}" data-alt="${i}" value="${esc(m.alt)}" placeholder="Décrivez l’image" aria-label="Description de l’image ${i + 1}"><button class="a-lien" data-sansimage="${i}">Retirer</button></div>`).join('')}<label><small>Ajoutez une ou plusieurs captures : elles sont réduites automatiquement.</small><input type="file" accept="image/*" multiple id="a-image"></label>` +
            fin
        );
    }
    function dessiner() {
        A.innerHTML = `<div class="a-tete"><h2>Modifier le site</h2><button class="a-lien" data-quitte>Quitter</button></div><div class="a-onglets" role="tablist">${[
            ['projets', 'Projets'],
            ['blog', 'Blog'],
            ['textes', 'Textes'],
            ['photos', 'Photos'],
        ]
            .map(([k, n]) => `<button role="tab" aria-selected="${k === onglet}" data-onglet="${k}">${n}</button>`)
            .join('')}</div><div class="a-corps">${corps()}</div><div class="a-pied"></div>`;
        pied();
        vues();
    }
    function vues() {
        $$('[data-vue]', A).forEach(t => {
            const [k, sorte] = t.dataset.vue.split(',');
            Photos.dessiner(t, { pixels: PORTRAITS[k], points: TRAMES[k] }, sorte);
        });
    }
    const convertir = k => {
        DATA.photos[k] = Photos.convertir(photos[k].image, photos[k].reglages);
        poserPhotos();
    };
    let rp;
    function reglerPhoto(k) {
        clearTimeout(rp);
        rp = setTimeout(() => {
            convertir(k);
            voirPhoto(k);
            vues();
            note = '';
            pied();
        }, 60);
    }
    const voirPhoto = k => {
        Points.autreVise = Monde.photoVise = k === 'enfant' ? 1 : 0;
    };
    function pied() {
        const c = change();
        $('.a-pied', A).innerHTML =
            `<p role="status">${esc(note) || (c ? 'Vos changements ne sont pas encore en ligne.' : 'Tout est en ligne.')}</p><div><button class="a-btn fort" data-enligne ${c && !envoi ? '' : 'disabled'}>Mettre en ligne</button>${annule ? '<button class="a-btn" data-annule>Annuler la suppression</button>' : c ? '<button class="a-btn" data-defait>Tout annuler</button>' : ''}<button class="a-btn" data-epoque>${retro() ? 'Voir le moderne' : 'Voir le rétro'}</button>${html.classList.contains('etroit-admin') ? `<button class="a-btn" data-voir-site>${html.classList.contains('a-voir') ? 'Modifier' : 'Voir le site'}</button>` : ''}</div>`;
    }
    // l'aperçu se place tout seul sur ce qu'on modifie
    function montrer() {
        if (retro()) {
            aller(onglet === 'projets' ? 2 : 1);
            if (onglet === 'projets' && ouvert !== null) viser(rang());
            return;
        }
        const i = ouvert === null ? 0 : rang(),
            c = onglet === 'projets' ? $(`.projet[data-p="${i}"]`) : $(onglet === 'blog' ? '#blog section' : '#a-propos');
        if (c) glisser(() => c.getBoundingClientRect().top + scrollY, 0.9);
    }
    let r,
        suite = null;
    const maj = apres => {
        suite = apres || suite; // à faire une fois l'aperçu refait
        note = '';
        pied();
        clearTimeout(r);
        r = setTimeout(() => {
            remplir();
            $$('#moderne .rev').forEach(e => e.classList.add('vu'));
            if (onglet === 'projets' && ouvert !== null && retro()) viser(rang());
            suite?.();
            suite = null;
        }, 160);
    };
    A.addEventListener('input', e => {
        const { photo, r: reglage } = e.target.dataset;
        if (photo) {
            photos[photo].reglages[reglage] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
            return reglerPhoto(photo);
        }
        const alt = e.target.dataset.alt;
        if (alt) {
            L()[ouvert].images[alt].alt = e.target.value;
            return maj();
        }
        const c = e.target.dataset.c;
        if (!c) return;
        const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        if (onglet === 'textes') DATA.textes[c] = v;
        else
            L()[ouvert][c] =
                c === 'tags'
                    ? v
                          .split(',')
                          .map(t => t.trim())
                          .filter(Boolean)
                    : v;
        if (c === 'lien') $('#a-err-lien').hidden = !v || !!lienSur(v);
        maj(c === 'visible' && montrer);
    });
    A.addEventListener('change', async e => {
        const k = e.target.dataset.choix;
        if (!k || !e.target.files[0]) return;
        try {
            photos[k] = { image: await createImageBitmap(e.target.files[0]), reglages: { ...Photos.REGLAGES } };
        } catch {
            note = 'Cette image est illisible. Essayez en JPEG ou en PNG.';
            return pied();
        }
        note = '';
        convertir(k);
        dessiner();
        voirPhoto(k);
        montrer();
    });
    A.addEventListener('change', async e => {
        if (e.target.id !== 'a-image') return;
        const o = L()[ouvert],
            F = [...e.target.files];
        let rate = 0;
        for (const f of F)
            try {
                const b = await createImageBitmap(f),
                    k = Math.min(1, 1200 / b.width),
                    t = document.createElement('canvas');
                t.width = b.width * k;
                t.height = b.height * k;
                t.getContext('2d').drawImage(b, 0, 0, t.width, t.height);
                o.images.push({ src: t.toDataURL('image/webp', 0.82), alt: '' });
            } catch {
                rate++;
            }
        dessiner();
        maj();
        if (rate) {
            note = `${rate} image${rate > 1 ? 's' : ''} illisible${rate > 1 ? 's' : ''}. Essayez en JPEG ou en PNG.`;
            pied();
        }
    });
    A.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = b.dataset,
            l = L();
        if ('quitte' in d) return basculer(false);
        if (d.onglet) {
            onglet = d.onglet;
            ouvert = null;
            dessiner();
            montrer();
        } else if (d.ouvre) {
            ouvert = +d.ouvre;
            dessiner();
            $('.a-corps', A).scrollTop = 0;
            montrer();
        } else if ('retour' in d) {
            ouvert = null;
            viser(-1);
            dessiner();
        } else if (d.bouge) {
            const [i, s] = d.bouge.split(',').map(Number);
            [l[i], l[i + s]] = [l[i + s], l[i]];
            dessiner();
            maj();
            const f = $(`[data-bouge="${i + s},${s}"]`, A);
            f && !f.disabled && f.focus();
        } else if ('ajoute' in d) {
            l.push(
                onglet === 'projets'
                    ? {
                          nom: 'Nouveau projet',
                          objet: 'disquette',
                          texte: 'Décrivez le projet en une phrase.',
                          tags: ['Web'],
                          lien: '',
                          bouton: 'Voir le projet',
                          images: [],
                          role: '',
                          obstacle: '',
                          abandon: '',
                          visible: true,
                      }
                    : { titre: 'Nouvel article', date: '', texte: '', visible: false },
            );
            ouvert = l.length - 1;
            dessiner();
            maj(montrer);
            const f = $('.a-corps input', A);
            f.focus();
            f.select();
        } else if ('supprime' in d) {
            annule = { onglet, i: ouvert, o: l[ouvert] };
            l.splice(ouvert, 1);
            ouvert = null;
            dessiner();
            maj();
        } else if ('annule' in d) {
            (annule.onglet === 'projets' ? DATA.projets : DATA.articles).splice(annule.i, 0, annule.o);
            if (annule.onglet === onglet && ouvert !== null && annule.i <= ouvert) ouvert++; // la fiche ouverte reste la même
            annule = null;
            dessiner();
            maj();
        } else if ('defait' in d) {
            DATA = copie(enLigne);
            ouvert = null;
            for (const k in photos) delete photos[k];
            poserPhotos();
            dessiner();
            maj();
        } else if (d.origine) {
            DATA.photos[d.origine] = null;
            delete photos[d.origine];
            poserPhotos();
            dessiner();
            voirPhoto(d.origine);
        } else if ('sansimage' in d) {
            l[ouvert].images.splice(+d.sansimage, 1);
            dessiner();
            maj();
        } else if ('enligne' in d) {
            if (DATA.projets.some(p => p.lien && !lienSur(p.lien))) {
                note = 'Une adresse de projet est incomplète : elle doit commencer par https://';
                return pied();
            }
            enregistrer();
        } else if ('epoque' in d) {
            epoque(retro());
            pied();
            montrer();
        } else if ('voirSite' in d) {
            html.classList.toggle('a-voir');
            pied();
        }
    });
    // ---------- GitHub ----------
    const DEPOT = 'angelhydro/angelhydro.github.io',
        BRANCHE = 'main',
        API = `https://api.github.com/repos/${DEPOT}`;
    let jeton = sessionStorage.getItem('admin-token');
    const oublierJeton = () => {
        jeton = null;
        sessionStorage.removeItem('admin-token');
    };
    async function gh(chemin, options = {}) {
        const r = await fetch(API + chemin, { cache: 'no-store', ...options, headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json' } });
        if (r.status === 401) {
            oublierJeton();
            throw new Error('le jeton GitHub n’est plus valable. Cliquez de nouveau sur « Mettre en ligne » pour en donner un autre.');
        }
        if (!r.ok) throw new Error(`GitHub a répondu ${r.status}. ${(await r.json().catch(() => ({}))).message || ''}`);
        return r.json();
    }
    const enBase64 = octets => {
            let t = '';
            for (const o of octets) t += String.fromCharCode(o);
            return btoa(t);
        },
        deBase64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\n/g, '')), c => c.charCodeAt(0)));
    const deposer = (chemin, contenu, message, sha) =>
        gh(`/contents/${chemin}`, { method: 'PUT', body: JSON.stringify({ message, content: contenu, branch: BRANCHE, sha }) });
    function demanderJeton() {
        return new Promise(fini => {
            const f = document.createElement('dialog');
            f.id = 'jeton';
            f.setAttribute('aria-labelledby', 'jeton-titre');
            f.innerHTML = `<form method="dialog"><h2 id="jeton-titre">Votre jeton GitHub</h2><p>Il prouve que c’est bien vous. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Créez un jeton</a> limité au dépôt ${DEPOT}, avec l’accès « Contents : Read and write ». Il est oublié dès que vous quittez l’administration ou fermez l’onglet.</p><label>Jeton<input type="password" id="jeton-valeur" required autocomplete="off"></label><p class="a-erreur" role="alert"></p><div><button class="a-btn fort" value="ok">Valider</button><button class="a-btn" value="" formnovalidate>Annuler</button></div></form>`;
            document.body.append(f);
            $('form', f).addEventListener('submit', async e => {
                if (e.submitter?.value !== 'ok') return;
                e.preventDefault();
                jeton = $('#jeton-valeur', f).value.trim();
                try {
                    if (!(await gh('')).permissions?.push) throw new Error('ce jeton ne peut pas écrire dans le dépôt.');
                    sessionStorage.setItem('admin-token', jeton);
                    f.close('ok');
                } catch (err) {
                    jeton = null;
                    $('.a-erreur', f).textContent = 'Refusé : ' + raison(err);
                }
            });
            f.addEventListener('close', () => {
                f.remove();
                fini(f.returnValue === 'ok');
            });
            f.showModal();
        });
    }
    // remplace ce qui se trouve entre <!-- rendu:nom --> et <!-- /rendu:nom -->
    function zone(source, nom, contenu) {
        const a = `<!-- rendu:${nom} -->`,
            b = `<!-- /rendu:${nom} -->`;
        if (source.split(a).length < 2) throw new Error(`la zone « ${nom} » est introuvable dans index.html.`);
        return source
            .split(a)
            .map((m, i) => {
                if (!i) return m;
                const j = m.indexOf(b);
                if (j < 0) throw new Error(`la zone « ${nom} » n’est pas fermée.`);
                return contenu + m.slice(j);
            })
            .join(a);
    }
    const lireContenu = source => JSON.parse(source.match(/<script type="application\/json" id="contenu">([\s\S]*?)<\/script>/)[1]);
    // la page écrite vient du contenu donné, sans les copies locales d'images qui ne servent qu'à l'aperçu
    function page(source, contenu = DATA) {
        const avant = [DATA, LOCALES];
        [DATA, LOCALES] = [contenu, {}];
        try {
            return ecrire(source);
        } finally {
            [DATA, LOCALES] = avant;
        }
    }
    function ecrire(source) {
        const T = DATA.textes,
            json = JSON.stringify(DATA, null, 1).replace(/</g, '\\u003c');
        return Object.entries({
            contenu: `<script type="application/json" id="contenu">${json}</script>`,
            accroche: esc(T.accroche),
            retro: paras(T.retro),
            moderne: paras(T.moderne),
            projets: htmlProjets(),
            blog: htmlBlog(),
        }).reduce((s, [n, c]) => zone(s, n, c), source);
    }
    async function enregistrer() {
        if (envoi || (!jeton && !(await demanderJeton()))) return;
        envoi = true;
        const dire = t => {
            note = t;
            pied();
        };
        const envoye = copie(); // ce qui change pendant l'envoi attendra le prochain
        dire('Mise en ligne…');
        try {
            const f = await gh(`/contents/index.html?ref=${BRANCHE}`),
                source = deBase64(f.content);
            if (JSON.stringify(lireContenu(source)) !== JSON.stringify(enLigne))
                throw new Error('le site a été modifié depuis l’ouverture de cette page. Attendez deux minutes, rechargez, puis refaites vos changements.');
            for (const o of envoye.projets)
                for (const m of o.images)
                    if (m.src.startsWith('data:')) {
                        const nom =
                                (m.alt || o.nom || 'image')
                                    .normalize('NFD')
                                    .replace(/[\u0300-\u036f]/g, '')
                                    .replace(/[^\w]+/g, '-')
                                    .toLowerCase()
                                    .slice(0, 40)
                                    .replace(/^-|-$/g, '') || 'image',
                            [type, corps] = m.src.split(','),
                            chemin = `data/img/${nom}-${Date.now().toString(36)}.${type.match(/image\/(\w+)/)[1]}`;
                        dire(`Envoi de l’image « ${m.alt || o.nom} »…`);
                        await deposer(chemin, corps, `Ajout de l'image ${chemin} (mode administrateur)`);
                        const local = (LOCALES[chemin] = m.src);
                        for (const i of [envoye, DATA].flatMap(d => d.projets.flatMap(p => p.images))) if (i.src === local) i.src = chemin;
                    }
            await deposer('index.html', enBase64(new TextEncoder().encode(page(source, envoye))), 'Mise à jour du contenu (mode administrateur)', f.sha);
            enLigne = envoye;
            annule = null;
            envoi = false;
            dire('Enregistré. Le site sera à jour dans une à deux minutes.');
        } catch (err) {
            envoi = false;
            dire('La page en ligne n’a pas changé : ' + raison(err));
        }
        if (A.hidden) oublierJeton(); // quittée pendant l'envoi
    }

    // un clic sur un projet dans l'aperçu ouvre sa fiche
    document.addEventListener(
        'click',
        e => {
            if (A.hidden || e.target.closest('#admin')) return;
            const s = e.target.closest('.projet,#r-projets [data-p]');
            if (!s || e.target.closest('a')) return;
            e.stopPropagation();
            e.preventDefault();
            onglet = 'projets';
            ouvert = DATA.projets.indexOf(projets()[s.dataset.p]);
            dessiner();
            if (retro()) viser(+s.dataset.p);
        },
        true,
    );
    function basculer(oui) {
        A.hidden = !oui;
        if (!oui && !envoi) oublierJeton();
        html.classList.toggle('admin', oui);
        html.classList.toggle('etroit-admin', oui && html.clientWidth < 900);
        html.classList.remove('a-voir');
        if (!oui && location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search);
        mesurer();
        remplir();
        if (oui) {
            dessiner();
            montrer();
        }
    }
    addEventListener('hashchange', () => {
        if (location.hash === '#admin' && A.hidden) basculer(true);
    });
    addEventListener('beforeunload', e => {
        if (change()) e.preventDefault();
    });
    window.pageAdmin = page; // aussi utilisé pour générer index.html hors ligne
    if (location.hash === '#admin') basculer(true);
}
