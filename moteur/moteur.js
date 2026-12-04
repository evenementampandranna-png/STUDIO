/* Moteur de lecture des invitations — Studio d'invitations
 * Un plan = un fond vidéo + des calques (texte, image, vidéo) dessinés sur un canvas,
 * + des calques interactifs (bouton, compteur, champ) posés en HTML par-dessus.
 * Positions en % de l'écran (x, y = centre du calque), tailles de texte en % de la hauteur, temps en secondes.
 */
(function (global) {
  'use strict';

  const W = 720, H = 1280;
  // Polices (Google Fonts) : [nom, catégorie, graisses]
  const CATALOGUE_POLICES = [
    ['Cormorant Garamond', 'Élégantes', 'ital,wght@0,400;0,600;0,700;1,400'], ['Playfair Display', 'Élégantes', 'ital,wght@0,400;0,700;1,400'], ['Cinzel', 'Élégantes', 'wght@400;600;700'], ['Cinzel Decorative', 'Élégantes', 'wght@400;700'],
    ['EB Garamond', 'Élégantes', 'ital,wght@0,400;0,600;1,400'], ['Libre Baskerville', 'Élégantes', 'ital,wght@0,400;0,700;1,400'], ['Lora', 'Élégantes', 'ital,wght@0,400;0,700;1,400'], ['Bodoni Moda', 'Élégantes', 'ital,wght@0,400;0,700;1,400'],
    ['DM Serif Display', 'Élégantes', 'ital@0;1'], ['Marcellus', 'Élégantes', ''], ['Prata', 'Élégantes', ''], ['Yeseva One', 'Élégantes', ''], ['Abril Fatface', 'Élégantes', ''], ['Merriweather', 'Élégantes', 'ital,wght@0,400;0,700;1,400'], ['Cormorant Upright', 'Élégantes', 'wght@400;600'],
    ['Great Vibes', 'Manuscrites', ''], ['Parisienne', 'Manuscrites', ''], ['Dancing Script', 'Manuscrites', 'wght@400;700'], ['Alex Brush', 'Manuscrites', ''], ['Allura', 'Manuscrites', ''], ['Pinyon Script', 'Manuscrites', ''],
    ['Sacramento', 'Manuscrites', ''], ['Tangerine', 'Manuscrites', 'wght@400;700'], ['Italianno', 'Manuscrites', ''], ['Satisfy', 'Manuscrites', ''], ['Rouge Script', 'Manuscrites', ''], ['Monsieur La Doulaise', 'Manuscrites', ''],
    ['Mrs Saint Delafield', 'Manuscrites', ''], ['Petit Formal Script', 'Manuscrites', ''], ['Herr Von Muellerhoff', 'Manuscrites', ''], ['Imperial Script', 'Manuscrites', ''], ['Lavishly Yours', 'Manuscrites', ''], ['Ballet', 'Manuscrites', ''],
    ['WindSong', 'Manuscrites', 'wght@400;500'], ['Mea Culpa', 'Manuscrites', ''], ['Corinthia', 'Manuscrites', 'wght@400;700'], ['Kaushan Script', 'Manuscrites', ''], ['Pacifico', 'Manuscrites', ''], ['Caveat', 'Manuscrites', 'wght@400;700'],
    ['Montserrat', 'Modernes', 'ital,wght@0,400;0,600;0,700;1,400'], ['Poppins', 'Modernes', 'ital,wght@0,400;0,600;0,700;1,400'], ['Raleway', 'Modernes', 'ital,wght@0,400;0,600;0,700;1,400'], ['Josefin Sans', 'Modernes', 'ital,wght@0,400;0,600;0,700;1,400'],
    ['Lato', 'Modernes', 'ital,wght@0,400;0,700;1,400'], ['Open Sans', 'Modernes', 'ital,wght@0,400;0,700;1,400'], ['Roboto', 'Modernes', 'ital,wght@0,400;0,700;1,400'], ['Nunito', 'Modernes', 'ital,wght@0,400;0,700;1,400'], ['Quicksand', 'Modernes', 'wght@400;600;700'],
    ['Oswald', 'Modernes', 'wght@400;600;700'], ['Bebas Neue', 'Modernes', ''], ['Tenor Sans', 'Modernes', ''], ['Questrial', 'Modernes', ''],
    ['League Spartan', 'Modernes', 'wght@100..900'], ['Cabin', 'Modernes', 'ital,wght@0,400..700;1,400..700'], ['Outfit', 'Modernes', 'wght@100..900'], ['Archivo', 'Modernes', 'ital,wght@0,100..900;1,100..900'], ['Archivo Black', 'Modernes', ''], ['League Gothic', 'Modernes', ''], ['Urbanist', 'Modernes', 'ital,wght@0,100..900;1,100..900'],
    ['Lobster', 'Fantaisie', ''], ['Comfortaa', 'Fantaisie', 'wght@400;700'], ['Amatic SC', 'Fantaisie', 'wght@400;700'], ['Fredoka', 'Fantaisie', 'wght@400;600;700'], ['Baloo 2', 'Fantaisie', 'wght@400;600;700'], ['Righteous', 'Fantaisie', ''],
    ['Bungee', 'Fantaisie', ''], ['Chewy', 'Fantaisie', ''], ['Luckiest Guy', 'Fantaisie', ''], ['Indie Flower', 'Fantaisie', ''], ['Shadows Into Light', 'Fantaisie', ''], ['Permanent Marker', 'Fantaisie', ''], ['Cookie', 'Fantaisie', ''], ['Yellowtail', 'Fantaisie', '']
  ];
  const POLICES = CATALOGUE_POLICES.map(x => x[0]);
  // Polices importées (fichier .ttf / .otf / .woff) : chargées depuis leur fichier
  const persoChargees = {};
  function chargerPolicePerso(nom, url) {
    if (!nom || !url || typeof FontFace === 'undefined') return Promise.resolve();
    if (persoChargees[nom] && persoChargees[nom].url === url) return persoChargees[nom].p;
    const p = new FontFace(nom, `url("${url}")`).load().then(f => { document.fonts.add(f); }).catch(e => console.warn('police', nom, e));
    persoChargees[nom] = { url, p }; return p;
  }
  // Icône « Maps » des boutons d'itinéraire (épingle de carte aux couleurs de Google Maps)
  const SVG_MAPS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56"><defs><radialGradient id="g" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#ff6b5f"/><stop offset=".55" stop-color="#e3261b"/><stop offset="1" stop-color="#a5130c"/></radialGradient></defs><ellipse cx="24" cy="52" rx="9" ry="2.6" fill="rgba(0,0,0,.25)"/><path fill="url(#g)" d="M24 2C13.5 2 5 10.4 5 20.8 5 34.6 24 51 24 51s19-16.4 19-30.2C43 10.4 34.5 2 24 2z"/><circle cx="24" cy="20.5" r="7.4" fill="#fff"/><path fill="rgba(255,255,255,.35)" d="M13 13c2.6-5 7.4-7.6 12.4-7.4-4.2 1.4-8 4.2-10 8.6z"/></svg>';
  const ICONE_MAPS = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG_MAPS);
  let imgMaps = null; try { imgMaps = new Image(); imgMaps.src = ICONE_MAPS; } catch (e) {}
  const POLICE_EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
  // Charge les polices demandées depuis Google Fonts (une seule fois chacune)
  const policesChargees = new Set();
  function chargerPolices(noms) {
    const nouveaux = [...new Set(noms || [])].filter(n => n && !policesChargees.has(n) && CATALOGUE_POLICES.some(x => x[0] === n));
    if (!nouveaux.length || typeof document === 'undefined') return Promise.resolve();
    nouveaux.forEach(n => policesChargees.add(n));
    const morceaux = [];
    for (let i = 0; i < nouveaux.length; i += 20) morceaux.push(nouveaux.slice(i, i + 20));
    return Promise.all(morceaux.map(m => new Promise(ok => {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?' + m.map(n => { const ax = (CATALOGUE_POLICES.find(x => x[0] === n) || [])[2]; return 'family=' + n.replace(/ /g, '+') + (ax ? ':' + ax : ''); }).join('&') + '&display=swap';
      l.onload = ok; l.onerror = ok; setTimeout(ok, 6000); document.head.appendChild(l);
    })));
  }
  const ANIMATIONS = ['aucune', 'fondu', 'fondu-montee', 'fondu-descente', 'ecriture', 'mot-par-mot', 'zoom', 'zoom-arriere', 'rebond', 'flou', 'glissement-gauche', 'glissement-droite'];
  const SORTIES = ['aucune', 'fondu', 'fondu-montee', 'fondu-descente', 'zoom', 'zoom-arriere', 'flou', 'glissement-gauche', 'glissement-droite'];
  const NOMS_EFFETS = { aucune: 'Aucun', fondu: 'Fondu', 'fondu-montee': 'Fondu en montant', 'fondu-descente': 'Fondu en descendant', ecriture: 'Lettre par lettre', 'mot-par-mot': 'Mot par mot', zoom: 'Zoom avant', 'zoom-arriere': 'Zoom arrière', rebond: 'Rebond', flou: 'Flou', 'glissement-gauche': 'Glisse depuis la gauche', 'glissement-droite': 'Glisse depuis la droite' };
  const rebond = q => { q = Math.max(0, Math.min(1, q)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2); };
  const ACTIONS = ['suivant', 'precedent', 'passer', 'confirmer', 'refuser', 'map', 'appeler', 'whatsapp', 'messenger', 'partager', 'calendrier', 'revoir', 'lien'];
  const TYPES_HTML = ['bouton', 'compteur', 'champ'];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
  const uid = () => Math.random().toString(36).slice(2, 10);

  /* ---------- Variables {famille} {places} ... ---------- */
  function joursAvant(dateIso, heure) {
    if (!dateIso) return null;
    const t = Date.parse(dateIso + 'T' + (heure || '00:00') + ':00+03:00');
    if (isNaN(t)) return null;
    return Math.max(0, t - Date.now());
  }
  // Compte à rebours réglable sur le calque texte : format, mots des unités, date visée, texte le jour J
  const MOTS_COMPTE = { mg: ['andro', 'ora', 'min', 's'], fr: ['jours', 'h', 'min', 's'] };
  function compteDe(c, projet, langue) {
    const f = (projet && projet.fiche) || {};
    const ms = joursAvant(c.compte_date || f.date, c.compte_date ? (c.compte_heure || '00:00') : (c.compte_heure || f.heure));
    if (ms == null) return '';
    if (ms <= 0) return c.compte_fini || (langue === 'mg' ? 'Androany ny fety !' : langue === 'en' ? 'It\'s the big day!' : 'C\'est le grand jour !');
    const fmt = c.compte_format || 'complet';
    if (fmt === 'complet' && !c.compte_j && !c.compte_h && !c.compte_m && !c.compte_s) return texteCompte(ms, langue);
    const s = Math.floor(ms / 1000), j = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    const p = n => String(n).padStart(2, '0');
    if (fmt === 'horloge') return `${p(j)} : ${p(h)} : ${p(m)} : ${p(sec)}`;
    const d = MOTS_COMPTE[langue] || ['days', 'h', 'min', 's'];
    const mots = [c.compte_j || d[0], c.compte_h || d[1], c.compte_m || d[2], c.compte_s || d[3]];
    const parts = [`${j} ${mots[0]}`];
    if (fmt !== 'j') parts.push(`${p(h)} ${mots[1]}`);
    if (fmt === 'complet' || fmt === 'jhm') parts.push(`${p(m)} ${mots[2]}`);
    if (fmt === 'complet') parts.push(`${p(sec)} ${mots[3]}`);
    return parts.join('  ');
  }
  function texteCompte(ms, langue) {
    if (ms == null) return '';
    const s = Math.floor(ms / 1000), j = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    const p = n => String(n).padStart(2, '0');
    if (langue === 'mg') return `${j} andro  ${p(h)} ora  ${p(m)} min  ${p(sec)} s`;
    if (langue === 'fr') return `${j} jours  ${p(h)} h  ${p(m)} min  ${p(sec)} s`;
    return `${j} ${({ de: 'Tage', it: 'giorni', es: 'días', pt: 'dias', ru: 'дн.', zh: '天', ja: '日', ar: 'يوم' })[langue] || 'days'}  ${p(h)} h  ${p(m)} min  ${p(sec)} s`;
  }
  const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_MG = ['Janoary', 'Febroary', 'Martsa', 'Aprily', 'Mey', 'Jona', 'Jolay', 'Aogositra', 'Septambra', 'Oktobra', 'Novambra', 'Desambra'];
  const JOURS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const JOURS_MG = ['Alahady', 'Alatsinainy', 'Talata', 'Alarobia', 'Alakamisy', 'Zoma', 'Sabotsy'];
  // Vidéo coupée (début / fin en secondes) : position dans le fichier pour un temps t de lecture
  /* ---------- Formes du cadre des photos et vidéos ----------
   * Chaque forme rend un tracé SVG dans un rectangle 0..w × 0..h (utilisé pour découper la photo, tracer la bordure
   * et dessiner les icônes du studio). « libre » : points posés à la main (c.forme_points, de 0 à 1). */
  const f2 = n => (Math.round(n * 100) / 100).toString();
  function polygone(pts) { return pts.map((p, i) => (i ? 'L' : 'M') + f2(p[0]) + ' ' + f2(p[1])).join('') + 'Z'; }
  function regulier(n, w, h, depart, rayons) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (depart || -90) * Math.PI / 180 + i * 2 * Math.PI / n, r = rayons ? rayons[i % rayons.length] : 1; pts.push([w / 2 + Math.cos(a) * w / 2 * r, h / 2 + Math.sin(a) * h / 2 * r]); }
    return pts;
  }
  // courbe douce fermée qui passe par tous les points (Catmull-Rom → Bézier)
  function lisser(pts) {
    const n = pts.length; if (n < 3) return polygone(pts);
    let d = 'M' + f2(pts[0][0]) + ' ' + f2(pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += 'C' + f2(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f2(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f2(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f2(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f2(p2[0]) + ' ' + f2(p2[1]);
    }
    return d + 'Z';
  }
  // tracé en coordonnées 0..1 → mis à l'échelle w × h
  const unite = (d, w, h) => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (m, x, y) => f2(Number(x) * w) + ' ' + f2(Number(y) * h));
  const FORMES = [
    ['', 'Normale (photo entière)', () => null],
    ['rect', 'Rectangle', (w, h) => `M0 0H${f2(w)}V${f2(h)}H0Z`],
    ['arrondi', 'Coins arrondis', (w, h, c) => { const r = Math.min(w, h) / 2 * clamp(c.arrondi != null && c.arrondi !== '' ? Number(c.arrondi) : 16, 0, 100) / 100; return `M${f2(r)} 0H${f2(w - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(w)} ${f2(r)}V${f2(h - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(w - r)} ${f2(h)}H${f2(r)}A${f2(r)} ${f2(r)} 0 0 1 0 ${f2(h - r)}V${f2(r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} 0Z`; }],
    ['rond', 'Rond / ovale', (w, h) => `M0 ${f2(h / 2)}A${f2(w / 2)} ${f2(h / 2)} 0 1 0 ${f2(w)} ${f2(h / 2)}A${f2(w / 2)} ${f2(h / 2)} 0 1 0 0 ${f2(h / 2)}Z`],
    ['pilule', 'Pilule', (w, h) => { const r = Math.min(w, h) / 2; return w >= h ? `M${f2(r)} 0H${f2(w - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(w - r)} ${f2(h)}H${f2(r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(r)} 0Z` : `M0 ${f2(r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(w)} ${f2(r)}V${f2(h - r)}A${f2(r)} ${f2(r)} 0 0 1 0 ${f2(h - r)}Z`; }],
    ['arche', 'Arche', (w, h) => { const ry = Math.min(w / 2, h / 2); return `M0 ${f2(h)}V${f2(ry)}A${f2(w / 2)} ${f2(ry)} 0 0 1 ${f2(w)} ${f2(ry)}V${f2(h)}Z`; }],
    ['arche-double', 'Double arche', (w, h) => { const ry = Math.min(w / 2, h / 2); return `M0 ${f2(h - ry)}V${f2(ry)}A${f2(w / 2)} ${f2(ry)} 0 0 1 ${f2(w)} ${f2(ry)}V${f2(h - ry)}A${f2(w / 2)} ${f2(ry)} 0 0 1 0 ${f2(h - ry)}Z`; }],
    ['coeur', 'Cœur', (w, h) => unite('M0.5 0.97C0.18 0.74 0 0.54 0 0.31C0 0.13 0.14 0.02 0.29 0.02C0.39 0.02 0.46 0.08 0.5 0.15C0.54 0.08 0.61 0.02 0.71 0.02C0.86 0.02 1 0.13 1 0.31C1 0.54 0.82 0.74 0.5 0.97Z', w, h)],
    ['etoile', 'Étoile', (w, h) => polygone(regulier(10, w, h, -90, [1, 0.46]))],
    ['etoile-douce', 'Étoile douce', (w, h) => lisser(regulier(10, w, h, -90, [1, 0.62]))],
    ['fleur', 'Fleur (festonné)', (w, h) => { const n = 10; let d = ''; const pts = regulier(n, w, h, -90, [0.86]); pts.forEach((p, i) => { const q = pts[(i + 1) % n], a = (-90 + (i + 0.5) * 360 / n) * Math.PI / 180; d += (i ? '' : 'M' + f2(p[0]) + ' ' + f2(p[1])) + 'Q' + f2(w / 2 + Math.cos(a) * w / 2 * 1.12) + ' ' + f2(h / 2 + Math.sin(a) * h / 2 * 1.12) + ' ' + f2(q[0]) + ' ' + f2(q[1]); }); return d + 'Z'; }],
    ['nuage', 'Nuage', (w, h) => lisser([[0.12, 0.62], [0.08, 0.42], [0.22, 0.26], [0.38, 0.12], [0.58, 0.1], [0.74, 0.22], [0.9, 0.3], [0.95, 0.52], [0.88, 0.76], [0.66, 0.88], [0.4, 0.9], [0.2, 0.82]].map(p => [p[0] * w, p[1] * h]))],
    ['goutte', 'Goutte', (w, h) => unite('M0.5 0C0.62 0.2 1 0.45 1 0.68C1 0.86 0.78 1 0.5 1C0.22 1 0 0.86 0 0.68C0 0.45 0.38 0.2 0.5 0Z', w, h)],
    ['feuille', 'Feuille', (w, h) => unite('M0.5 0C0.97 0.24 0.97 0.76 0.5 1C0.03 0.76 0.03 0.24 0.5 0Z', w, h)],
    ['tache', 'Forme organique', (w, h) => lisser([[0.5, 0.02], [0.82, 0.12], [0.98, 0.42], [0.88, 0.78], [0.6, 0.98], [0.26, 0.92], [0.04, 0.66], [0.1, 0.24]].map(p => [p[0] * w, p[1] * h]))],
    ['losange', 'Losange', (w, h) => polygone([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]])],
    ['triangle', 'Triangle', (w, h) => polygone([[w / 2, 0], [w, h], [0, h]])],
    ['pentagone', 'Pentagone', (w, h) => polygone(regulier(5, w, h))],
    ['hexagone', 'Hexagone', (w, h) => polygone(regulier(6, w, h, 0))],
    ['octogone', 'Octogone', (w, h) => polygone(regulier(8, w, h, -22.5))],
    ['coins-coupes', 'Coins coupés', (w, h) => { const k = Math.min(w, h) * 0.16; return polygone([[k, 0], [w - k, 0], [w, k], [w, h - k], [w - k, h], [k, h], [0, h - k], [0, k]]); }],
    ['parallelogramme', 'Parallélogramme', (w, h) => { const k = w * 0.18; return polygone([[k, 0], [w, 0], [w - k, h], [0, h]]); }],
    ['vague', 'Bas en vague', (w, h) => { const a = h * 0.06; return `M0 0H${f2(w)}V${f2(h - a)}C${f2(w * 0.75)} ${f2(h - 3 * a)} ${f2(w * 0.75)} ${f2(h + a)} ${f2(w / 2)} ${f2(h - a)}C${f2(w * 0.25)} ${f2(h - 3 * a)} ${f2(w * 0.25)} ${f2(h + a)} 0 ${f2(h - a)}Z`; }],
    ['libre', 'Forme libre (à dessiner)', (w, h, c) => { const pts = (Array.isArray(c.forme_points) && c.forme_points.length >= 3 ? c.forme_points : [[0.5, 0], [1, 0.35], [0.82, 1], [0.18, 1], [0, 0.35]]).map(p => [clamp(Number(p[0]), 0, 1) * w, clamp(Number(p[1]), 0, 1) * h]); return c.forme_lisse ? lisser(pts) : polygone(pts); }]
  ];
  /* Masque d'une photo / vidéo posée (superposition) : linéaire, miroir, cercle, rectangle, cœur, étoile…
     mq = { type, x, y (centre, % du calque), taille (%), adoucir (0-100), angle (°), inverse } */
  const MASQUES = [['aucun', 'Aucun'], ['lineaire', 'Linéaire'], ['miroir', 'Miroir (bande)'], ['cercle', 'Cercle / ovale'], ['rectangle', 'Rectangle'], ['coeur', 'Cœur'], ['etoile', 'Étoile']];
  function dessinerMasque(m, mq, w, h) {
    m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.shadowBlur = 0; m.shadowColor = 'transparent'; m.clearRect(0, 0, w, h);
    const cx = clamp(Number(mq.x != null ? mq.x : 50), -50, 150) / 100 * w, cy = clamp(Number(mq.y != null ? mq.y : 50), -50, 150) / 100 * h;
    const taille = clamp(Number(mq.taille != null ? mq.taille : 70), 1, 200) / 100;
    const ad = clamp(Number(mq.adoucir != null ? mq.adoucir : 20), 0, 100) / 100 * Math.min(w, h) * 0.3;
    const ang = (Number(mq.angle) || 0) * Math.PI / 180;
    m.fillStyle = '#000';
    if (mq.type === 'lineaire' || mq.type === 'miroir') {
      // normale à la ligne : angle 0 = garder le haut (ligne horizontale)
      const nx = Math.sin(ang), ny = -Math.cos(ang);
      const f = Math.max(1, ad);
      let gr;
      if (mq.type === 'lineaire') {
        gr = m.createLinearGradient(cx - nx * f / 2, cy - ny * f / 2, cx + nx * f / 2, cy + ny * f / 2);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
      } else {
        const demi = taille * h / 2, R = demi + f / 2 + 1;
        gr = m.createLinearGradient(cx - nx * R, cy - ny * R, cx + nx * R, cy + ny * R);
        const a = clamp((R - demi - f / 2) / (2 * R), 0, 0.5), b = clamp((R - Math.max(0, demi - f / 2)) / (2 * R), a, 0.5);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(a, 'rgba(0,0,0,0)'); gr.addColorStop(b, '#000'); gr.addColorStop(1 - b, '#000'); gr.addColorStop(1 - a, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      }
      m.fillStyle = gr; m.fillRect(0, 0, w, h);
    } else {
      const sw = mq.type === 'rectangle' || mq.type === 'cercle' ? taille * w : taille * Math.min(w, h), sh = mq.type === 'rectangle' || mq.type === 'cercle' ? taille * h : sw;
      const id = mq.type === 'cercle' ? 'rond' : mq.type === 'rectangle' ? (Number(mq.coins) ? 'arrondi' : 'rect') : mq.type;
      const d = cheminForme({ forme: id, coins: mq.coins }, sw, sh);
      const chemin = new Path2D(); chemin.addPath(new Path2D(d), new DOMMatrix().translate(cx, cy).rotate(Number(mq.angle) || 0).translate(-sw / 2, -sh / 2));
      if (ad > 0.5) {
        // bords adoucis : on ne garde que l'ombre floue de la forme (fonctionne sur tous les navigateurs)
        const loin = w + h + ad * 4;
        m.save(); m.shadowColor = '#000'; m.shadowBlur = ad; m.shadowOffsetX = loin; m.translate(-loin, 0); m.fill(chemin); m.restore();
      } else m.fill(chemin);
    }
    if (mq.inverse) { m.globalCompositeOperation = 'xor'; m.fillStyle = '#000'; m.fillRect(0, 0, w, h); m.globalCompositeOperation = 'source-over'; }
  }
  // tracé SVG de la forme d'un calque (null = pas de découpe)
  function cheminForme(c, w, h) {
    if (!c || !c.forme) return null;
    const f = FORMES.find(x => x[0] === c.forme) || FORMES.find(x => x[0] === 'arrondi');
    return f[2](w, h, c);
  }
  function graisse(c) { return Number(c.graisse) || (c.gras ? 700 : 400); }
  function tourner(ctx, c) { const r = Number(c.rotation); if (!r) return; const cx = (Number(c.x) || 50) / 100 * W, cy = (Number(c.y) || 50) / 100 * H; ctx.translate(cx, cy); ctx.rotate(r * Math.PI / 180); ctx.translate(-cx, -cy); }
  // Fond d'un plan : vidéo (par défaut), photo, couleur unie / dégradé, ou aucun (transparent)
  function typeFond(f) { f = f || {}; if (f.type === 'couleur' || f.type === 'aucun') return f.type; if (!f.media) return 'defaut'; if (f.type === 'image' || /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(f.media) || /^data:image/.test(f.media)) return 'image'; return 'video'; }
  function fondMedia(p) { const t = typeFond(p && p.fond); return (t === 'video' || t === 'image') ? p.fond.media : null; }
  function rgba(hex, a) { const h = String(hex).replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
  function plage(conf) { const c = conf && conf.coupe; return c && Number(c.fin) > (Number(c.debut) || 0) ? [Number(c.debut) || 0, Number(c.fin)] : null; }
  function positionVideo(conf, t, duree) {
    let x = t * ((conf && conf.vitesse) || 1);
    const pl = plage(conf);
    const deb = pl ? pl[0] : 0, fin = pl ? Math.min(pl[1], duree || pl[1]) : (duree || 1), d = Math.max(0.05, fin - deb);
    x = conf && conf.boucle === false ? Math.min(x, d - 0.04) : x % d;
    return deb + x;
  }
  function dateLisible(iso, langue) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (langue === 'mg') return `${JOURS_MG[wd]} ${d} ${MOIS_MG[m - 1]} ${y}`;
    if (langue === 'fr' || !langue) return `${JOURS_FR[wd]} ${d} ${MOIS_FR[m - 1]} ${y}`;
    try { return new Intl.DateTimeFormat(langue, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); }
    catch (e) { return `${JOURS_FR[wd]} ${d} ${MOIS_FR[m - 1]} ${y}`; }
  }
  function remplacer(texte, vars) {
    if (!texte) return '';
    return String(texte).replace(/\{(\w+)\}/g, (all, k) => (vars && vars[k] != null && vars[k] !== '') ? String(vars[k]) : (k === 'places' ? '' : /^\d+$/.test(k) ? k : all));
  }
  // Texte d'un calque dans la langue affichée (traduction si elle existe, sinon le texte d'origine)
  function texteDe(c, langue) { return (langue && c.trad && c.trad[langue]) || c.texte; }
  function variablesDe(projet, famille, form, langue) {
    const f = (projet && projet.fiche) || {};
    const lang = langue || f.langue || 'fr';
    return {
      famille: famille ? famille.nom : '',
      places: famille ? famille.places : '',
      adultes: form && form.adultes != null ? form.adultes : (famille ? famille.adultes : ''),
      enfants: form && form.enfants != null ? form.enfants : (famille ? famille.enfants : ''),
      titre: f.titre || '',
      date: dateLisible(f.date, lang),
      heure: f.heure || '',
      date_limite: dateLisible(f.date_limite, lang),
      compte_a_rebours: texteCompte(joursAvant(f.date, f.heure), lang)
    };
  }

  /* ---------- Texte : découpe en lignes ---------- */
  function lignes(ctx, texte, largeurPx) {
    const out = [];
    String(texte).split('\n').forEach(par => {
      const mots = par.split(/\s+/).filter(Boolean);
      out.fin = out.fin || [];
      if (!mots.length) { out.push(''); out.fin.push(true); return; }
      let l = mots[0];
      for (let i = 1; i < mots.length; i++) {
        const essai = l + ' ' + mots[i];
        if (ctx.measureText(essai).width > largeurPx) { out.push(l); out.fin.push(false); l = mots[i]; } else l = essai;
      }
      out.push(l); out.fin.push(true);
    });
    out.fin = out.fin || [];
    return out;
  }

  /* ---------- Texte à styles partiels (une seule zone de texte, plusieurs mises en forme) ----------
     c.styles = [{ d, f, police, taille, couleur, gras, italique, casse ('maj' | 'min' | 'normal'), espace (em) }]
     d / f : positions dans c.texte (texte d'origine, avant les variables) */
  function aStyles(c, brut) { return c.type === 'texte' && Array.isArray(c.styles) && c.styles.length > 0 && brut === (c.texte || ''); }
  function morceauxRiches(c, brut, vars) {
    const n = brut.length, sts = c.styles.filter(st => st && Number(st.f) > Number(st.d) && Number(st.d) < n);
    const coupes = new Set([0, n]); sts.forEach(st => { coupes.add(Math.max(0, Number(st.d))); coupes.add(Math.min(n, Number(st.f))); });
    const pts = [...coupes].sort((a, b) => a - b), out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1]; if (b <= a) continue;
      const st = {}; sts.forEach(x => { if (Number(x.d) <= a && Number(x.f) >= b) Object.keys(x).forEach(k => { if (k !== 'd' && k !== 'f' && x[k] != null && x[k] !== '') st[k] = x[k]; }); });
      let t = remplacer(brut.slice(a, b), vars);
      const casse = st.casse || (c.majuscules ? 'maj' : '');
      if (casse === 'maj') t = t.toUpperCase(); else if (casse === 'min') t = t.toLowerCase();
      out.push({ t, st });
    }
    return out;
  }
  function policeRiche(c, st, px) {
    const ita = st.italique != null ? st.italique : c.italique, g = st.gras != null ? (st.gras ? 700 : 400) : graisse(c);
    return `${ita ? 'italic ' : ''}${g} ${px.toFixed(2)}px "${st.police || c.police || 'Cormorant Garamond'}", serif, ${POLICE_EMOJI}`;
  }
  function miseEnPageRiche(ctx, c, morceaux, larg) {
    const base = (Number(c.taille) || 4) / 100 * H, inter = Number(c.interligne) || 1.25;
    const bout = (t, st) => {
      const px = (st.taille != null && st.taille !== '' ? Number(st.taille) : Number(c.taille) || 4) / 100 * H, font = policeRiche(c, st, px), esp = (Number(st.espace) || 0) * px;
      ctx.font = font; return { t, st, px, font, esp, w: ctx.measureText(t).width + esp * [...t].length };
    };
    // jetons : mots (suite de morceaux sans espace), espaces, retours à la ligne
    const jetons = []; let colle = false;
    morceaux.forEach(m => m.t.split(/(\n|[ \t]+)/).forEach(part => {
      if (!part) return;
      if (part === '\n') { jetons.push({ nl: true }); colle = false; }
      else if (/^[ \t]+$/.test(part)) { jetons.push({ esp: bout(' ', m.st), n: part.length }); colle = false; }
      else { const b = bout(part, m.st); if (colle && jetons.length && jetons[jetons.length - 1].bouts) { const j = jetons[jetons.length - 1]; j.bouts.push(b); j.w += b.w; } else jetons.push({ bouts: [b], w: b.w }); colle = true; }
    }));
    const lignesR = [{ items: [], w: 0, fin: false }]; let attente = null;
    jetons.forEach(j => {
      let l = lignesR[lignesR.length - 1];
      if (j.nl) { l.fin = true; lignesR.push({ items: [], w: 0, fin: false }); attente = null; return; }
      if (j.esp) { if (l.items.length) attente = j; return; }
      const we = attente ? attente.esp.w : 0;
      if (l.items.length && l.w + we + j.w > larg) { lignesR.push({ items: [], w: 0, fin: false }); l = lignesR[lignesR.length - 1]; attente = null; }
      if (attente && l.items.length) { l.items.push({ esp: attente.esp, n: attente.n }); l.w += attente.esp.w; }
      attente = null; l.items.push(j); l.w += j.w;
    });
    lignesR[lignesR.length - 1].fin = true;
    let h = 0, n = 0;
    lignesR.forEach(l => {
      let mx = 0; l.items.forEach(it => { if (it.bouts) it.bouts.forEach(b => { mx = Math.max(mx, b.px); n += [...b.t].length; }); else { mx = Math.max(mx, it.esp.px * 0.6); n += it.n; } });
      l.px = mx || base; l.lh = l.px * inter; h += l.lh; n += 1;
    });
    return { lignes: lignesR, h, n, txt: morceaux.map(m => m.t).join('') };
  }
  function dessinerRiche(ctx, c, R, larg, align, montrer) {
    const justifie = align === 'justify';
    let y = -R.h / 2, reste = montrer == null ? Infinity : montrer;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    R.lignes.forEach(l => {
      const base = y + l.lh / 2 + l.px * 0.33; y += l.lh;
      const nEsp = l.items.filter(it => it.esp).length;
      const extra = justifie && !l.fin && nEsp ? (larg - l.w) / nEsp : 0;
      let x = align === 'right' ? larg / 2 - l.w : align === 'left' || justifie ? -larg / 2 : -l.w / 2;
      l.items.forEach(it => {
        if (it.esp) { x += it.esp.w + extra; reste -= it.n; return; }
        it.bouts.forEach(b => {
          if (reste <= 0) { x += b.w; return; }
          const chars = [...b.t], vis = chars.slice(0, Math.max(0, Math.min(chars.length, reste))); reste -= chars.length;
          ctx.font = b.font; ctx.fillStyle = b.st.couleur || c.couleur || '#7a1f2b';
          const ecrire = (t, px) => { if (c.contour) ctx.strokeText(t, px, base); ctx.fillText(t, px, base); };
          if (c.contour) { ctx.lineWidth = Number(c.contour_epaisseur) || b.px * 0.06; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeStyle = c.contour; }
          if (b.esp) { let px = x; vis.forEach(ch => { ecrire(ch, px); px += ctx.measureText(ch).width + b.esp; }); }
          else ecrire(vis.join(''), x);
          x += b.w;
        });
      });
      reste -= 1;
    });
  }

  /* ---------- Moteur ---------- */
  class Moteur {
    constructor(racine, opts) {
      opts = opts || {};
      this.racine = racine;
      this.base = opts.base || '';
      this.mode = opts.mode || 'invitation';      // 'invitation' | 'edition' | 'rendu'
      this.resolveur = opts.resolveur || null;     // async (src) => url
      this.onAction = opts.onAction || null;
      this.maxGeneral = Number(opts.maxGeneral) || 0;   // lien général : nombre de personnes maximum par réponse (réglé par l'organisateur)
      this.onFin = opts.onFin || function () {};
      this.onTemps = opts.onTemps || function () {};
      this.famille = opts.famille || null;
      this.form = { adultes: null, enfants: null, places_transport: 1, quartier: '' };
      this.bbox = {};
      this.medias = {};
      this.urls = {};
      this.projet = null;
      this.seq = [];     // indices de plans joués
      this.pos = 0;      // position dans la séquence
      this.t = 0;        // temps dans le plan courant
      this.lecture = false;
      this.planFixe = null; // en édition : plan affiché
      this.masquerHTML = false;

      racine.classList.add('mt-racine');
      this.canvas = document.createElement('canvas');
      this.canvas.width = W; this.canvas.height = H;
      this.canvas.className = 'mt-canvas';
      this.ctx = this.canvas.getContext('2d');
      this.calqueHTML = document.createElement('div');
      this.calqueHTML.className = 'mt-html';
      racine.appendChild(this.canvas);
      racine.appendChild(this.calqueHTML);
      injecterStyle();
      this._boucle = this._boucle.bind(this);
      this._dernier = performance.now();
      this._raf = requestAnimationFrame(this._boucle);
    }

    // Change la langue affichée (null = langue principale) ; tout se redessine tout de suite
    changerLangue(code) { this.langue = code && this.projet && this.projet.fiche && code !== this.projet.fiche.langue ? code : null; this._construireHTML(); }
    detruire() { cancelAnimationFrame(this._raf); Object.values(this.medias).forEach(m => { if (m.pause) m.pause(); }); this.racine.innerHTML = ''; }

    async setProjet(projet) {
      this.projet = projet;
      this._miseEnPage = projet && projet.mise_en_page === false;
      if (this.famille && this.form.adultes == null) {
        const fa = this.famille, pa = fa.prevus_adultes != null && fa.prevus_adultes !== '' ? Number(fa.prevus_adultes) : null, pe = fa.prevus_enfants != null && fa.prevus_enfants !== '' ? Number(fa.prevus_enfants) : null;
        this.form.adultes = Number(fa.adultes) || (pa != null ? pa : Number(fa.places) || 1);
        this.form.enfants = Number(fa.enfants) || (pe != null ? pe : 0);
      }
      await this.precharger();
      if (this._miseEnPage) {   // première ouverture : textes empilés avec les vraies polices
        (projet.plans || []).forEach(p => { if (p.role !== 'confirmation') this.empilerTextes(p, 3); });
        projet.mise_en_page = true;
      }
    }

    async url(src) {
      if (!src) return null;
      if (this.urls[src]) return this.urls[src];
      let u = src;
      if (this.resolveur) u = await this.resolveur(src);
      else if (!/^(https?:|blob:|data:)/.test(src)) u = this.base + src;
      this.urls[src] = u;
      return u;
    }

    async media(src, type) {
      if (!src) return null;
      if (this.medias[src]) return this.medias[src];
      const u = await this.url(src);
      if (!u) return null;
      let el;
      if (type === 'image' || /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(src)) {
        el = new Image(); el.decoding = 'async';
        if (location.protocol !== 'file:' && /^https?:/.test(new URL(u, location.href).href) && new URL(u, location.href).origin !== location.origin) el.crossOrigin = 'anonymous';
        el.src = u;
      } else {
        el = document.createElement('video');
        el.muted = true; el.playsInline = true; el.loop = true;
        // invitation (téléphone des invités) : seules les vidéos du début se téléchargent tout de suite, les autres au fur et à mesure
        el.preload = this.mode === 'invitation' && this._prioritaires && !this._prioritaires.has(src) ? 'metadata' : 'auto';
        el.setAttribute('playsinline', ''); el.setAttribute('muted', '');
        if (location.protocol !== 'file:' && /^https?:/.test(new URL(u, location.href).href)) el.crossOrigin = 'anonymous';
        el.src = u;
      }
      this.medias[src] = el;
      return el;
    }

    // médias des 2 premiers plans de l'invitation (le reste se charge pendant que l'invité regarde)
    _mediasDesPlans(indices) {
      const l = new Set();
      indices.forEach(i => { const p = (this.projet.plans || [])[i]; if (!p) return; if (p.fond && p.fond.media && p.fond.type !== 'couleur' && p.fond.type !== 'aucun') l.add(p.fond.media); (p.calques || []).forEach(c => { if ((c.type === 'image' || c.type === 'video') && c.media) l.add(c.media); }); });
      return l;
    }
    _prechargerSuite() {
      if (this.mode !== 'invitation' || !this.seq || !this.seq.length) return;
      this._mediasDesPlans(this.seq.slice(this.pos, this.pos + 3)).forEach(k => { const el = this.medias[k]; if (el && el.tagName === 'VIDEO' && el.preload !== 'auto') { el.preload = 'auto'; if (el.paused && el.readyState < 2) { try { el.load(); } catch (e) {} } } });
    }
    async precharger() {
      if (!this.projet) return;
      if (this.mode === 'invitation') this._prioritaires = this._mediasDesPlans(this.plansInvitation().slice(0, 2));
      const polices = new Set();
      const promesses = [];
      (this.projet.plans || []).forEach(p => {
        if (p.fond && p.fond.media && p.fond.type !== 'couleur' && p.fond.type !== 'aucun') promesses.push(this.media(p.fond.media, p.fond.type === 'image' ? 'image' : 'video'));
        (p.calques || []).forEach(c => {
          if (c.police) polices.add(c.police);
          if (Array.isArray(c.styles)) c.styles.forEach(st => { if (st && st.police) polices.add(st.police); });
          if ((c.type === 'image' || c.type === 'video') && c.media) promesses.push(this.media(c.media, c.type));
        });
      });
      const els = await Promise.all(promesses);
      // les photos doivent être vraiment chargées (sinon elles manquent dans le film) ; sur l'invitation, seulement celles du début
      const attendre = this.mode === 'invitation' && this._prioritaires ? els.filter(e => e && e.tagName === 'IMG' && [...this._prioritaires].some(k => this.medias[k] === e)) : els;
      await Promise.all(attendre.filter(e => e && e.tagName === 'IMG' && !e.complete).map(e => new Promise(ok => { e.addEventListener('load', ok, { once: true }); e.addEventListener('error', ok, { once: true }); setTimeout(ok, 15000); })));
      await chargerPolices([...polices]);
      await Promise.all((this.projet.polices_perso || []).filter(x => x && x.nom && x.src).map(async x => chargerPolicePerso(x.nom, await this.url(x.src))));
      if (document.fonts && document.fonts.load) {
        await Promise.all([...polices].map(p => document.fonts.load(`40px "${p}"`).catch(() => null)));
      }
    }

    /* ----- Séquences ----- */
    // Film à télécharger : tous les plans dans l'ordre de l'invitation, confirmation comprise
    plansFilmComplet() { return this.plansInvitation(); }
    plansFilm() { return (this.projet.plans || []).map((p, i) => i).filter(i => this.projet.plans[i].role !== 'confirmation'); }
    plansInvitation() {
      const pl = this.projet.plans || [];
      const film = pl.map((p, i) => i).filter(i => pl[i].role === 'ouverture' || pl[i].role === 'intermediaire');
      const conf = pl.map((p, i) => i).filter(i => pl[i].role === 'confirmation');
      const merci = pl.map((p, i) => i).filter(i => pl[i].role === 'remerciement');
      return film.concat(conf, merci);
    }

    jouer(seq, depuis) {
      this.planFixe = null;
      this.seq = seq;
      this.pos = depuis || 0;
      this.t = 0;
      this.lecture = true;
      this._entrerPlan();
    }
    pause() { this.lecture = false; Object.values(this.medias).forEach(m => m.pause && m.pause()); }
    reprendre() { this.lecture = true; const p = this.planCourant(); if (p) this._lancerVideos(p, false); }

    afficherPlan(index, t) {       // édition : plan fixe, temps choisi
      this.lecture = false;
      this.seq = [index]; this.pos = 0;
      this.planFixe = index;
      this.t = t || 0;
      const p = this.planCourant();
      if (p) this._caler(p, this.t);
      this._construireHTML();
    }
    jouerPlan(index) { this.jouer([index], 0); this.planFixe = index; }

    planCourant() { return this.projet && this.projet.plans ? this.projet.plans[this.seq[this.pos]] : null; }
    plansuivant() { return this.projet && this.projet.plans ? this.projet.plans[this.seq[this.pos + 1]] : null; }

    allerA(pos) { if (pos < 0 || pos >= this.seq.length) return; this.pos = pos; this.t = 0; this.lecture = true; this._entrerPlan(); }
    // se placer à l'instant t du plan pos (avancer / reculer), en gardant la lecture ou la pause
    chercher(pos, t) {
      if (!this.seq || pos < 0 || pos >= this.seq.length) return;
      const enLecture = this.lecture, change = pos !== this.pos;
      this.pos = pos; this.t = Math.max(0, t || 0);
      const p = this.planCourant(); if (!p) return;
      if (change) { this.lecture = false; this._entrerPlan(); }
      this._caler(p, this.t);
      this.lecture = enLecture;
      if (enLecture) this._lancerVideos(p, false);
      this._construireHTML();
    }
    suivant() { if (this.pos < this.seq.length - 1) this.allerA(this.pos + 1); }
    precedent() { if (this.pos > 0) this.allerA(this.pos - 1); }
    // Aller au plan de remerciement (après « Je confirme » / « Je ne pourrai pas venir »)
    allerRemerciement() {
      const pl = this.projet.plans;
      let i = this.seq.findIndex(k => pl[k].role === 'remerciement');
      if (i < 0) { const m = pl.findIndex(p => p.role === 'remerciement'); if (m < 0) return; this.seq = this.seq.concat(m); i = this.seq.length - 1; }
      this.planFixe = null; this.allerA(i);
    }
    passerFilm() {
      const pl = this.projet.plans;
      const i = this.seq.findIndex(k => pl[k].role === 'confirmation' || pl[k].role === 'remerciement');
      if (i >= 0) this.allerA(i);
    }

    _entrerPlan() {
      const p = this.planCourant();
      if (!p) return;
      const avant = this.projet.plans[this.seq[this.pos - 1]];
      const memeFond = avant && fondMedia(avant) && fondMedia(p) && avant.fond.media === p.fond.media;
      this._lancerVideos(p, !memeFond);
      this._prechargerSuite();
      this._construireHTML();
    }

    _lancerVideos(p, reset) {
      const els = [];
      if (fondMedia(p)) els.push([this.medias[p.fond.media], p.fond]);
      (p.calques || []).forEach(c => { if (c.type === 'video' && c.media) els.push([this.medias[c.media], c]); });
      els.forEach(([v, conf]) => {
        if (!v || v.tagName !== 'VIDEO') return;
        const pl = plage(conf);
        v.loop = conf.boucle !== false && !pl;      // vidéo coupée : la boucle est gérée par le moteur (retour au début de la coupe)
        v._plage = pl; v._boucle = conf.boucle !== false;
        v.playbackRate = conf.vitesse || 1;
        if (reset) { try { v.currentTime = pl ? pl[0] : 0; } catch (e) {} }
        if (this.lecture) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
      });
    }

    _caler(p, t) {   // édition : mettre les vidéos à l'instant t (pause)
      const caler = (v, conf) => {
        if (!v || v.tagName !== 'VIDEO') return;
        v.pause();
        const go = () => { try { v.currentTime = positionVideo(conf, t, v.duration || 1); } catch (e) {} };
        if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
      };
      if (fondMedia(p)) caler(this.medias[p.fond.media], p.fond);
      (p.calques || []).forEach(c => { if (c.type === 'video' && c.media) caler(this.medias[c.media], c); });
    }

    _boucle(now) {
      const dt = Math.min(0.35, (now - this._dernier) / 1000);   // l'animation suit l'horloge même si l'appareil est lent (la musique reste calée)
      this._dernier = now;
      if (this.projet) {
        const p = this.planCourant();
        if (p && this.lecture) {
          this.t += dt;
          // vidéos coupées : on revient au début de la coupe (ou on s'arrête) à la fin de la coupe
          Object.values(this.medias).forEach(v => { if (v && v._plage && !v.paused && v.currentTime >= v._plage[1] - 0.03) { if (v._boucle) { try { v.currentTime = v._plage[0]; } catch (e) {} } else v.pause(); } });
          const duree = Number(p.duree) || (this.enFilm ? (p.role === 'confirmation' ? 7 : 4) : 0);
          if (duree > 0 && this.t >= duree) {
            if (this.pos < this.seq.length - 1) { this.pos++; this.t = 0; this._entrerPlan(); }
            else if (this.planFixe != null) { this.t = 0; this._entrerPlan(); }
            else { this.t = duree; this.lecture = false; this.onFin(); }
          }
          this.onTemps(this.t, this.pos);
        }
        this.dessiner();
        if (this._compteurTick === undefined || now - this._compteurTick > 500) { this._compteurTick = now; this._majTextesHTML(); }
      }
      this._raf = requestAnimationFrame(this._boucle);
    }

    /* ----- Dessin ----- */
    dessiner() {
      const ctx = this.ctx;
      const p = this.planCourant();
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (!p) { ctx.fillStyle = '#f4ede2'; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
      const tr = p.transition || {};
      const dTr = Number(tr.duree) || (tr.type && tr.type !== 'aucune' ? 0.8 : 0);
      const avant = this.projet.plans[this.seq[this.pos - 1]];
      if (avant && dTr > 0 && this.t < dTr && tr.type && tr.type !== 'aucune' && this.planFixe == null) {
        const q = ease(this.t / dTr);
        // le plan qui part reste figé sur son dernier instant (ses textes ne disparaissent pas d'un coup)
        const tAvant = Math.max(0, (Number(avant.duree) || 0) - 0.02);
        const dessinerAvant = (al) => this._dessinerPlan(avant, tAvant, al == null ? 1 : al, false);
        const dessinerNouveau = (al) => this._dessinerPlan(p, this.t, al == null ? 1 : al, true);
        const T = tr.type;
        if (T === 'fondu-blanc' || T === 'fondu-noir') {
          dessinerAvant();
          ctx.globalAlpha = q < 0.5 ? q * 2 : (1 - q) * 2;
          ctx.fillStyle = T === 'fondu-blanc' ? '#fff' : '#000';
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = 1;
          if (q >= 0.5) dessinerNouveau((q - 0.5) * 2);
        } else if (T === 'glissement' || T === 'glissement-haut') {
          ctx.save(); if (T === 'glissement') ctx.translate(-W * q, 0); else ctx.translate(0, -H * q); dessinerAvant(); ctx.restore();
          ctx.save(); if (T === 'glissement') ctx.translate(W * (1 - q), 0); else ctx.translate(0, H * (1 - q)); dessinerNouveau(); ctx.restore();
        } else if (T === 'zoom') {
          ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1 + 0.25 * q, 1 + 0.25 * q); ctx.translate(-W / 2, -H / 2); dessinerAvant(1); ctx.restore();
          ctx.save(); ctx.translate(W / 2, H / 2); const z = 0.85 + 0.15 * q; ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); dessinerNouveau(q); ctx.restore();
        } else if (T === 'flou') {
          ctx.save(); ctx.filter = `blur(${(q * 18).toFixed(1)}px)`; dessinerAvant(); ctx.restore();
          ctx.save(); ctx.filter = `blur(${((1 - q) * 18).toFixed(1)}px)`; dessinerNouveau(q); ctx.restore(); ctx.filter = 'none';
        } else if (T === 'volet') {
          dessinerAvant();
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * q, H); ctx.clip(); dessinerNouveau(); ctx.restore();
        } else if (T === 'cercle') {
          dessinerAvant();
          ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * q, 0, Math.PI * 2); ctx.clip(); dessinerNouveau(); ctx.restore();
        } else if (T === 'rideau') {
          dessinerAvant();
          ctx.save(); ctx.beginPath(); ctx.rect(W / 2 * (1 - q), 0, W * q, H); ctx.clip(); dessinerNouveau(); ctx.restore();
        } else {
          dessinerAvant(); dessinerNouveau(q);
        }
      } else {
        this._dessinerPlan(p, this.t, 1, true);
      }
      ctx.restore();
      if (this.filigrane) this._dessinerFiligrane(this.filigrane);
    }

    // Version de démonstration : mention répétée en travers de l'image
    _dessinerFiligrane(texte) {
      const ctx = this.ctx;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6);
      ctx.font = '700 70px Inter, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let y = -H; y <= H; y += 230) for (let x = -W; x <= W; x += 420) { const dx = (Math.round(y / 230) % 2) * 210; ctx.strokeText(texte, x + dx, y); ctx.fillText(texte, x + dx, y); }
      ctx.restore();
    }

    _dessinerImage(el, x, y, w, h, cover, rec) {
      const ctx = this.ctx;
      let src = el;
      const iw0 = el.videoWidth || el.naturalWidth, ih0 = el.videoHeight || el.naturalHeight;
      const pret = iw0 && ih0 && !(el.tagName === 'VIDEO' && el.readyState < 2) && !(el.tagName === 'IMG' && !el.complete);
      if (!pret) {
        // vidéo pas encore prête (chargement, saut, boucle) : on garde sa dernière image au lieu d'un trou
        if (!el._cache) return false;
        src = el._cache;
      } else if (el.tagName === 'VIDEO') {
        el._nCache = (el._nCache || 0) + 1;
        if (!el._cache || el._nCache % 6 === 0) {
          try {
            const k = Math.min(1, 720 / Math.max(iw0, ih0));
            if (!el._cache) { el._cache = document.createElement('canvas'); }
            if (el._cache.width !== Math.round(iw0 * k)) { el._cache.width = Math.round(iw0 * k); el._cache.height = Math.round(ih0 * k); }
            el._cache.getContext('2d').drawImage(el, 0, 0, el._cache.width, el._cache.height);
          } catch (e) {}
        }
      }
      const iw = src === el ? iw0 : src.width, ih = src === el ? ih0 : src.height;
      // recadrage (rogner) : partie de l'image gardée, en fractions de la largeur et de la hauteur
      let sx = 0, sy = 0, sw = iw, sh = ih;
      if (rec && Number(rec.w) > 0 && Number(rec.h) > 0) {
        sx = clamp(Number(rec.x) || 0, 0, 0.99) * iw; sy = clamp(Number(rec.y) || 0, 0, 0.99) * ih;
        sw = Math.max(1, Math.min(iw - sx, Number(rec.w) * iw)); sh = Math.max(1, Math.min(ih - sy, Number(rec.h) * ih));
      }
      const r = cover ? Math.max(w / sw, h / sh) : Math.min(w / sw, h / sh);
      if (cover) {
        // remplir le cadre : on prend le centre de la partie gardée
        const cw = w / r, ch = h / r;
        ctx.drawImage(src, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, x, y, w, h);
      } else {
        const dw = sw * r, dh = sh * r;
        ctx.drawImage(src, sx, sy, sw, sh, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      }
      return true;
    }

    _dessinerPlan(p, t, alpha, mesurer) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = alpha;
      const f = p.fond || {};
      const typeF = typeFond(f);
      const v = typeF === 'video' || typeF === 'image' ? this.medias[f.media] : null;
      if (typeF === 'aucun') {
        // sans fond : transparent (aperçu en damier, vidéo WebM transparente) ; dans un MP4 on met une couleur unie
        if (this.fondOpaque) { ctx.fillStyle = this.fondOpaque; ctx.fillRect(0, 0, W, H); }
      } else if (typeF === 'couleur') {
        const c1 = f.couleur || '#f4ede2';
        if (f.couleur2) {
          const a = (Number(f.angle) || 180) * Math.PI / 180, dx = Math.sin(a) * H / 2, dy = -Math.cos(a) * H / 2;
          const g = f.degrade === 'radial' ? ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2) : ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
          g.addColorStop(0, c1); g.addColorStop(1, f.couleur2); ctx.fillStyle = g;
        } else ctx.fillStyle = c1;
        ctx.fillRect(0, 0, W, H);
      } else if (v) {
        ctx.fillStyle = '#f4ede2'; ctx.fillRect(0, 0, W, H);
        if (f.flou) ctx.filter = `blur(${f.flou}px)`;
        this._dessinerImage(v, 0, 0, W, H, true, f.recadrage);
        ctx.filter = 'none';
      } else { ctx.fillStyle = '#f4ede2'; ctx.fillRect(0, 0, W, H); }
      if (f.assombrir) { ctx.fillStyle = `rgba(0,0,0,${clamp(f.assombrir, 0, 0.9)})`; ctx.fillRect(0, 0, W, H); }
      if (f.eclaircir) { ctx.fillStyle = `rgba(255,255,255,${clamp(f.eclaircir, 0, 0.9)})`; ctx.fillRect(0, 0, W, H); }
      const vars = variablesDe(this.projet, this.famille, this.form, this.langue);
      (p.calques || []).forEach(c => {
        if (c.masque || (c.condition === 'famille' && !this.famille) || (c.condition === 'general' && this.famille)) { if (mesurer) delete this.bbox[c.id]; return; }
        if (c._edition && c.type === 'texte' && this.mode === 'edition' && !this.boutonsDessines) return;   // en cours d'écriture dans l'éditeur : garder le cadre, ne pas dessiner
        if (TYPES_HTML.includes(c.type)) { if (mesurer) this._bboxHTML(c); if (this.boutonsDessines) this._dessinerBouton(c, t, p, vars, alpha); return; }
        this._dessinerCalque(c, t, p, vars, alpha, mesurer);
      });
      ctx.restore();
    }

    // Film : les boutons (HTML dans l'invitation) sont dessinés comme des images, sauf ceux de navigation
    _dessinerBouton(c, t, p, vars, alphaPlan) {
      if (c.type === 'compteur') return this._dessinerCompteur(c, t, vars, alphaPlan);
      if (c.type === 'champ') return this._dessinerChamp(c, t, vars, alphaPlan);
      if (c.type !== 'bouton') return;
      const deb = Number(c.debut) || 0; if (t < deb) return;
      const ctx = this.ctx, fs = (Number(c.taille) || 2.4) / 100 * H, larg = (Number(c.largeur) || 60) / 100 * W, haut = fs * 2.3 * (Number(c.b_hauteur) || 1);
      const x = (Number(c.x) || 50) / 100 * W - larg / 2, y = (Number(c.y) || 50) / 100 * H - haut / 2;
      const coul = c.couleur || '#7a1f2b', style = c.style || 'plein';
      const rayon = { arrondi: fs * 0.6, carre: 0 }[c.b_forme] != null ? { arrondi: fs * 0.6, carre: 0 }[c.b_forme] : haut / 2;
      ctx.save(); ctx.globalAlpha = alphaPlan * clamp((t - deb) / 0.6, 0, 1); tourner(ctx, c);
      if (style !== 'lien') {
        arrondi(ctx, x, y, larg, haut, rayon);
        if (c.b_ombre) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = fs * 0.8; ctx.shadowOffsetY = fs * 0.25; ctx.fillStyle = c.b_fond || (style === 'plein' ? coul : 'rgba(255,255,255,.85)'); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = c.b_fond || (style === 'plein' ? coul : 'rgba(255,255,255,.85)'); ctx.fill();
        const ep = c.b_bord_ep != null && c.b_bord_ep !== '' ? Number(c.b_bord_ep) : 3;
        if (ep > 0) { ctx.lineWidth = ep; ctx.strokeStyle = c.b_bord || coul; ctx.stroke(); }
      }
      ctx.fillStyle = c.b_texte || (style === 'plein' ? '#fff' : coul); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `${c.graisse || 600} ${fs.toFixed(1)}px "${c.police || 'Cormorant Garamond'}", Georgia, serif, ${POLICE_EMOJI}`;
      const libelle = remplacer(texteDe(c, this.langue), vars);
      if (c.b_icone === 'gmaps' && imgMaps && imgMaps.complete) {
        const ti = fs * 1.25, tw = Math.min(ctx.measureText(libelle).width, larg - fs - ti), x0 = x + larg / 2 - (ti + fs * 0.35 + tw) / 2;
        ctx.drawImage(imgMaps, x0, y + haut / 2 - ti / 2, ti, ti);
        ctx.textAlign = 'left'; ctx.fillText(libelle, x0 + ti + fs * 0.35, y + haut / 2, larg - fs - ti);
      } else {
        // le texte garde sa taille : s'il est trop long pour la largeur, il passe à la ligne (jamais écrasé)
        const ls = lignes(ctx, (c.b_icone ? c.b_icone + ' ' : '') + libelle, Math.max(fs, larg - fs)), lh = fs * 1.15;
        ls.forEach((l, k) => ctx.fillText(l, x + larg / 2, y + haut / 2 + (k - (ls.length - 1) / 2) * lh));
      }
      ctx.restore();
    }

    _dessinerChamp(c, t, vars, alphaPlan) {
      const deb = Number(c.debut) || 0; if (t < deb) return;
      const ctx = this.ctx, fs = (Number(c.taille) || 2.3) / 100 * H, larg = (Number(c.largeur) || 66) / 100 * W, haut = fs * 2.3 * (Number(c.b_hauteur) || 1);
      const x = (Number(c.x) || 50) / 100 * W - larg / 2, y = (Number(c.y) || 50) / 100 * H - haut / 2, coul = c.couleur || '#7a1f2b';
      ctx.save(); ctx.globalAlpha = alphaPlan * clamp((t - deb) / 0.6, 0, 1); tourner(ctx, c);
      arrondi(ctx, x, y, larg, haut, fs * 0.7); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = coul; ctx.globalAlpha *= 0.8; ctx.stroke();
      ctx.fillStyle = '#8a7a7a'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `400 ${fs.toFixed(1)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(remplacer(texteDe(c, this.langue), vars) || 'Écrire ici', x + fs * 0.7, y + haut / 2, larg - fs * 1.4);
      ctx.restore();
    }

    _dessinerCompteur(c, t, vars, alphaPlan) {
      const deb = Number(c.debut) || 0; if (t < deb) return;
      const ctx = this.ctx, fs = (Number(c.taille) || 2.3) / 100 * H, larg = (Number(c.largeur) || 66) / 100 * W, haut = fs * 2.4 * (Number(c.b_hauteur) || 1);
      const x = (Number(c.x) || 50) / 100 * W - larg / 2, y = (Number(c.y) || 50) / 100 * H - haut / 2, coul = c.couleur || '#7a1f2b';
      ctx.save(); ctx.globalAlpha = alphaPlan * clamp((t - deb) / 0.6, 0, 1); tourner(ctx, c);
      arrondi(ctx, x, y, larg, haut, fs * 0.9); ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = coul; ctx.globalAlpha *= 0.9; ctx.stroke();
      ctx.fillStyle = coul; ctx.textBaseline = 'middle'; ctx.font = `600 ${fs.toFixed(1)}px "Cormorant Garamond", Georgia, serif`;
      const r = fs * 0.75, cxP = x + larg - fs * 1.2, cxM = cxP - fs * 3.2, cy = y + haut / 2;
      // libellé à sa taille : à la ligne s'il manque de place (jamais écrasé)
      ctx.textAlign = 'left';
      { const ls = lignes(ctx, remplacer(texteDe(c, this.langue), vars), Math.max(fs, cxM - r - fs * 0.4 - (x + fs * 0.7))), lh = fs * 1.1;
        ls.forEach((l, k) => ctx.fillText(l, x + fs * 0.7, cy + (k - (ls.length - 1) / 2) * lh)); }
      [[cxM, '−'], [cxP, '+']].forEach(([cx, sgn]) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = coul; ctx.textAlign = 'center'; ctx.fillText(sgn, cx, cy); });
      ctx.textAlign = 'center'; ctx.fillText(String(c.defaut != null ? c.defaut : (c.champ === 'enfants' ? 0 : 1)), (cxM + cxP) / 2, cy);
      ctx.restore();
    }

    _bboxHTML(c) {
      const larg = Number(c.largeur) || 60, haut = Number(c.hauteur) || (c.type === 'compteur' ? 6 : 6);
      this.bbox[c.id] = { x: c.x - larg / 2, y: c.y - haut / 2, w: larg, h: haut };
    }

    _etat(c, t, p) {
      const deb = Number(c.debut) || 0;
      const dureePlan = Number(p.duree) || 0;
      let fin = c.fin != null && c.fin !== '' ? Number(c.fin) : 0;
      if (!fin || (dureePlan && fin > dureePlan)) fin = dureePlan || 1e9;
      const edition = this.mode === 'edition' && !this.lecture;
      if (!edition && (t < deb || t > fin)) return null;
      const entree = c.animation || 'fondu';
      const sortie = c.sortie || 'aucune';
      const nbMots = String(texteDe(c, this.langue) || '').split(/\s+/).length;
      const dE = Number(c.duree_animation) || (entree === 'ecriture' ? clamp(String(texteDe(c, this.langue) || '').length * 0.05, 0.8, 2.5) : entree === 'mot-par-mot' ? clamp(nbMots * 0.22, 0.8, 3) : 0.9);
      const dS = Number(c.duree_sortie) || 0.6;
      let brutE = edition && t < deb ? 1 : clamp((t - deb) / dE, 0, 1);
      if (entree === 'aucune') brutE = 1;
      // sortie : se termine à « fin » (ou à la fin du plan)
      let brutS = 1;
      if (!edition && sortie !== 'aucune' && fin < 1e8) brutS = clamp((fin - t) / dS, 0, 1);
      else if (!edition && sortie === 'aucune' && dureePlan && fin < dureePlan) brutS = clamp((fin - t) / 0.3, 0, 1);
      return { entree, sortie, brutE, pE: entree === 'rebond' ? rebond(brutE) : ease(brutE), brutS, pS: ease(brutS) };
    }

    // Transformation d'un effet : q = 0 (invisible / hors champ) → 1 (en place)
    _effet(nom, q, brut, r) {
      if (nom === 'aucune') return;
      if (nom === 'ecriture' || nom === 'mot-par-mot') { r.a *= Math.min(1, brut * 6 + 0.001); return; }
      r.a *= nom === 'rebond' ? Math.min(1, brut * 3) : q;
      if (nom === 'fondu-montee') r.dy += (1 - q) * 0.035 * H;
      if (nom === 'fondu-descente') r.dy -= (1 - q) * 0.035 * H;
      if (nom === 'zoom') r.sc *= 0.8 + 0.2 * q;
      if (nom === 'zoom-arriere') r.sc *= 1.35 - 0.35 * q;
      if (nom === 'rebond') r.sc *= Math.max(0.01, q);
      if (nom === 'flou') r.flou += (1 - q) * 14;
      if (nom === 'glissement-gauche') r.dx -= (1 - q) * 0.3 * W;
      if (nom === 'glissement-droite') r.dx += (1 - q) * 0.3 * W;
    }

    _dessinerCalque(c, t, p, vars, alphaPlan, mesurer) {
      const e = this._etat(c, t, p);
      if (!e) { if (mesurer) delete this.bbox[c.id]; return; }
      const ctx = this.ctx;
      const cx = (Number(c.x) || 50) / 100 * W, cy = (Number(c.y) || 50) / 100 * H;
      const larg = (Number(c.largeur) || 80) / 100 * W;
      ctx.save();
      if (c.fusion && c.fusion !== 'normal') ctx.globalCompositeOperation = c.fusion;   // superposition (mode de fusion)
      const r = { a: (c.opacite != null && c.opacite !== '' ? Number(c.opacite) : 1) * alphaPlan, dx: 0, dy: 0, sc: 1, flou: 0 };
      this._effet(e.entree, e.pE, e.brutE, r);
      if (e.brutS < 1) this._effet(e.sortie === 'aucune' ? 'fondu' : e.sortie, e.pS, e.brutS, r);
      let a = r.a, dx = r.dx, dy = r.dy, sc = r.sc;
      if (r.flou > 0.3) ctx.filter = `blur(${r.flou.toFixed(1)}px)`;
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.translate(cx + dx, cy + dy);
      if (Number(c.rotation)) ctx.rotate(Number(c.rotation) * Math.PI / 180);
      if (sc !== 1) ctx.scale(sc, sc);
      if (c.miroir_h || c.miroir_v) ctx.scale(c.miroir_h ? -1 : 1, c.miroir_v ? -1 : 1);   // miroir (outil ⇋)

      if (c.type === 'texte') {
        let taille = (Number(c.taille) || 4) / 100 * H;
        const police = c.police || 'Cormorant Garamond';
        ctx.font = `${c.italique ? 'italic ' : ''}${graisse(c)} ${taille}px "${police}", serif, ${POLICE_EMOJI}`;
        ctx.textBaseline = 'middle';
        const align = c.align || 'center', justifie = align === 'justify';
        ctx.textAlign = justifie ? 'left' : align;
        const brut = texteDe(c, this.langue);
        if (brut && brut.indexOf('{compte_a_rebours}') >= 0) vars = Object.assign({}, vars, { compte_a_rebours: compteDe(c, this.projet, this.langue || (this.projet.fiche || {}).langue || 'fr') });
        let txt = remplacer(brut, vars);
        if (c.majuscules) txt = txt.toUpperCase();
        // texte remplacé (film pour tout le monde) : il garde le nombre de lignes d'origine, quitte à être un peu plus petit
        if (c.lignes_max && !aStyles(c, brut)) { let k = 0; while (k++ < 25 && lignes(ctx, txt, larg).length > Number(c.lignes_max)) { taille *= 0.94; ctx.font = `${c.italique ? 'italic ' : ''}${graisse(c)} ${taille}px "${police}", serif, ${POLICE_EMOJI}`; } }
        // animation du compte à rebours : rythmée par les secondes de l'horloge
        let vagueCompte = 0;
        const animCompte = c.compte_anim || 'pulsation';   // animé par défaut ; « aucune » pour un compteur fixe
        if (animCompte !== 'aucune' && brut && brut.indexOf('{compte_a_rebours}') >= 0) {
          const ph = (Date.now() % 1000) / 1000, k = Number(c.compte_anim_force) || 1;
          if (animCompte === 'pulsation') { const z = 1 + 0.06 * k * Math.pow(1 - ph, 3); ctx.scale(z, z); }
          else if (animCompte === 'battement') { const b = (ph < 0.15 ? Math.sin(ph / 0.15 * Math.PI) : 0) + (ph > 0.25 && ph < 0.4 ? 0.7 * Math.sin((ph - 0.25) / 0.15 * Math.PI) : 0); const z = 1 + 0.07 * k * b; ctx.scale(z, z); }
          else if (animCompte === 'rebond') ctx.translate(0, -Math.abs(Math.sin(ph * Math.PI)) * Math.pow(1 - ph, 1.5) * taille * 0.35 * k);
          else if (animCompte === 'clignote') ctx.globalAlpha *= 1 - 0.35 * Math.min(1, k) * (0.5 - 0.5 * Math.cos(ph * 2 * Math.PI));
          else if (animCompte === 'balance') ctx.rotate(Math.sin(ph * 2 * Math.PI) * 0.035 * k);
          else if (animCompte === 'lueur') { ctx.shadowColor = c.couleur || '#7a1f2b'; ctx.shadowBlur = taille * (0.15 + 0.5 * k * (0.5 - 0.5 * Math.cos(ph * 2 * Math.PI))); }
          else if (animCompte === 'vague') vagueCompte = ph;
        }
        // styles partiels (une partie du texte dans une autre police, taille, couleur…)
        const R = aStyles(c, brut) ? miseEnPageRiche(ctx, c, morceauxRiches(c, brut, vars), larg) : null;
        if (R) { txt = R.txt; ctx.font = `${c.italique ? 'italic ' : ''}${graisse(c)} ${taille}px "${police}", serif, ${POLICE_EMOJI}`; }
        const ls = R ? Object.assign([], { fin: [] }) : lignes(ctx, txt, larg);
        const inter = taille * (Number(c.interligne) || 1.25);
        const hTot = R ? R.h : inter * ls.length;
        let total = txt.length, montrer = total;
        const motsTxt = txt.split(/(\s+)/);
        if (e.entree === 'ecriture') montrer = Math.floor(e.brutE * total);
        if (e.entree === 'mot-par-mot') { const nm = Math.ceil(e.brutE * txt.split(/\s+/).length); let k = 0, n = 0; for (const m of motsTxt) { if (!/^\s+$/.test(m)) { n++; if (n > nm) break; } k += m.length; } montrer = k; }
        const ax = align === 'left' || justifie ? -larg / 2 : align === 'right' ? larg / 2 : 0;
        // une ligne justifiée : les mots s'étalent sur toute la largeur (sauf la dernière ligne d'un paragraphe)
        const ecrire = (morceau, complet, x, y, i, contour) => {
          const mots = complet.split(' ');
          if (!justifie || ls.fin[i] || mots.length < 2) { if (contour) ctx.strokeText(morceau, x, y); else ctx.fillText(morceau, x, y); return; }
          const lmots = mots.map(m => ctx.measureText(m).width), ecart = (larg - lmots.reduce((a, b) => a + b, 0)) / (mots.length - 1);
          let px = x, reste = morceau.length;
          for (let k = 0; k < mots.length && reste > 0; k++) { const m = mots[k].slice(0, reste); if (contour) ctx.strokeText(m, px, y); else ctx.fillText(m, px, y); reste -= mots[k].length + 1; px += lmots[k] + ecart; }
        };
        if (c.fond_couleur) {   // arrière-plan du texte (bandeau / cartouche)
          ctx.save(); ctx.globalAlpha *= (c.fond_opacite != null && c.fond_opacite !== '' ? Number(c.fond_opacite) : 0.6);
          ctx.fillStyle = c.fond_couleur;
          const mg = taille * (c.fond_marge != null && c.fond_marge !== '' ? Number(c.fond_marge) : 0.4);
          const ar = c.fond_arrondi != null && c.fond_arrondi !== '' ? Number(c.fond_arrondi) : 0.4;
          const kh = c.fond_haut != null && c.fond_haut !== '' ? Math.max(0, Number(c.fond_haut)) : 1;   // hauteur du cartouche (poignées haut / bas)
          const fh = hTot + mg * 1.5 * kh;
          arrondi(ctx, -larg / 2 - mg, -fh / 2, larg + mg * 2, fh, Math.min(fh / 2, taille * ar));
          ctx.fill(); ctx.restore();
        }
        if (c.ombre) {   // halo (sans décalage) ou ombre portée (avec décalage)
          const op = c.ombre_opacite != null && c.ombre_opacite !== '' ? Number(c.ombre_opacite) : 0.85;
          ctx.shadowColor = /^#/.test(c.ombre_couleur || '') ? rgba(c.ombre_couleur, op) : (c.ombre_couleur || 'rgba(255,255,255,0.85)');
          ctx.shadowBlur = taille * 0.25 * (c.ombre_force != null && c.ombre_force !== '' ? Number(c.ombre_force) : 1);
          const dec = Number(c.ombre_decalage) || 0;
          if (dec) { ctx.shadowOffsetX = dec * taille * 0.06 * Math.max(0.01, sc); ctx.shadowOffsetY = dec * taille * 0.06 * Math.max(0.01, sc); }
        }
        let compte = 0;
        if (R) dessinerRiche(ctx, c, R, larg, align, e.entree === 'ecriture' || e.entree === 'mot-par-mot' ? montrer : null);
        ls.forEach((l, i) => {
          const y = -hTot / 2 + inter * (i + 0.5) + (vagueCompte ? Math.sin((vagueCompte + i * 0.25) * 2 * Math.PI) * taille * 0.12 * (Number(c.compte_anim_force) || 1) : 0);
          let morceau = l;
          if (e.entree === 'ecriture' || e.entree === 'mot-par-mot') { const reste = montrer - compte; morceau = reste <= 0 ? '' : l.slice(0, reste); compte += l.length + 1; }
          if (c.contour) { ctx.lineWidth = Number(c.contour_epaisseur) || taille * 0.06; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeStyle = c.contour; ecrire(morceau, l, ax, y, i, true); }
          ctx.fillStyle = c.couleur || '#7a1f2b';
          ecrire(morceau, l, ax, y, i, false);
        });
        if (mesurer) {
          // avec un cartouche (fond du texte), le cadre de sélection suit le cartouche
          let bw = larg, bh = hTot;
          if (c.fond_couleur) { const mg = taille * (c.fond_marge != null && c.fond_marge !== '' ? Number(c.fond_marge) : 0.4), kh = c.fond_haut != null && c.fond_haut !== '' ? Math.max(0, Number(c.fond_haut)) : 1; bw = larg + mg * 2; bh = hTot + mg * 1.5 * kh; }
          this.bbox[c.id] = { x: (cx - bw / 2) / W * 100, y: (cy - bh / 2) / H * 100, w: bw / W * 100, h: bh / H * 100 };
        }
      } else if (c.type === 'image' || c.type === 'video') {
        const el = this.medias[c.media];
        const haut = c.hauteur ? Number(c.hauteur) / 100 * H : larg * 1.0;
        if (el) {
          // forme du cadre : la photo est découpée dans la forme (et remplit la forme)
          const d = cheminForme(c, larg, haut);
          const chemin = d ? new Path2D() : null;
          if (chemin) chemin.addPath(new Path2D(d), new DOMMatrix().translate(-larg / 2, -haut / 2));
          const peindre = g => {
            const sv = this.ctx; this.ctx = g;
            if (chemin) { g.save(); g.clip(chemin); this._dessinerImage(el, -larg / 2, -haut / 2, larg, haut, true, c.recadrage); g.restore(); }
            else this._dessinerImage(el, -larg / 2, -haut / 2, larg, haut, c.remplir === true, c.recadrage);
            this.ctx = sv;
          };
          if (chemin && c.ombre_cadre) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = '#fff'; ctx.fill(chemin); ctx.restore(); }
          const mq = c.mq && c.mq.type && c.mq.type !== 'aucun' ? c.mq : null;
          if (mq && larg >= 2 && haut >= 2) {
            // masque (comme dans un montage vidéo) : seule la partie dans le masque reste, bords adoucis
            const lw = Math.ceil(larg), lh = Math.ceil(haut);
            const oc = this._mqC || (this._mqC = document.createElement('canvas'));
            const mc = this._mqM || (this._mqM = document.createElement('canvas'));
            if (oc.width !== lw || oc.height !== lh) { oc.width = mc.width = lw; oc.height = mc.height = lh; }
            const g = oc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, lw, lh);
            g.translate(lw / 2, lh / 2); peindre(g); g.setTransform(1, 0, 0, 1, 0, 0);
            dessinerMasque(mc.getContext('2d'), mq, lw, lh);
            g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0); g.globalCompositeOperation = 'source-over';
            ctx.drawImage(oc, -larg / 2, -haut / 2, larg, haut);
          } else peindre(ctx);
          if (c.bordure) {
            ctx.strokeStyle = c.bordure; ctx.lineWidth = Number(c.bordure_epaisseur) || 3; ctx.lineJoin = 'round';
            if (chemin) ctx.stroke(chemin); else ctx.strokeRect(-larg / 2, -haut / 2, larg, haut);
          }
        } else {
          ctx.strokeStyle = 'rgba(122,31,43,.5)'; ctx.setLineDash([8, 6]); ctx.strokeRect(-larg / 2, -haut / 2, larg, haut);
        }
        if (mesurer) this.bbox[c.id] = { x: (cx - larg / 2) / W * 100, y: (cy - haut / 2) / H * 100, w: larg / W * 100, h: haut / H * 100 };
      } else if (c.type === 'forme') {
        // forme dessinée : rectangle, rond, cœur, étoile… remplie d'une couleur ou d'un dégradé, avec contour
        const haut = c.hauteur ? Number(c.hauteur) / 100 * H : larg;
        const d = cheminForme(Object.assign({}, c, { forme: c.forme || 'rect' }), larg, haut);
        const chemin = new Path2D(); chemin.addPath(new Path2D(d), new DOMMatrix().translate(-larg / 2, -haut / 2));
        if (c.couleur2) {
          let g;
          if (c.degrade === 'radial') g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(larg, haut) / 2);
          else { const a = (Number(c.degrade_angle) || 90) * Math.PI / 180, dx = Math.cos(a) * larg / 2, dy = Math.sin(a) * haut / 2; g = ctx.createLinearGradient(-dx, -dy, dx, dy); }
          g.addColorStop(0, c.couleur || '#7a1f2b'); g.addColorStop(1, c.couleur2); ctx.fillStyle = g;
        } else ctx.fillStyle = c.couleur || '#7a1f2b';
        // angles arrondis (toutes les formes) : la forme est légèrement réduite puis bordée de sa propre couleur, joints ronds
        const rc = clamp(Number(c.coins) || 0, 0, 100) / 100 * Math.min(larg, haut) * 0.45;
        if (rc > 0.5) { const fx = Math.max(0.05, (larg - rc) / larg), fy = Math.max(0.05, (haut - rc) / haut); ctx.scale(fx, fy); ctx.lineJoin = 'round'; ctx.lineWidth = rc / Math.min(fx, fy); ctx.strokeStyle = ctx.fillStyle; }
        if (c.ombre_cadre) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; if (c.remplissage !== false) { ctx.fill(chemin); if (rc > 0.5) ctx.stroke(chemin); } ctx.restore(); }
        if (c.remplissage !== false) { ctx.fill(chemin); if (rc > 0.5) ctx.stroke(chemin); }
        if (c.bordure) { ctx.strokeStyle = c.bordure; ctx.lineWidth = Number(c.bordure_epaisseur) || 3; ctx.lineJoin = 'round'; ctx.stroke(chemin); }
        if (mesurer) this.bbox[c.id] = { x: (cx - larg / 2) / W * 100, y: (cy - haut / 2) / H * 100, w: larg / W * 100, h: haut / H * 100 };
      }
      ctx.restore();
    }

    /* ----- Calques HTML (boutons, compteurs) ----- */
    _construireHTML() {
      const box = this.calqueHTML;
      box.innerHTML = '';
      const p = this.planCourant();
      if (!p || this.masquerHTML) return;
      const vars = variablesDe(this.projet, this.famille, this.form, this.langue);
      const lang = this.langue || (this.projet.fiche && this.projet.fiche.langue) || 'fr';
      (p.calques || []).forEach(c => {
        if (!TYPES_HTML.includes(c.type) || c.masque) return;
        if (c.condition === 'famille' && !this.famille) return;
        if (c.condition === 'general' && this.famille) return;
        const el = document.createElement('div');
        el.className = 'mt-el mt-' + c.type + ' mt-style-' + (c.style || 'plein');
        el.dataset.id = c.id;
        el.style.left = (Number(c.x) - (Number(c.largeur) || 60) / 2) + '%';
        el.style.top = c.y + '%';
        el.style.width = (Number(c.largeur) || 60) + '%';
        el.style.setProperty('--mt-taille', (Number(c.taille) || 2.6));
        el.style.setProperty('--mt-couleur', c.couleur || '#7a1f2b');
        if (c.police) el.style.fontFamily = `"${c.police}", serif`;
        if (Number(c.rotation)) el.style.rotate = Number(c.rotation) + 'deg';
        if (c.opacite != null && c.opacite !== '' && Number(c.opacite) < 1) el.style.opacity = Number(c.opacite);
        if (c.miroir_h || c.miroir_v) el.style.scale = (c.miroir_h ? -1 : 1) + ' ' + (c.miroir_v ? -1 : 1);
        const t0 = Number(c.debut) || 0;
        // animation d'entrée (au choix) + effet en continu (pulsation, lueur…) pour les boutons et compteurs
        const ENTREES_HTML = { fondu: 'mtFondu', zoom: 'mtZoom', 'zoom-arriere': 'mtZoomArr', rebond: 'mtRebondIn', 'glissement-gauche': 'mtGauche', 'glissement-droite': 'mtDroite', 'fondu-descente': 'mtDescente', 'fondu-montee': 'mtEntree' };
        const CONTINUS = { pulsation: 'mtPulse 1.2s ease-in-out infinite', respire: 'mtPulse 2.6s ease-in-out infinite', lueur: 'mtLueur 1.8s ease-in-out infinite', rebond: 'mtSaut 1.6s ease-in-out infinite', secousse: 'mtAttire 2.5s ease-in-out infinite', battement: 'mtCoeur 1.3s ease-in-out infinite' };
        const dE = Number(c.duree_animation) || 0.7, retard = this.mode !== 'edition' && t0 > 0 ? t0 : 0;
        const anims = [];
        if (c.animation !== 'aucune') anims.push(`${ENTREES_HTML[c.animation] || 'mtEntree'} ${dE}s ease ${retard}s both`);
        if (c.effet_continu && CONTINUS[c.effet_continu]) anims.push(CONTINUS[c.effet_continu].replace(' infinite', ` ${retard + dE}s infinite`));
        el.style.animation = anims.join(', ') || 'none';
        if (c.type === 'bouton') {
          const b = document.createElement('button');
          b.type = 'button';
          if (c.b_icone === 'gmaps') { b.innerHTML = `<img src="${ICONE_MAPS}" alt="" style="height:1.25em;width:auto;vertical-align:-.28em;margin-right:.35em">`; b.appendChild(document.createTextNode(remplacer(texteDe(c, this.langue), vars))); }
          else b.textContent = (c.b_icone ? c.b_icone + ' ' : '') + remplacer(texteDe(c, this.langue), vars);
          // apparence personnalisée (forme, couleurs, contour, ombre, hauteur)
          const st = b.style;
          if (c.b_forme) st.borderRadius = { pilule: '999px', arrondi: '.6em', carre: '0' }[c.b_forme] || '';
          if (c.b_fond) st.background = c.b_fond;
          if (c.b_texte) st.color = c.b_texte;
          if (c.b_bord) st.borderColor = c.b_bord;
          if (c.b_bord_ep != null && c.b_bord_ep !== '') st.borderWidth = Number(c.b_bord_ep) + 'px';
          if (c.b_ombre === true) st.boxShadow = '0 .35em 1em rgba(0,0,0,.3)'; else if (c.b_ombre === false) st.boxShadow = 'none';
          if (Number(c.b_hauteur) && Number(c.b_hauteur) !== 1) st.padding = (0.55 * Number(c.b_hauteur)).toFixed(2) + 'em .8em';
          b.addEventListener('click', ev => { ev.stopPropagation(); if (this.mode === 'edition') return; this._action(c); });
          el.appendChild(b);
        } else if (c.type === 'compteur') {
          const champ = c.champ || 'adultes';
          if (this.form[champ] == null) this.form[champ] = Number(c.defaut) || 0;
          el.innerHTML = `<span class="mt-lib"></span><span class="mt-ctrl"><button type="button" class="mt-moins" aria-label="moins">−</button><b class="mt-val"></b><button type="button" class="mt-plus" aria-label="plus">+</button></span>`;
          el.querySelector('.mt-lib').textContent = remplacer(texteDe(c, this.langue), vars);
          if (Number(c.b_hauteur) && Number(c.b_hauteur) !== 1) el.style.padding = (0.35 * Number(c.b_hauteur)).toFixed(2) + 'em .6em';
          const val = el.querySelector('.mt-val');
          const maj = () => { val.textContent = this.form[champ]; };
          maj();
          const min = c.min != null ? Number(c.min) : 0;
          const maxDe = () => {
            if (c.max != null && c.max !== '') return Number(c.max);
            const fa = this.famille;
            // adultes / enfants invités pour cette famille (prévus par l'organisateur), sinon le total des places
            const prevu = fa ? (champ === 'adultes' ? fa.prevus_adultes : champ === 'enfants' ? fa.prevus_enfants : null) : null;
            let max = prevu != null && prevu !== '' ? Number(prevu) : 20;
            if (fa && Number(fa.places)) {
              const autre = champ === 'adultes' ? 'enfants' : champ === 'enfants' ? 'adultes' : null;
              if (autre) max = Math.min(max, Number(fa.places) - (Number(this.form[autre]) || 0));
            }
            if (this.maxGeneral) { const autre = champ === 'adultes' ? 'enfants' : champ === 'enfants' ? 'adultes' : null; max = Math.min(max, this.maxGeneral - (autre ? Number(this.form[autre]) || 0 : 0)); }
            return Math.max(0, max);
          };
          // − / + : marchent partout (aussi dans l'aperçu du studio) ; au maximum, on montre pourquoi
          const signaler = () => { el.classList.remove('mt-max'); void el.offsetWidth; el.classList.add('mt-max'); const places = this.famille && Number(this.famille.places);
            const prevu = this.famille ? (champ === 'adultes' ? this.famille.prevus_adultes : champ === 'enfants' ? this.famille.prevus_enfants : null) : null;
            if (prevu != null && prevu !== '') { const lib = el.querySelector('.mt-lib'); const ancien = lib.textContent; lib.textContent = champ === 'enfants' ? (lang === 'mg' ? `Ankizy ${prevu} ihany no nasaina` : lang === 'fr' ? `${prevu} enfant(s) invité(s)` : `${prevu} child(ren) invited`) : (lang === 'mg' ? `Olon-dehibe ${prevu} ihany no nasaina` : lang === 'fr' ? `${prevu} adulte(s) invité(s)` : `${prevu} adult(s) invited`); clearTimeout(el._t); el._t = setTimeout(() => { lib.textContent = ancien; }, 1600); }
            else if (this.maxGeneral) { const lib = el.querySelector('.mt-lib'); const ancien = lib.textContent; lib.textContent = (lang === 'mg' ? `Olona ${this.maxGeneral} ihany isaky ny valiny` : lang === 'fr' ? `${this.maxGeneral} personne(s) au plus` : `${this.maxGeneral} people at most`); clearTimeout(el._t); el._t = setTimeout(() => { lib.textContent = ancien; }, 1600); }
            else if (places) { const lib = el.querySelector('.mt-lib'); const ancien = lib.textContent; lib.textContent = (lang === 'mg' ? `Toerana ${places} ihany` : lang === 'fr' ? `${places} place(s) en tout` : `${places} seat(s) in total`); clearTimeout(el._t); el._t = setTimeout(() => { lib.textContent = ancien; }, 1600); } };
          ['pointerdown', 'mousedown'].forEach(n => el.addEventListener(n, ev => ev.stopPropagation()));
          el.querySelector('.mt-moins').addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); this.form[champ] = Math.max(min, (Number(this.form[champ]) || 0) - 1); maj(); });
          el.querySelector('.mt-plus').addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); const v = (Number(this.form[champ]) || 0); if (v >= maxDe()) return signaler(); this.form[champ] = v + 1; maj(); });
        } else if (c.type === 'champ') {
          const champ = c.champ || 'quartier';
          el.innerHTML = `<input type="text" class="mt-input">`;
          const inp = el.querySelector('input');
          inp.placeholder = remplacer(texteDe(c, this.langue), vars) || (lang === 'mg' ? 'Soraty eto' : lang === 'fr' ? 'Écrire ici' : 'Write here');
          inp.value = this.form[champ] || '';
          if (Number(c.b_hauteur) && Number(c.b_hauteur) !== 1) inp.style.padding = (0.45 * Number(c.b_hauteur)).toFixed(2) + 'em .7em';
          inp.addEventListener('input', () => { this.form[champ] = inp.value; });
          inp.addEventListener('click', ev => ev.stopPropagation());
        }
        box.appendChild(el);
      });
    }

    _majTextesHTML() {
      // rien à faire pour l'instant : les textes dynamiques sont dessinés sur le canvas
    }

    _action(c) {
      const fiche = this.projet.fiche || {};
      const a = c.action || 'suivant';
      if (a === 'suivant') return this.suivant();
      if (a === 'precedent') return this.precedent();
      if (a === 'passer') return this.passerFilm();
      if (a === 'revoir') { const seq = this.seq; return this.jouer(seq, 0); }
      if (this.onAction) return this.onAction(a, c, Object.assign({}, this.form), this);
      // sans gestionnaire (aperçu du studio) : on montre quand même la suite
      if (a === 'confirmer' || a === 'refuser') this.allerRemerciement();
    }

    /* ----- Mesure réelle d'un texte (pour éviter les chevauchements) ----- */
    hauteurTexte(c) {
      const ctx = this.ctx;
      const taille = (Number(c.taille) || 4) / 100 * H;
      ctx.save();
      ctx.font = `${c.italique ? 'italic ' : ''}${graisse(c)} ${taille}px "${c.police || 'Cormorant Garamond'}", serif`;
      const brutH = texteDe(c, this.langue), varsH = variablesDe(this.projet, this.famille || { nom: 'Fianakaviana Rakotomalala', places: 4 }, this.form, this.langue);
      if (aStyles(c, brutH)) { const R = miseEnPageRiche(ctx, c, morceauxRiches(c, brutH, varsH), (Number(c.largeur) || 80) / 100 * W); ctx.restore(); return R.h / H * 100; }
      let txt = remplacer(brutH, varsH);
      if (c.majuscules) txt = txt.toUpperCase();
      const n = lignes(ctx, txt, (Number(c.largeur) || 80) / 100 * W).length;
      ctx.restore();
      return n * taille * (Number(c.interligne) || 1.25) / H * 100;
    }
    // Empile les textes d'un plan de haut en bas, sans chevauchement, autour de leur centre actuel
    empilerTextes(plan, ecart) {
      ecart = ecart == null ? 3 : ecart;
      const ts = (plan.calques || []).filter(c => (c.type === 'texte' || c.type === 'image' || c.type === 'video') && !c.masque && c.condition !== 'general').sort((a, b) => Number(a.y) - Number(b.y));
      if (ts.length < 2) return false;
      const hs = ts.map(c => c.type === 'texte' ? this.hauteurTexte(c) : (Number(c.hauteur) || (Number(c.largeur) || 40) * W / H));
      const centre = ts.reduce((s, c, i) => s + Number(c.y) * hs[i], 0) / (hs.reduce((a, b) => a + b, 0) || 1);
      const total = hs.reduce((a, b) => a + b, 0) + ecart * (ts.length - 1);
      let y = Math.max(6, Math.min(94 - total, centre - total / 2));
      ts.forEach((c, i) => { c.y = Math.round((y + hs[i] / 2) * 10) / 10; y += hs[i] + ecart; });
      return true;
    }

    /* ----- Image test ----- */
    imageTest(type) {
      try { return this.canvas.toDataURL(type || 'image/jpeg', 0.9); }
      catch (e) { throw new Error('Image impossible quand le site est ouvert depuis un dossier de l\'ordinateur : ouvrez-le depuis son adresse en ligne.'); }
    }

    /* ----- Export vidéo dans le navigateur (temps réel) ----- */
    /* ----- Film image par image (WebCodecs) : MP4 H.264 + AAC complet, lisible partout ----- */
    // Rendu hors temps réel : chaque image est calculée puis encodée ; rien ne saute, même si l'onglet n'est pas au premier plan.
    async exporterFilmImages(opts) {
      opts = opts || {};
      const seq = opts.seq || this.plansFilmComplet();
      if (!seq.length) throw new Error('Aucun plan à filmer');
      if (!window.Mp4Muxer) await new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.1/build/mp4-muxer.min.js'; sc.onload = ok; sc.onerror = () => ko(new Error('Outil MP4 indisponible (connexion ?)')); document.head.appendChild(sc); });
      const FPS = 30, pl = this.projet.plans;
      const durees = seq.map(i => Number(pl[i].duree) || (pl[i].role === 'confirmation' ? 7 : 4));
      const total = durees.reduce((a, b) => a + b, 0), N = Math.round(total * FPS);
      // vidéo
      let vcodec = null;
      for (const c of ['avc1.640028', 'avc1.4d0028', 'avc1.42E028']) { try { if ((await VideoEncoder.isConfigSupported({ codec: c, width: W, height: H, bitrate: 4e6, framerate: FPS })).supported) { vcodec = c; break; } } catch (e) {} }
      if (!vcodec) throw new Error('H.264 non disponible');
      // audio : la chanson, à partir du début choisi, en boucle si besoin, fondu à la fin
      let audio = null, SR = 48000;
      if (opts.musique) {
        try {
          const ctxA = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR });
          const buf = await ctxA.decodeAudioData(await (await fetch(opts.musique)).arrayBuffer()); ctxA.close();
          const n = Math.round(total * SR), deb = Math.round((opts.debut || 0) * SR), finS = opts.fin > (opts.debut || 0) ? Math.round(opts.fin * SR) : 0, vol = opts.volume != null ? opts.volume : 0.9, fondu = Math.min(n, 2.5 * SR);
          const canaux = [0, 1].map(k => { const src = buf.getChannelData(Math.min(k, buf.numberOfChannels - 1)), o = new Float32Array(n); for (let i = 0; i < n; i++) { const j = finS > deb ? deb + (i % Math.max(1, Math.min(finS, src.length) - deb)) : (deb + i) % src.length; o[i] = src[j] * vol * (i > n - fondu ? (n - i) / fondu : 1); } return o; });
          for (const c of ['mp4a.40.2', 'opus']) { if ((await AudioEncoder.isConfigSupported({ codec: c, sampleRate: SR, numberOfChannels: 2, bitrate: 192000 })).supported) { audio = { codec: c, canaux, n }; break; } }
        } catch (e) { console.warn('audio du film', e); }
      }
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', firstTimestampBehavior: 'offset',
        video: { codec: 'avc', width: W, height: H, frameRate: FPS }, audio: audio ? { codec: audio.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: 2, sampleRate: SR } : undefined });
      let erreur = null;
      const venc = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => { erreur = e; } });
      venc.configure({ codec: vcodec, width: W, height: H, bitrate: 4e6, framerate: FPS });
      // préparer le moteur : lecture arrêtée, boutons dessinés, pas de HTML
      const avantEtat = { lecture: this.lecture, seq: this.seq, pos: this.pos, t: this.t, planFixe: this.planFixe };
      this.lecture = false; this.masquerHTML = true; this.boutonsDessines = true; this._construireHTML();
      this.seq = seq; this.planFixe = null;
      Object.values(this.medias).forEach(m => { if (m && m.pause) m.pause(); });
      // temps de chaque vidéo : elle continue si le plan suivant garde le même fond, sinon elle repart à 0
      const departMedia = {};
      // place une vidéo à l'instant voulu et attend qu'une image soit vraiment prête (sinon le fond disparaîtrait de l'image)
      const attendre = (v, evs, ms) => new Promise(r => { let fait = false; const fin = () => { if (fait) return; fait = true; evs.forEach(e => v.removeEventListener(e, fin)); r(); }; evs.forEach(e => v.addEventListener(e, fin)); setTimeout(fin, ms); });
      const caler = async (src, conf, tm) => {
        const v = this.medias[src]; if (!v || v.tagName !== 'VIDEO') return;
        if (v.preload !== 'auto') { v.preload = 'auto'; }
        if (v.readyState < 1) { try { v.load(); } catch (e) {} await attendre(v, ['loadedmetadata'], 15000); }
        const x = positionVideo(conf, tm, v.duration || 1);
        if (!(Math.abs(v.currentTime - x) < 0.004 && v.readyState >= 2)) {
          const p = attendre(v, ['seeked'], 8000); try { v.currentTime = x; } catch (e) {} await p;
        }
        for (let essai = 0; v.readyState < 2 && essai < 40; essai++) await attendre(v, ['loadeddata', 'canplay', 'seeked'], 250);
      };
      const mediasDe = p => { const l = []; if (fondMedia(p)) l.push([p.fond.media, p.fond]); (p.calques || []).forEach(c => { if (c.type === 'video' && c.media) l.push([c.media, c]); }); return l; };
      const remplaces = {};
      this.fondOpaque = '#f4ede2';   // un MP4 ne peut pas être transparent
      try {
        if (opts.progres) opts.progres(0);
        // vidéos en ligne (bibliothèque d'équipe…) : téléchargées d'abord, pour que chaque image du film ait bien son fond
        const enLigne = [...new Set(seq.flatMap(i => mediasDe(pl[i]).map(x => x[0])))].filter(src => { const v = this.medias[src]; return v && v.tagName === 'VIDEO' && /^https?:/.test(v.currentSrc || v.src || '') && new URL(v.currentSrc || v.src).origin !== location.origin; });
        for (let k = 0; k < enLigne.length; k++) {
          const src = enLigne[k], v = this.medias[src];
          try {
            if (opts.etape) opts.etape('Préparation des vidéos ' + (k + 1) + '/' + enLigne.length + '…');
            const b = await (await fetch(v.currentSrc || v.src)).blob();
            const nv = document.createElement('video'); nv.muted = true; nv.playsInline = true; nv.preload = 'auto'; nv.src = URL.createObjectURL(b);
            remplaces[src] = v; this.medias[src] = nv;
          } catch (e) { console.warn('vidéo en ligne non téléchargée', src, e); }
        }
        for (const i of seq) for (const [src] of mediasDe(pl[i])) { const v = this.medias[src]; if (v && v.tagName === 'VIDEO' && v.readyState < 2) { v.preload = 'auto'; try { v.load(); } catch (e) {} await attendre(v, ['loadeddata', 'error'], 20000); } }
        let pos = 0, debPlan = 0;
        const entrer = k => { const p = pl[seq[k]], av = k > 0 ? pl[seq[k - 1]] : null; mediasDe(p).forEach(([src]) => { const garde = av && fondMedia(av) && fondMedia(p) === fondMedia(av) && src === fondMedia(p) && departMedia[src] != null; if (!garde) departMedia[src] = debPlan; }); };
        entrer(0);
        for (let f = 0; f < N; f++) {
          if (erreur) throw erreur;
          const T = f / FPS;
          while (pos < seq.length - 1 && T >= debPlan + durees[pos]) { debPlan += durees[pos]; pos++; entrer(pos); }
          this.pos = pos; this.t = T - debPlan;
          const p = pl[seq[pos]];
          for (const [src, conf] of mediasDe(p)) await caler(src, conf, T - departMedia[src]);
          const av = pos > 0 ? pl[seq[pos - 1]] : null, dTr = Number((p.transition || {}).duree) || 0.8;
          if (av && this.t < dTr) for (const [src, conf] of mediasDe(av)) if (!mediasDe(p).some(x => x[0] === src)) await caler(src, conf, T - (departMedia[src] || 0));
          this.dessiner();
          const fr = new VideoFrame(this.canvas, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
          venc.encode(fr, { keyFrame: f % (FPS * 2) === 0 }); fr.close();
          if (venc.encodeQueueSize > 8) await new Promise(r => venc.addEventListener('dequeue', r, { once: true }));
          if (opts.progres && f % 5 === 0) opts.progres(f / N * (audio ? 0.92 : 1));
        }
        await venc.flush();
        if (audio) {
          const aenc = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => { erreur = e; } });
          aenc.configure({ codec: audio.codec, sampleRate: SR, numberOfChannels: 2, bitrate: 192000 });
          const bloc = 4800;
          for (let i = 0; i < audio.n; i += bloc) {
            const m = Math.min(bloc, audio.n - i), data = new Float32Array(m * 2);
            data.set(audio.canaux[0].subarray(i, i + m), 0); data.set(audio.canaux[1].subarray(i, i + m), m);
            const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(i / SR * 1e6), data });
            aenc.encode(ad); ad.close();
            if (aenc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 5));
          }
          await aenc.flush(); aenc.close();
          if (erreur) throw erreur;
        }
        venc.close();
        muxer.finalize();
        if (opts.progres) opts.progres(1);
        return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), extension: 'mp4', duree: total };
      } finally {
        this.boutonsDessines = false; this.masquerHTML = false; this.fondOpaque = null;
        Object.entries(remplaces).forEach(([src, v]) => { const nv = this.medias[src]; try { nv.pause(); URL.revokeObjectURL(nv.src); } catch (e) {} this.medias[src] = v; });
        Object.assign(this, avantEtat);
        this._construireHTML();
      }
    }

    async exporterFilm(opts) {
      opts = opts || {};
      if (window.VideoEncoder && window.AudioEncoder && window.VideoFrame && opts.tempsReel !== true && !opts.transparent) {
        try { return await this.exporterFilmImages(opts); }
        catch (e) { console.warn('Film image par image impossible, enregistrement en temps réel', e); }
      }
      const seq = opts.seq || (opts.transparent ? this.plansFilmComplet() : this.plansFilm());
      if (!seq.length) throw new Error('Aucun plan à filmer');
      if (location.protocol === 'file:') throw new Error('L\'enregistrement du film fonctionne quand le studio est ouvert depuis son adresse en ligne (GitHub Pages), pas depuis un dossier de l\'ordinateur.');
      const total = seq.reduce((s, i) => s + (Number(this.projet.plans[i].duree) || (this.projet.plans[i].role === 'confirmation' ? 7 : 4)), 0);
      const stream = this.canvas.captureStream(30);
      let audioCtx = null, musique = null;
      if (opts.musique) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          musique = new Audio(); musique.crossOrigin = 'anonymous'; musique.src = opts.musique;
          const srcN = audioCtx.createMediaElementSource(musique);
          const dest = audioCtx.createMediaStreamDestination();
          const gain = audioCtx.createGain(); gain.gain.value = opts.volume != null ? opts.volume : 0.9;
          srcN.connect(gain); gain.connect(dest);
          dest.stream.getAudioTracks().forEach(tk => stream.addTrack(tk));
        } catch (e) { console.warn('musique', e); }
      }
      const types = opts.transparent ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3.5e6 });
      const morceaux = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) morceaux.push(e.data); };
      const fini = new Promise(res => { rec.onstop = res; });
      this.enFilm = true; this.masquerHTML = true; this.boutonsDessines = true; this.fondOpaque = opts.transparent ? null : (/mp4/.test(mime) ? '#f4ede2' : null);
      const ancienFin = this.onFin, ancienTemps = this.onTemps;
      let ecoule = 0;
      const debut = performance.now();
      this.onTemps = () => { ecoule = (performance.now() - debut) / 1000; if (opts.progres) opts.progres(Math.min(1, ecoule / total)); };
      const termine = new Promise(res => { this.onFin = res; });
      rec.start(250);
      if (musique) { try { await audioCtx.resume(); musique.currentTime = opts.debut || 0; await musique.play(); } catch (e) {} }
      this.jouer(seq, 0);
      const synchro = musique ? Moteur.synchroMusique(this, musique, { debut: opts.debut || 0, fin: opts.fin || 0, volume: 1 }) : null;
      await termine;
      await new Promise(r => setTimeout(r, 300));
      rec.stop();
      if (synchro) synchro.stop();
      if (musique) musique.pause();
      await fini;
      this.onFin = ancienFin; this.onTemps = ancienTemps;
      this.enFilm = false; this.masquerHTML = false; this.boutonsDessines = false; this.fondOpaque = null;
      if (audioCtx) audioCtx.close();
      const blob = new Blob(morceaux, { type: mime || 'video/webm' });
      return { blob, extension: /mp4/.test(mime) ? 'mp4' : 'webm', duree: total };
    }
  }

  function arrondi(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  let styleInjecte = false;
  function injecterStyle() {
    if (styleInjecte) return; styleInjecte = true;
    const s = document.createElement('style');
    s.textContent = `
.mt-racine{position:relative;aspect-ratio:9/16;overflow:hidden;container-type:size;background:#f4ede2;user-select:none;-webkit-user-select:none}
.mt-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.mt-html{position:absolute;inset:0;pointer-events:none}
.mt-compteur.mt-max{animation:mtSecoue .35s ease !important}
@keyframes mtSecoue{25%{transform:translateY(-50%) translateX(-5px)}75%{transform:translateY(-50%) translateX(5px)}}
.mt-el{position:absolute;transform:translateY(-50%);pointer-events:auto;display:flex;justify-content:center;align-items:center;font-size:calc(var(--mt-taille) * 1cqh);animation:mtEntree .7s ease both;font-family:"Cormorant Garamond",serif}
@keyframes mtEntree{from{opacity:0;transform:translateY(-30%)}to{opacity:1;transform:translateY(-50%)}}
@keyframes mtFondu{from{opacity:0}to{opacity:1}}
@keyframes mtZoom{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
@keyframes mtZoomArr{from{opacity:0;scale:1.5}to{opacity:1;scale:1}}
@keyframes mtRebondIn{0%{opacity:0;scale:.3}55%{opacity:1;scale:1.12}75%{scale:.94}100%{scale:1}}
@keyframes mtGauche{from{opacity:0;translate:-40% 0}to{opacity:1;translate:0 0}}
@keyframes mtDroite{from{opacity:0;translate:40% 0}to{opacity:1;translate:0 0}}
@keyframes mtDescente{from{opacity:0;translate:0 -40%}to{opacity:1;translate:0 0}}
@keyframes mtPulse{0%,100%{scale:1}50%{scale:1.06}}
@keyframes mtCoeur{0%,40%,100%{scale:1}10%{scale:1.08}20%{scale:1}30%{scale:1.05}}
@keyframes mtSaut{0%,60%,100%{translate:0 0}30%{translate:0 -12%}}
@keyframes mtAttire{0%,80%,100%{translate:0 0}84%{translate:-3% 0}88%{translate:3% 0}92%{translate:-2% 0}96%{translate:2% 0}}
@keyframes mtLueur{0%,100%{filter:drop-shadow(0 0 0 transparent)}50%{filter:drop-shadow(0 0 .45em color-mix(in srgb,var(--mt-couleur) 75%,#fff))}}
.mt-bouton button{font:inherit;font-weight:600;width:100%;padding:.55em .8em;border-radius:999px;cursor:pointer;border:1.5px solid var(--mt-couleur);line-height:1.15;transition:transform .15s}
.mt-bouton button:active{transform:scale(.96)}
.mt-style-plein button{background:var(--mt-couleur);color:#fff;box-shadow:0 .3em .9em rgba(60,10,20,.25)}
.mt-style-contour button{background:rgba(255,255,255,.82);color:var(--mt-couleur)}
.mt-style-lien button{background:none;border:none;color:var(--mt-couleur);text-decoration:underline}
.mt-compteur{justify-content:space-between;gap:.5em;background:rgba(255,255,255,.82);border:1.5px solid color-mix(in srgb,var(--mt-couleur) 40%,transparent);border-radius:1em;padding:.35em .6em;color:var(--mt-couleur);font-weight:600;box-sizing:border-box}
.mt-ctrl{display:flex;align-items:center;gap:.5em;flex:none}.mt-lib{min-width:0;line-height:1.15}
.mt-ctrl button{font:inherit;width:1.7em;height:1.7em;border-radius:50%;border:1.5px solid var(--mt-couleur);background:#fff;color:var(--mt-couleur);cursor:pointer;line-height:1;padding:0}
.mt-val{min-width:1.4em;text-align:center}
.mt-champ input{font:inherit;width:100%;box-sizing:border-box;padding:.45em .7em;border-radius:.7em;border:1.5px solid color-mix(in srgb,var(--mt-couleur) 40%,transparent);background:rgba(255,255,255,.9);color:#3a2a2a}
`;
    document.head.appendChild(s);
  }

  // Musique calée sur le film : la chanson suit le temps du film (et non l'horloge), pour finir exactement avec le remerciement.
  // Durée « nominale » d'un plan = celle du film enregistré (confirmation sans durée : 7 s, autre plan sans durée : 4 s).
  Moteur.dureeNominale = p => Number(p && p.duree) || (p && p.role === 'confirmation' ? 7 : 4);
  Moteur.dureeFilm = projet => { const pl = (projet && projet.plans) || []; const ordre = ['ouverture', 'intermediaire', 'confirmation', 'remerciement'];
    return pl.filter(p => ordre.includes(p.role)).reduce((t, p) => t + Moteur.dureeNominale(p), 0); };
  Moteur.synchroMusique = function (moteur, audio, m, o) {
    o = o || {};
    const ctl = { coupe: false, arretee: false, fondu: null, stop() { clearInterval(tic); clearInterval(ctl.fondu); } };
    const volume = () => (m && m.volume != null ? Number(m.volume) : 0.8);
    let dernierT = -1, figeDepuis = 0, dernierPos = -1, dernierTp = 0, cale = false;
    const tic = setInterval(() => {
      if (o.inactif && o.inactif()) return;
      const seq = moteur.seq || [], pl = (moteur.projet && moteur.projet.plans) || [], p = moteur.planCourant && moteur.planCourant();
      if (!p || !seq.length || moteur.planFixe != null) return;
      const d = Number(m.debut) || 0, dureeSon = audio.duration || 0;
      // « Couper à » est respecté tel quel (seconde dans la chanson) ; la chanson s'éteint en fondu juste avant
      const f = Number(m.fin) > d ? Math.min(Number(m.fin), dureeSon || Infinity) : (dureeSon || Infinity);
      if (Number(m.fin) > d && !ctl.fondu) { const reste = f - audio.currentTime; audio.volume = reste < 1.5 ? Math.max(0, volume() * reste / 1.5) : volume(); }
      let T0 = 0; for (let i = 0; i < moteur.pos; i++) T0 += Moteur.dureeNominale(pl[seq[i]]);
      const n = Moteur.dureeNominale(p), attente = p.role === 'confirmation' && !(Number(p.duree) > 0) && !moteur.enFilm;
      const tp = attente ? Math.min(moteur.t, n) : Math.min(moteur.t, n);
      let cible = d + T0 + tp;
      const fin = p.role === 'remerciement' && !moteur.lecture && moteur.pos === seq.length - 1;
      // fin du remerciement : la chanson s'arrête en fondu
      if (fin) { if (!audio.paused && !ctl.fondu) { const v0 = audio.volume; ctl.fondu = setInterval(() => { audio.volume = Math.max(0, audio.volume - v0 / 15); if (audio.volume <= 0.001) { clearInterval(ctl.fondu); ctl.fondu = null; audio.pause(); audio.volume = volume(); } }, 100); } ctl.arretee = true; return; }
      if (ctl.fondu) { clearInterval(ctl.fondu); ctl.fondu = null; audio.volume = volume(); }
      ctl.arretee = false;
      const joue = moteur.lecture && !ctl.coupe && !(o.enPause && o.enPause());
      // le film est figé (vidéo qui charge, onglet caché…) : la chanson attend aussi
      if (joue && moteur.t === dernierT) { if (!figeDepuis) figeDepuis = performance.now(); } else figeDepuis = 0;
      dernierT = moteur.t;
      const fige = figeDepuis && performance.now() - figeDepuis > 1500;   // seulement un vrai arrêt (onglet caché…), pas un ralentissement
      if (!joue || (fige && !attente)) { if (!audio.paused) audio.pause(); return; }
      // après le film (confirmation, remerciement) dans l'invitation : la chanson continue tout naturellement,
      // sans aucun saut ni retour au début, jusqu'à la fin du remerciement (fondu) ou la fin de la chanson
      if (!moteur.enFilm && (p.role === 'confirmation' || p.role === 'remerciement')) {
        if (audio.playbackRate !== 1) audio.playbackRate = 1;
        if (audio.currentTime >= f - 0.05) { if (!audio.paused) audio.pause(); return; }
        if (audio.paused && audio.currentTime < f - 0.05) audio.play().catch(() => {});
        return;
      }
      if (cible >= f - 0.05) { if (!audio.paused) audio.pause(); return; }   // chanson plus courte que le film : elle se tait
      const ecart = audio.currentTime - cible;
      if (moteur.enFilm) {
        // film enregistré : rattrapage en douceur pour finir pile avec le film
        if (Math.abs(ecart) > 4) { try { audio.currentTime = cible; } catch (e) {} audio.playbackRate = 1; }
        else { const r = Math.abs(ecart) < 0.15 ? 1 : Math.max(0.94, Math.min(1.06, 1 - ecart * 0.12)); if (Math.abs(audio.playbackRate - r) > 0.005) { try { audio.preservesPitch = true; audio.playbackRate = r; } catch (e) {} } }
      } else {
        // invitation : la chanson joue d'un seul tenant, sans saut ni changement de vitesse ;
        // on la recale seulement au départ et quand l'invité saute dans le film (Passer, Revoir le film…)
        const saut = !cale || (moteur.pos !== dernierPos && moteur.pos !== dernierPos + 1) || (moteur.pos === dernierPos && moteur.t < dernierTp - 0.6);
        if (saut && Math.abs(ecart) > 0.6) { try { audio.currentTime = cible; } catch (e) {} }
        if (audio.playbackRate !== 1) audio.playbackRate = 1;
        cale = true;
      }
      dernierPos = moteur.pos; dernierTp = moteur.t;
      if (audio.paused) audio.play().catch(() => {});
    }, 200);
    return ctl;
  };
  global.Moteur = Moteur;
  // Langues proposées pour les invitations
  const LANGUES = { mg: 'Malagasy', fr: 'Français', en: 'English', de: 'Deutsch', it: 'Italiano', es: 'Español', pt: 'Português', zh: '中文', ar: 'العربية', ru: 'Русский', ja: '日本語' };
  const FUSIONS = [['normal', 'Normale'], ['multiply', 'Produit (assombrit, garde les ombres)'], ['screen', 'Écran (éclaircit, garde les lumières)'], ['overlay', 'Superposition'], ['soft-light', 'Lumière douce'], ['hard-light', 'Lumière crue'], ['color-dodge', 'Densité couleur −'], ['color-burn', 'Densité couleur +'], ['darken', 'Obscurcir'], ['lighten', 'Éclaircir'], ['difference', 'Différence'], ['luminosity', 'Luminosité'], ['color', 'Couleur']];
  global.MoteurInfo = { morceauxRiches, MASQUES, ICONE_MAPS, FORMES: FORMES.map(x => [x[0], x[1]]), cheminForme, CATALOGUE_POLICES, chargerPolices, chargerPolicePerso, typeFond, fondMedia, FUSIONS, plage, positionVideo, LANGUES, texteDe, W, H, POLICES, ANIMATIONS, SORTIES, NOMS_EFFETS, ACTIONS, TYPES_HTML, uid, variablesDe, dateLisible, remplacer, MOIS_MG, MOIS_FR };
})(window);
