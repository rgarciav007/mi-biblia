/* ============================================================
   MÓDULO: TARJETAS PARA COMPARTIR (Canvas)
   Fondos, estilos y formatos; exporta PNG.
   ============================================================ */
(function (MB) {
  'use strict';
  const BGS = {
    marfil:   { name: 'Marfil',   g: ['#FBF7EE', '#F1E8D6'], ink: '#1D2B45', sub: '#7A6A4F', acc: '#B8893B', glow: 'rgba(255,255,255,.75)' },
    noche:    { name: 'Noche',    g: ['#13203A', '#27406B'], ink: '#F6F0E2', sub: '#C9B992', acc: '#D9B26B', glow: 'rgba(120,150,220,.22)' },
    amanecer: { name: 'Amanecer', g: ['#F7DDBF', '#E7C4D3', '#C8D5EE'], ink: '#2A2440', sub: '#6E5A6E', acc: '#B9774B', glow: 'rgba(255,255,255,.5)' },
    olivo:    { name: 'Olivo',    g: ['#EEF1E4', '#CBD6B9'], ink: '#26351F', sub: '#5D6B4C', acc: '#8A7A3A', glow: 'rgba(255,255,255,.55)' },
    dorado:   { name: 'Dorado',   g: ['#2B2116', '#4B3A22'], ink: '#F5E7C6', sub: '#CDB27A', acc: '#E0B65E', glow: 'rgba(224,182,94,.18)' },
    cielo:    { name: 'Cielo',    g: ['#E3EFFA', '#FAFCFE'], ink: '#18304F', sub: '#5A6F8A', acc: '#3D6CB3', glow: 'rgba(255,255,255,.8)' }
  };
  const STYLES = { clasico: 'Clásico', moderno: 'Moderno', minimal: 'Minimalista' };
  const FORMATS = { cuadrado: ['Cuadrado', 1080, 1080], vertical: ['Vertical', 1080, 1350], historia: ['Historia', 1080, 1920] };

  function wrap(ctx, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }

  async function draw({ text, ref, version, bg = 'marfil', style = 'clasico', format = 'vertical' }) {
    const [, W, H] = FORMATS[format] || FORMATS.vertical;
    const P = BGS[bg] || BGS.marfil;
    try { await Promise.all([document.fonts.load('400 48px Literata'), document.fonts.load('italic 400 48px Literata'), document.fonts.load('600 40px Figtree')]); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    // Fondo
    const g = x.createLinearGradient(0, 0, W * 0.6, H);
    P.g.forEach((c, i) => g.addColorStop(i / (P.g.length - 1), c));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(W * 0.78, H * 0.12, 10, W * 0.78, H * 0.12, W * 0.9);
    rg.addColorStop(0, P.glow); rg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
    // Líneas finas decorativas
    x.strokeStyle = P.acc; x.globalAlpha = 0.18; x.lineWidth = 2;
    for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(W * 1.02, H * 1.02, W * (0.45 + i * 0.09), Math.PI, Math.PI * 1.5); x.stroke(); }
    x.globalAlpha = 1;

    const M = style === 'minimal' ? 150 : 110;
    if (style === 'minimal') { x.strokeStyle = P.acc; x.globalAlpha = 0.55; x.lineWidth = 3; x.strokeRect(60, 60, W - 120, H - 120); x.globalAlpha = 1; }
    const boxW = W - M * 2, top = style === 'moderno' ? 300 : 220, bottom = 300;
    const boxH = H - top - bottom;
    const center = style !== 'moderno';
    const q = style === 'moderno' ? text : '«' + text + '»';
    const fam = style === 'moderno' ? 'Literata, Georgia, serif' : 'Literata, Georgia, serif';
    const italic = style === 'clasico' ? 'italic ' : '';
    let fs = style === 'minimal' ? 60 : 74, lines, lh;
    for (; fs >= 26; fs -= 2) {
      x.font = `${italic}400 ${fs}px ${fam}`; lh = fs * 1.42;
      lines = wrap(x, q, boxW);
      if (lines.length * lh <= boxH) break;
    }
    let truncated = false;
    const maxLines = Math.floor(boxH / lh);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…'; truncated = true; }
    const th = lines.length * lh;
    let y = top + (boxH - th) / 2;
    x.textBaseline = 'top';
    if (style === 'moderno') {
      x.fillStyle = P.acc; x.font = '700 260px Literata, Georgia, serif'; x.globalAlpha = 0.9; x.fillText('“', M - 14, y - 250); x.globalAlpha = 1;
    } else {
      x.fillStyle = P.acc; x.fillRect(W / 2 - 50, y - 70, 100, 5);
      x.beginPath(); x.arc(W / 2, y - 67.5, 9, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = P.ink; x.font = `${italic}400 ${fs}px ${fam}`;
    x.textAlign = center ? 'center' : 'left';
    const tx = center ? W / 2 : M;
    for (const l of lines) { x.fillText(l, tx, y); y += lh; }
    // Cita
    y += 40;
    if (style === 'moderno') { x.fillStyle = P.acc; x.fillRect(M, y + 6, 70, 5); x.fillStyle = P.ink; x.font = '700 46px Figtree, system-ui, sans-serif'; x.fillText(ref, M + 92, y - 8); }
    else { x.fillStyle = P.ink; x.font = '600 44px Figtree, system-ui, sans-serif'; x.fillText(ref.toUpperCase(), tx, y); }
    // Pie
    x.font = '600 26px Figtree, system-ui, sans-serif'; x.fillStyle = P.sub;
    x.textAlign = center ? 'center' : 'left';
    const foot = 'MI BIBLIA  ·  ' + (version || 'Reina-Valera 1909');
    if (x.letterSpacing !== undefined) x.letterSpacing = '4px';
    x.fillText(foot, tx, H - 130);
    return { canvas: cv, truncated };
  }

  const toBlob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
  MB.Cards = { BGS, STYLES, FORMATS, draw, toBlob };
})(globalThis.MB);
