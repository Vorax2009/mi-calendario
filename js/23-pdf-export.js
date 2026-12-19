// Módulo independiente: Generador PDF Vectorial y Exportación PDF Clínica/General
    function getMedicationEndDateKey(startDate, duration) {
      const m = String(startDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const days = Number(duration);
      if (!m || !Number.isFinite(days) || days <= 0) return '-';
      const end = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days - 1);
      return formatDateKey(end.getFullYear(), end.getMonth(), end.getDate());
    }

    function formatMedicationDoseForPdf(med) {
      if (!med) return '-';
      if (med.dose && !med.doseVal) return String(med.dose);
      const base = `${med.doseVal || ''} ${med.doseUnit || ''}`.trim();
      if (!base) return '-';
      let eq = '';
      try {
        const txt = (med.doseVal && med.doseUnit) ? formatMedicationDose(med) : '';
        if (txt && txt !== base) eq = txt;
      } catch (e) { eq = ''; }
      return eq ? `${base} = ${eq}` : base;
    }

    function toPdfWinAnsiBytes(str) {
      const clean = String(str || '')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2022/g, '*')
        .replace(/\u2026/g, '...')
        .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
      const bytes = [];
      for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        if (code >= 32 && code <= 255) {
          bytes.push(code);
        } else {
          bytes.push(32);
        }
      }
      return bytes;
    }

    function createVectorPdfBuilder(docTitle, docSubtitle, accentRGB = [0.078, 0.325, 0.533]) {
      const pageW = 595;
      const pageH = 842;
      const marginX = 36;
      const contentW = pageW - marginX * 2;
      const topY = pageH - 42;
      const bottomY = 48;
      const pages = [[]];
      let y = topY;

      const pushCmd = (cmd) => pages[pages.length - 1].push(cmd);

      const rectFill = (x, ry, w, h, r, g, b) => {
        pushCmd(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
      };
      const rectStroke = (x, ry, w, h, r, g, b, lw = 0.8) => {
        pushCmd(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
      };
      const rectFillStroke = (x, ry, w, h, fr, fg, fb, sr, sg, sb, lw = 0.8) => {
        pushCmd(`${fr.toFixed(3)} ${fg.toFixed(3)} ${fb.toFixed(3)} rg ${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG ${lw.toFixed(2)} w ${x.toFixed(1)} ${ry.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B`);
      };
      const drawLine = (x1, y1, x2, y2, r, g, b, lw = 0.8, dashed = false) => {
        const dashCmd = dashed ? '[2 2] 0 d ' : '[] 0 d ';
        pushCmd(`q ${dashCmd}${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S Q`);
      };
      const drawCircle = (cx, cy, rad, fr, fg, fb, sr = 1, sg = 1, sb = 1, lw = 1.2) => {
        const k = 0.5522847498 * rad;
        pushCmd(`${fr.toFixed(3)} ${fg.toFixed(3)} ${fb.toFixed(3)} rg ${sr.toFixed(3)} ${sg.toFixed(3)} ${sb.toFixed(3)} RG ${lw.toFixed(2)} w`);
        pushCmd(`${(cx + rad).toFixed(2)} ${cy.toFixed(2)} m`);
        pushCmd(`${(cx + rad).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + rad).toFixed(2)} ${cx.toFixed(2)} ${(cy + rad).toFixed(2)} c`);
        pushCmd(`${(cx - k).toFixed(2)} ${(cy + rad).toFixed(2)} ${(cx - rad).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - rad).toFixed(2)} ${cy.toFixed(2)} c`);
        pushCmd(`${(cx - rad).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - rad).toFixed(2)} ${cx.toFixed(2)} ${(cy - rad).toFixed(2)} c`);
        pushCmd(`${(cx + k).toFixed(2)} ${(cy - rad).toFixed(2)} ${(cx + rad).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + rad).toFixed(2)} ${cy.toFixed(2)} c B`);
      };
      const addText = (x, ty, font, size, r, g, b, text) => {
        const bytes = toPdfWinAnsiBytes(text);
        let hex = '';
        for (const byte of bytes) hex += byte.toString(16).padStart(2, '0');
        pushCmd(`BT /${font} ${size.toFixed(1)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${ty.toFixed(1)} Tm <${hex}> Tj ET`);
      };

      const drawPageTopBanner = (isFirstPage) => {
        if (isFirstPage) {
          // Banner clínico principal con acento dorado y azul marino
          rectFill(marginX, topY - 48, contentW, 56, 0.059, 0.090, 0.165);
          rectFill(marginX, topY - 48, 5, 56, accentRGB[0], accentRGB[1], accentRGB[2]);
          rectFill(marginX, topY - 48, contentW, 2.5, 0.898, 0.651, 0.196);
          addText(marginX + 16, topY - 12, 'F2', 14.5, 0.980, 0.988, 0.996, docTitle);
          addText(marginX + 16, topY - 27, 'F1', 8.5, 0.796, 0.835, 0.882, docSubtitle);
          addText(marginX + 16, topY - 40, 'F2', 7.5, 0.961, 0.776, 0.365, 'OMNITASK  |  ORGANIZACION PERSONAL Y FAMILIAR');
          y = topY - 64;
        } else {
          rectFill(marginX, topY - 16, contentW, 22, 0.094, 0.141, 0.227);
          rectFill(marginX, topY - 16, 4, 22, accentRGB[0], accentRGB[1], accentRGB[2]);
          addText(marginX + 12, topY - 8, 'F2', 8.5, 0.945, 0.961, 0.976, docTitle);
          addText(pageW - marginX - 145, topY - 8, 'F1', 7.5, 0.710, 0.769, 0.839, docSubtitle.slice(0, 32));
          y = topY - 30;
        }
      };

      const ensureSpace = (neededH) => {
        if (y - neededH < bottomY) {
          pages.push([]);
          drawPageTopBanner(false);
        }
      };

      drawPageTopBanner(true);

      const addSectionHeader = (title, badgeText = '', rgb = [0.059, 0.463, 0.431]) => {
        ensureSpace(34);
        y -= 4;
        rectFill(marginX, y - 16, contentW, 21, 0.945, 0.961, 0.976);
        rectFill(marginX, y - 16, 4, 21, rgb[0], rgb[1], rgb[2]);
        addText(marginX + 11, y - 9, 'F2', 10, 0.059, 0.090, 0.165, title);
        if (badgeText) {
          const bLen = Math.max(44, String(badgeText).length * 4.4 + 12);
          rectFill(pageW - marginX - bLen - 6, y - 13.5, bLen, 15, rgb[0], rgb[1], rgb[2]);
          addText(pageW - marginX - bLen, y - 9, 'F2', 7.5, 1, 1, 1, badgeText);
        }
        y -= 24;
      };

      const addKpiRow = (cards) => {
        if (!cards || !cards.length) return;
        ensureSpace(46);
        const gap = 8;
        const n = cards.length;
        const cardW = (contentW - gap * (n - 1)) / n;
        const cardH = 38;
        cards.forEach((c, idx) => {
          const cx = marginX + idx * (cardW + gap);
          const cy = y - cardH;
          const col = c.color || [0.078, 0.455, 0.690];
          rectFillStroke(cx, cy, cardW, cardH, 0.976, 0.984, 0.992, 0.820, 0.859, 0.902, 0.7);
          rectFill(cx, cy + cardH - 3, cardW, 3, col[0], col[1], col[2]);
          addText(cx + 8, cy + cardH - 13, 'F2', 7.2, 0.392, 0.455, 0.545, String(c.label || '').toUpperCase().slice(0, 26));
          addText(cx + 8, cy + 14, 'F2', 11.5, col[0], col[1], col[2], String(c.value || '0').slice(0, 22));
          if (c.sub) {
            addText(cx + 8, cy + 4.5, 'F1', 6.8, 0.455, 0.518, 0.604, String(c.sub).slice(0, 28));
          }
        });
        y -= (cardH + 10);
      };

      const addProgressBar = (label, current, total, rgb = [0.063, 0.627, 0.431]) => {
        ensureSpace(26);
        const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
        addText(marginX + 2, y - 6, 'F2', 8.2, 0.118, 0.161, 0.231, label);
        addText(pageW - marginX - 95, y - 6, 'F2', 8.2, rgb[0], rgb[1], rgb[2], `${current} / ${total} (${pct}%)`);
        const barY = y - 16;
        rectFillStroke(marginX, barY, contentW, 7, 0.910, 0.929, 0.953, 0.800, 0.835, 0.882, 0.5);
        if (pct > 0) {
          rectFill(marginX, barY, Math.max(4, (contentW * pct) / 100), 7, rgb[0], rgb[1], rgb[2]);
        }
        y -= 23;
      };

      const addTable = (headers, rows, colWidths, accent = [0.078, 0.325, 0.533]) => {
        ensureSpace(32);
        const rowH = 15.5;
        const drawHeader = () => {
          rectFill(marginX, y - rowH, contentW, rowH, accent[0], accent[1], accent[2]);
          let hx = marginX + 6;
          headers.forEach((h, idx) => {
            addText(hx, y - 10.8, 'F2', 7.8, 1, 1, 1, String(h || ''));
            hx += colWidths[idx];
          });
          y -= rowH;
        };
        drawHeader();
        if (!rows || !rows.length) {
          rectFillStroke(marginX, y - rowH, contentW, rowH, 0.984, 0.988, 0.996, 0.855, 0.886, 0.922, 0.5);
          addText(marginX + 8, y - 10.5, 'F1', 8, 0.455, 0.518, 0.604, 'Sin registros en este apartado.');
          y -= (rowH + 8);
          return;
        }
        rows.forEach((r, rIdx) => {
          if (y - rowH < bottomY) {
            pages.push([]);
            drawPageTopBanner(false);
            drawHeader();
          }
          const bg = rIdx % 2 === 0 ? [1, 1, 1] : [0.961, 0.973, 0.988];
          rectFillStroke(marginX, y - rowH, contentW, rowH, bg[0], bg[1], bg[2], 0.863, 0.894, 0.929, 0.45);
          let cx = marginX + 6;
          r.forEach((cell, cIdx) => {
            const w = colWidths[cIdx] || 80;
            const maxCh = Math.max(6, Math.floor((w - 8) / 4.2));
            const isObj = cell && typeof cell === 'object';
            const txt = String(isObj ? (cell.text || '') : (cell ?? '')).replace(/\s+/g, ' ').trim();
            const clipped = txt.length > maxCh ? txt.slice(0, maxCh - 2) + '..' : txt;
            const fnt = isObj && cell.bold ? 'F2' : 'F1';
            const col = (isObj && cell.color) ? cell.color : [0.118, 0.161, 0.231];
            addText(cx, y - 10.6, fnt, 7.8, col[0], col[1], col[2], clipped);
            cx += w;
          });
          y -= rowH;
        });
        y -= 8;
      };

      const addLineChart = (title, unit, points, strokeRGB = [0.024, 0.580, 0.635], fillRGB = [0.878, 0.949, 0.996], boxX = null, boxY = null, boxW = null, boxH = null) => {
        const standalone = boxX === null;
        const x0 = standalone ? marginX : boxX;
        const w0 = standalone ? contentW : boxW;
        const h0 = standalone ? 115 : boxH;
        if (standalone) ensureSpace(h0 + 10);
        const yTop = standalone ? y : boxY;
        const yBot = yTop - h0;

        rectFillStroke(x0, yBot, w0, h0, 0.988, 0.992, 0.998, 0.812, 0.855, 0.906, 0.7);
        rectFill(x0, yTop - 16, w0, 16, 0.937, 0.957, 0.980);
        addText(x0 + 8, yTop - 11.2, 'F2', 8, 0.059, 0.090, 0.165, title);

        const validPts = (points || []).filter(p => Number.isFinite(p.val));
        if (!validPts.length) {
          addText(x0 + 12, yBot + h0 / 2 - 4, 'F1', 8, 0.455, 0.518, 0.604, 'Sin mediciones registradas para graficar.');
          if (standalone) y -= (h0 + 8);
          return;
        }

        const padL = 34;
        const padR = 14;
        const padT = 26;
        const padB = 20;
        const plotX = x0 + padL;
        const plotY = yBot + padB;
        const plotW = Math.max(40, w0 - padL - padR);
        const plotH = Math.max(30, h0 - padT - padB);

        const vals = validPts.map(p => p.val);
        let minV = Math.min(...vals);
        let maxV = Math.max(...vals);
        if (minV === maxV) {
          minV = Math.max(0, minV - 1);
          maxV = maxV + 1;
        } else {
          const sp = (maxV - minV) * 0.15;
          minV = Math.max(0, minV - sp);
          maxV = maxV + sp;
        }

        // Ejes y grillas horizontales
        for (let g = 0; g <= 3; g++) {
          const ratio = g / 3;
          const gy = plotY + ratio * plotH;
          const gv = (minV + ratio * (maxV - minV)).toFixed(1);
          drawLine(plotX, gy, plotX + plotW, gy, 0.820, 0.859, 0.902, 0.5, g > 0);
          addText(x0 + 4, gy - 2.5, 'F1', 6.5, 0.392, 0.455, 0.545, gv);
        }

        const coords = validPts.map((p, i) => {
          const px = validPts.length === 1 ? plotX + plotW / 2 : plotX + (i / (validPts.length - 1)) * plotW;
          const py = plotY + ((p.val - minV) / (maxV - minV || 1)) * plotH;
          return { x: px, y: py, val: p.val, label: p.label || '' };
        });

        // Área sombreada bajo la curva
        if (coords.length > 1) {
          let areaCmd = `${fillRGB[0].toFixed(3)} ${fillRGB[1].toFixed(3)} ${fillRGB[2].toFixed(3)} rg ${coords[0].x.toFixed(1)} ${plotY.toFixed(1)} m `;
          coords.forEach(pt => { areaCmd += `${pt.x.toFixed(1)} ${pt.y.toFixed(1)} l `; });
          areaCmd += `${coords[coords.length - 1].x.toFixed(1)} ${plotY.toFixed(1)} l h f`;
          pushCmd(areaCmd);

          // Línea de tendencia
          let lineCmd = `${strokeRGB[0].toFixed(3)} ${strokeRGB[1].toFixed(3)} ${strokeRGB[2].toFixed(3)} RG 1.8 w ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)} m `;
          for (let i = 1; i < coords.length; i++) {
            lineCmd += `${coords[i].x.toFixed(1)} ${coords[i].y.toFixed(1)} l `;
          }
          lineCmd += 'S';
          pushCmd(lineCmd);
        }

        // Puntos, valores y etiquetas eje X
        const stepLbl = Math.max(1, Math.ceil(coords.length / 8));
        coords.forEach((pt, idx) => {
          drawCircle(pt.x, pt.y, 2.8, strokeRGB[0], strokeRGB[1], strokeRGB[2], 1, 1, 1, 1);
          if (coords.length <= 10 || idx === 0 || idx === coords.length - 1 || idx % stepLbl === 0) {
            addText(pt.x - 10, pt.y + 5.5, 'F2', 6.8, 0.059, 0.090, 0.165, `${pt.val}${unit}`);
          }
          if (idx % stepLbl === 0 || idx === coords.length - 1) {
            const shortL = String(pt.label).slice(0, 7);
            addText(pt.x - 10, yBot + 5.5, 'F1', 6.3, 0.333, 0.388, 0.471, shortL);
          }
        });

        if (standalone) y -= (h0 + 8);
      };

      const addBarChart = (title, unit, bars, barRGB = [0.231, 0.510, 0.965], boxX = null, boxY = null, boxW = null, boxH = null) => {
        const standalone = boxX === null;
        const x0 = standalone ? marginX : boxX;
        const w0 = standalone ? contentW : boxW;
        const h0 = standalone ? 105 : boxH;
        if (standalone) ensureSpace(h0 + 10);
        const yTop = standalone ? y : boxY;
        const yBot = yTop - h0;

        rectFillStroke(x0, yBot, w0, h0, 0.988, 0.992, 0.998, 0.812, 0.855, 0.906, 0.7);
        rectFill(x0, yTop - 16, w0, 16, 0.937, 0.957, 0.980);
        addText(x0 + 8, yTop - 11.2, 'F2', 8, 0.059, 0.090, 0.165, title);

        const items = (bars || []).slice(-10);
        if (!items.length || items.every(b => !(b.val > 0))) {
          addText(x0 + 12, yBot + h0 / 2 - 4, 'F1', 8, 0.455, 0.518, 0.604, 'Sin datos recientes para graficar.');
          if (standalone) y -= (h0 + 8);
          return;
        }

        const padL = 28;
        const padR = 10;
        const padT = 26;
        const padB = 18;
        const plotX = x0 + padL;
        const plotY = yBot + padB;
        const plotW = Math.max(40, w0 - padL - padR);
        const plotH = Math.max(30, h0 - padT - padB);
        const maxV = Math.max(...items.map(b => Number(b.val) || 0), 1);

        for (let g = 0; g <= 2; g++) {
          const ratio = g / 2;
          const gy = plotY + ratio * plotH;
          const gv = Math.round(ratio * maxV);
          drawLine(plotX, gy, plotX + plotW, gy, 0.835, 0.867, 0.910, 0.45, g > 0);
          addText(x0 + 4, gy - 2.5, 'F1', 6.3, 0.392, 0.455, 0.545, String(gv));
        }

        const slotW = plotW / items.length;
        const barW = Math.min(22, Math.max(6, slotW * 0.58));

        items.forEach((b, idx) => {
          const v = Number(b.val) || 0;
          const bh = Math.max(v > 0 ? 3 : 0, (v / maxV) * plotH);
          const bx = plotX + idx * slotW + (slotW - barW) / 2;
          const col = b.color || barRGB;
          if (bh > 0) {
            rectFill(bx, plotY, barW, bh, col[0], col[1], col[2]);
            addText(bx - 1, plotY + bh + 3, 'F2', 6.3, 0.118, 0.161, 0.231, `${v}${unit}`);
          }
          addText(bx - 2, yBot + 5.5, 'F1', 6, 0.333, 0.388, 0.471, String(b.label || '').slice(0, 6));
        });

        if (standalone) y -= (h0 + 8);
      };

      const addSideBySideCharts = (leftCfg, rightCfg) => {
        const h0 = 108;
        ensureSpace(h0 + 10);
        const gap = 10;
        const halfW = (contentW - gap) / 2;
        if (leftCfg.type === 'line') {
          addLineChart(leftCfg.title, leftCfg.unit, leftCfg.data, leftCfg.stroke, leftCfg.fill, marginX, y, halfW, h0);
        } else {
          addBarChart(leftCfg.title, leftCfg.unit, leftCfg.data, leftCfg.color, marginX, y, halfW, h0);
        }
        if (rightCfg.type === 'line') {
          addLineChart(rightCfg.title, rightCfg.unit, rightCfg.data, rightCfg.stroke, rightCfg.fill, marginX + halfW + gap, y, halfW, h0);
        } else {
          addBarChart(rightCfg.title, rightCfg.unit, rightCfg.data, rightCfg.color, marginX + halfW + gap, y, halfW, h0);
        }
        y -= (h0 + 10);
      };

      const addMedicalDisclaimerBox = () => {
        ensureSpace(34);
        rectFillStroke(marginX, y - 28, contentW, 28, 0.996, 0.969, 0.898, 0.961, 0.620, 0.043, 0.6);
        addText(marginX + 8, y - 11, 'F2', 7.5, 0.573, 0.251, 0.055, 'NOTA INFORMATIVA:');
        addText(marginX + 8, y - 21.5, 'F1', 7.2, 0.471, 0.208, 0.059, 'Resumen generado desde OmniTask con los registros diarios de crecimiento, vacunas, alimentacion y cuidados del bebe.');
        y -= 34;
      };

      const buildBlob = () => {
        const totalPages = pages.length;
        for (let i = 0; i < totalPages; i++) {
          const footerLeft = 'OmniTask  |  Resumen Personal y Familiar';
          const footerRight = `Pagina ${i + 1} de ${totalPages}`;
          const bytesL = toPdfWinAnsiBytes(footerLeft);
          const bytesR = toPdfWinAnsiBytes(footerRight);
          let hexL = '', hexR = '';
          for (const b of bytesL) hexL += b.toString(16).padStart(2, '0');
          for (const b of bytesR) hexR += b.toString(16).padStart(2, '0');
          pages[i].push(`0.820 0.859 0.902 RG 0.6 w ${marginX} 34 m ${(pageW - marginX).toFixed(1)} 34 l S`);
          pages[i].push(`BT /F1 7.8 Tf 0.392 0.455 0.545 rg 1 0 0 1 ${marginX} 22 Tm <${hexL}> Tj ET`);
          pages[i].push(`BT /F2 7.8 Tf 0.118 0.161 0.231 rg 1 0 0 1 ${(pageW - marginX - 68).toFixed(1)} 22 Tm <${hexR}> Tj ET`);
        }

        const objects = [];
        const addObj = (body) => {
          objects.push(body);
          return objects.length;
        };

        const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        const pagesId = addObj('');
        const pageIds = [];

        for (const cmds of pages) {
          const stream = cmds.join('\n');
          const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
          const pageId = addObj(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`);
          pageIds.push(pageId);
        }
        objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
        const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

        let pdf = '%PDF-1.4\n';
        const offsets = [0];
        for (let i = 0; i < objects.length; i++) {
          offsets.push(pdf.length);
          pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
        }
        const xrefPos = pdf.length;
        pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i < offsets.length; i++) {
          pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
        }
        pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

        const outBytes = new Uint8Array(pdf.length);
        for (let i = 0; i < pdf.length; i++) outBytes[i] = pdf.charCodeAt(i) & 0xFF;
        return new Blob([outBytes], { type: 'application/pdf' });
      };

      return {
        addSectionHeader,
        addKpiRow,
        addProgressBar,
        addTable,
        addLineChart,
        addBarChart,
        addSideBySideCharts,
        addMedicalDisclaimerBox,
        buildBlob
      };
    }

    function appendBabyClinicalSectionsToPdf(pdf, baby, indexLabel = '') {
      if (!baby) return;
      const prof = baby.profile || {};
      const health = baby.health || {};
      const feeding = baby.feeding || {};
      const diapers = baby.diapers || {};
      const sleep = baby.sleep || {};
      const growth = Array.isArray(baby.growth) ? baby.growth.slice() : [];
      const vaccines = Array.isArray(health.vaccines) ? health.vaccines : [];
      const medControls = Array.isArray(health.medicalControls) ? health.medicalControls.slice() : [];
      const babyMeds = Array.isArray(health.medications) ? health.medications : [];
      const milestones = (baby.development && Array.isArray(baby.development.milestones)) ? baby.development.milestones : [];

      const bName = (prof.name && prof.name.trim()) ? prof.name.trim() : (prof.placeholderLabel || `Bebe ${indexLabel || 1}`);
      let ageStr = 'Sin fecha de nacimiento';
      if (prof.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(prof.birthDate)) {
        const [by, bm, bd] = prof.birthDate.split('-').map(Number);
        const bDate = new Date(by, bm - 1, bd);
        const now = new Date();
        const diffDays = Math.max(0, Math.floor((now - bDate) / 86400000));
        const months = Math.floor(diffDays / 30.4375);
        const remDays = Math.round(diffDays - months * 30.4375);
        ageStr = months > 0 ? `${months} mes(es) y ${remDays} dia(s) (${diffDays} dias)` : `${diffDays} dias`;
      }

      const lastG = growth.length > 0 ? growth[growth.length - 1] : null;
      const latestWeight = (lastG && lastG.weight) ? `${lastG.weight} kg` : (health.weightKg ? `${health.weightKg} kg` : 'Sin reg.');
      const latestHeight = (lastG && lastG.height) ? `${lastG.height} cm` : (health.heightCm ? `${health.heightCm} cm` : 'Sin reg.');
      const latestHead = (lastG && lastG.head) ? `${lastG.head} cm` : (health.headCm ? `${health.headCm} cm` : 'Sin reg.');

      pdf.addSectionHeader(
        `RESUMEN DEL BEBE: ${bName.toUpperCase()}`,
        prof.birthDate ? `NAC: ${prof.birthDate}` : 'PERFIL DEL BEBE',
        [0.012, 0.412, 0.631]
      );

      pdf.addKpiRow([
        { label: 'Edad Actual', value: ageStr.split(' (')[0], sub: prof.birthDate ? `F. Nac: ${prof.birthDate}` : 'Completar en perfil', color: [0.012, 0.412, 0.631] },
        { label: 'Ultimo Peso', value: latestWeight, sub: lastG && lastG.date ? `Medido: ${lastG.date}` : 'Sin mediciones', color: [0.020, 0.588, 0.412] },
        { label: 'Ultima Talla', value: latestHeight, sub: `Perim. Cefalico: ${latestHead}`, color: [0.490, 0.231, 0.929] },
        { label: 'Grupo y Alergias', value: prof.bloodType || 'S/I', sub: prof.allergies ? `Alergia: ${prof.allergies}` : 'Sin alergias reg.', color: [0.882, 0.114, 0.282] }
      ]);

      // 1. Curvas de Crecimiento (Peso, Talla y Perímetro Cefálico)
      const weightPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.weight) })).filter(p => Number.isFinite(p.val));
      const heightPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.height) })).filter(p => Number.isFinite(p.val));
      const headPts = growth.map((g, i) => ({ label: g.label || g.date || `M${i + 1}`, val: parseFloat(g.head) })).filter(p => Number.isFinite(p.val));

      pdf.addSectionHeader('CURVAS DE CRECIMIENTO (PESO, TALLA Y PERIMETRO)', `${growth.length} MEDICIONES`, [0.020, 0.588, 0.412]);
      pdf.addSideBySideCharts(
        { type: 'line', title: 'Evolucion de Peso (kg)', unit: 'kg', data: weightPts, stroke: [0.012, 0.518, 0.780], fill: [0.878, 0.949, 0.996] },
        { type: 'line', title: 'Evolucion de Talla / Estatura (cm)', unit: 'cm', data: heightPts, stroke: [0.020, 0.588, 0.412], fill: [0.820, 0.980, 0.900] }
      );
      if (headPts.length > 0) {
        pdf.addLineChart('Evolucion de Perimetro Cefalico (cm)', 'cm', headPts, [0.576, 0.200, 0.918], [0.953, 0.910, 1.000]);
      }

      if (growth.length > 0) {
        const growthRows = growth.slice().reverse().map((g, idx, arr) => {
          const prev = arr[idx + 1];
          const wDiff = (prev && Number.isFinite(parseFloat(g.weight)) && Number.isFinite(parseFloat(prev.weight)))
            ? `${(parseFloat(g.weight) - parseFloat(prev.weight)) >= 0 ? '+' : ''}${(parseFloat(g.weight) - parseFloat(prev.weight)).toFixed(2)} kg`
            : 'Base';
          return [
            g.date || '-',
            { text: g.label || 'Control', bold: true },
            g.weight ? `${g.weight} kg` : '-',
            g.height ? `${g.height} cm` : '-',
            g.head ? `${g.head} cm` : '-',
            { text: wDiff, bold: true, color: wDiff.startsWith('+') ? [0.020, 0.588, 0.412] : [0.278, 0.333, 0.412] }
          ];
        });
        pdf.addTable(
          ['Fecha', 'Control / Edad', 'Peso (kg)', 'Talla (cm)', 'P. Cefalico', 'Variacion Peso'],
          growthRows,
          [75, 115, 80, 80, 85, 88],
          [0.012, 0.412, 0.631]
        );
      }

      // 2. Esquema de Vacunación PNI MINSAL
      const doneVax = vaccines.filter(v => v && v.done).length;
      pdf.addSectionHeader('VACUNAS REGISTRADAS', `${doneVax}/${vaccines.length} APLICADAS`, [0.059, 0.463, 0.431]);
      pdf.addProgressBar('Progreso del Calendario de Vacunacion', doneVax, vaccines.length, [0.059, 0.463, 0.431]);

      const vaxRows = vaccines.map(v => [
        { text: v.age || '-', bold: true },
        v.name || 'Vacuna',
        v.done
          ? { text: 'APLICADA', bold: true, color: [0.020, 0.588, 0.412] }
          : { text: 'Pendiente', color: [0.706, 0.325, 0.035] },
        v.date || '-',
        [v.location, v.notes].filter(Boolean).join(' | ') || '-'
      ]);
      pdf.addTable(
        ['Edad', 'Vacuna', 'Estado', 'Fecha', 'Lugar / Notas'],
        vaxRows,
        [62, 175, 65, 68, 153],
        [0.059, 0.463, 0.431]
      );

      // 3. Gráficos de Alimentación, Sueño y Pañales (últimos 7 días con registros)
      const feedEntries = Array.isArray(feeding.entries) ? feeding.entries : [];
      const sleepEntries = Array.isArray(sleep.entries) ? sleep.entries : [];
      const diaperEntries = Array.isArray(diapers.entries) ? diapers.entries : [];

      const getEntryDay = (it) => (it && typeof it.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(it.date)) ? it.date : '';
      const allCareDates = [...new Set([
        ...feedEntries.map(getEntryDay),
        ...sleepEntries.map(getEntryDay),
        ...diaperEntries.map(getEntryDay)
      ].filter(Boolean))].sort().slice(-7);

      const milkByDay = allCareDates.map(d => {
        const ml = feedEntries.filter(f => getEntryDay(f) === d && f.kind === 'milk').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
        return { label: d.slice(5), val: ml };
      });
      const sleepByDay = allCareDates.map(d => {
        const mins = sleepEntries.filter(s => getEntryDay(s) === d).reduce((acc, s) => acc + (typeof window.getBabySleepEntryMinutes === 'function' ? window.getBabySleepEntryMinutes(s) : (Number(s.durationMin) || 0)), 0);
        return { label: d.slice(5), val: Math.round((mins / 60) * 10) / 10 };
      });

      const totalMilkMl = feedEntries.filter(f => f && f.kind === 'milk').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
      const totalWaterMl = feedEntries.filter(f => f && f.kind === 'water').reduce((s, f) => s + (Number(f.amountMl) || 0), 0);
      const totalSolid = feedEntries.filter(f => f && f.kind === 'solid').length;
      const wetCount = diaperEntries.filter(d => d && d.type === 'Mojado').length;
      const dirtyCount = diaperEntries.filter(d => d && d.type === 'Sucio').length;
      const bothCount = diaperEntries.filter(d => d && d.type === 'Ambos').length;

      pdf.addSectionHeader('CUIDADOS DIARIOS: ALIMENTACION, SUENO Y PANALES', 'RESUMEN DIARIO', [0.851, 0.467, 0.024]);
      pdf.addKpiRow([
        { label: 'Tomas de Leche', value: `${totalMilkMl} ml`, sub: `${feedEntries.filter(f => f && f.kind === 'milk').length} tomas reg.`, color: [0.012, 0.518, 0.780] },
        { label: 'Comida y Agua', value: `${totalSolid} comidas`, sub: `Agua: ${totalWaterMl} ml`, color: [0.851, 0.467, 0.024] },
        { label: 'Cambios de Panal', value: `${diaperEntries.length} cambios`, sub: `Moj:${wetCount} Suc:${dirtyCount} Amb:${bothCount}`, color: [0.059, 0.463, 0.431] },
        { label: 'Sesiones de Sueno', value: `${sleepEntries.length} reg.`, sub: `Hitos logrados: ${milestones.filter(m => m && m.done).length}/${milestones.length}`, color: [0.310, 0.275, 0.898] }
      ]);

      if (allCareDates.length > 0) {
        pdf.addSideBySideCharts(
          { type: 'bar', title: 'Ingesta Diaria de Leche (ml - Ult. dias)', unit: '', data: milkByDay, color: [0.012, 0.518, 0.780] },
          { type: 'bar', title: 'Horas de Sueno por Dia (h - Ult. dias)', unit: 'h', data: sleepByDay, color: [0.388, 0.400, 0.945] }
        );
      }

      // 4. Controles Pediátricos y Medicamentos del Bebé
      pdf.addSectionHeader('CONTROLES Y MEDICAMENTOS DEL BEBE', `${medControls.length} CONTROLES`, [0.388, 0.400, 0.945]);
      const ctrlRows = medControls
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
        .map(c => [
          c.date || '-',
          c.time || '-',
          { text: ((c.type === 'otro' && c.customType) ? c.customType : ((window.BT_CONTROL_SPECIALTIES && window.BT_CONTROL_SPECIALTIES[c.type] && window.BT_CONTROL_SPECIALTIES[c.type].name) || c.customType || 'Control pediátrico')), bold: true },
          c.doctor || c.location || '-',
          c.attended ? { text: 'Realizado', bold: true, color: [0.020, 0.588, 0.412] } : { text: 'Programado', color: [0.012, 0.412, 0.631] },
          c.notes || '-'
        ]);
      pdf.addTable(
        ['Fecha', 'Hora', 'Especialidad / Motivo', 'Profesional / Centro', 'Estado', 'Indicaciones / Observaciones'],
        ctrlRows,
        [62, 42, 115, 105, 62, 137],
        [0.388, 0.400, 0.945]
      );

      if (babyMeds.length > 0) {
        const bMedRows = babyMeds.map(m => [
          { text: m.name || 'Medicamento', bold: true },
          formatMedicationDoseForPdf(m),
          m.frequency ? `Cada ${m.frequency} h` : '-',
          m.duration ? `${m.duration} días` : '-',
          m.startDate || '-',
          getMedicationEndDateKey(m.startDate, m.duration),
          m.notes || '-'
        ]);
        pdf.addTable(
          ['Medicamento', 'Dosis', 'Frecuencia', 'Duración', 'Inicio', 'Fin', 'Notas / Motivo'],
          bMedRows,
          [88, 112, 56, 48, 58, 58, 103],
          [0.012, 0.412, 0.631]
        );
      }

      pdf.addMedicalDisclaimerBox();
    }

    function exportBabyMedicalPDF() {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) { openPremiumPaywall('pdf'); return; }
      try {
        const now = new Date();
        const dateStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const exportedLabel = now.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
        const { store, baby } = getActiveBabyObjectSafe();
        const targetBaby = baby || (store && Array.isArray(store.babies) && store.babies[0]) || null;
        if (!targetBaby) {
          showToast('Sin datos del bebé', 'Registra primero los datos en el apartado Bebé.', 'fa-circle-exclamation', 'text-amber-400');
          return;
        }
        const bName = (targetBaby.profile && targetBaby.profile.name && targetBaby.profile.name.trim())
          ? targetBaby.profile.name.trim()
          : 'Bebe';

        const pdf = createVectorPdfBuilder(
          `RESUMEN DE CUIDADOS Y CRECIMIENTO - ${bName.toUpperCase()}`,
          `Exportado el ${exportedLabel}  |  Crecimiento, Vacunas, Alimentacion y Sueno`,
          [0.012, 0.412, 0.631]
        );

        appendBabyClinicalSectionsToPdf(pdf, targetBaby, 1);

        const blob = pdf.buildBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanSlug = bName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'bebe';
        a.download = `resumen_${cleanSlug}_${dateStr}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('PDF del Bebé Listo', 'Resumen con gráficos descargado correctamente.', 'fa-file-pdf', 'text-rose-400');
      } catch (error) {
        console.error('Error al exportar Ficha PDF del bebé:', error);
        showToast('Error al exportar', 'No se pudo generar el PDF del bebé.', 'fa-circle-exclamation', 'text-red-400');
      }
    }

    async function openPdfExportModal() {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) {
        if (typeof closeSettingsModal === 'function') closeSettingsModal();
        openPremiumPaywall('pdf');
        return;
      }
      if (typeof window.otEnsureModal === 'function' && window.otModalLoaders && window.otModalLoaders['pdf-export-modal']) {
        await window.otEnsureModal('pdf-export-modal', window.otModalLoaders['pdf-export-modal']);
      }
      const m = document.getElementById('pdf-export-modal');
      if (!m) {
        exportDataPDF();
        return;
      }
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closePdfExportModal() {
      const m = document.getElementById('pdf-export-modal');
      if (!m) return;
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function toggleAllPdfOptions(checked) {
      ['pdf-opt-events', 'pdf-opt-turns', 'pdf-opt-health', 'pdf-opt-baby'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = !!checked;
      });
    }

    function syncPdfAllCheckbox() {
      const ids = ['pdf-opt-events', 'pdf-opt-turns', 'pdf-opt-health', 'pdf-opt-baby'];
      const allChecked = ids.every(id => {
        const el = document.getElementById(id);
        return el ? el.checked : false;
      });
      const allEl = document.getElementById('pdf-opt-all');
      if (allEl) allEl.checked = allChecked;
    }

    function executePdfExportFromModal() {
      const incTurns = document.getElementById('pdf-opt-turns') ? document.getElementById('pdf-opt-turns').checked : true;
      const incEvents = document.getElementById('pdf-opt-events') ? document.getElementById('pdf-opt-events').checked : true;
      const incHealth = document.getElementById('pdf-opt-health') ? document.getElementById('pdf-opt-health').checked : true;
      const incBaby = document.getElementById('pdf-opt-baby') ? document.getElementById('pdf-opt-baby').checked : true;
      if (!incTurns && !incEvents && !incHealth && !incBaby) {
        showToast('Selecciona un apartado', 'Marca al menos una opción para generar el PDF.', 'fa-circle-exclamation', 'text-amber-400');
        return;
      }
      closePdfExportModal();
      if (incBaby && !incTurns && !incEvents && !incHealth) {
        exportBabyMedicalPDF();
        return;
      }
      exportDataPDF({ turns: incTurns, events: incEvents, health: incHealth, baby: incBaby });
    }

    function exportDataPDF(opts = null) {
      if (typeof canUseFeature === 'function' && !canUseFeature('pdf')) { openPremiumPaywall('pdf'); return; }
      try {
        const now = new Date();
        const dateStr = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
        const exportedLabel = now.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });

        const shiftRows = [];
        const eventRows = [];
        const dateRows = [];
        const shiftCountByType = {};
        let totalShiftMins = 0;

        const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const fmtLong = (d) => formatHealthControlDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
        const parseISO = (iso) => {
          const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
          return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
        };
        const buildOccurrence = (iso, isBday) => {
          const o = parseISO(iso);
          if (!o) return null;
          const occ = (year) => new Date(year, o.m, Math.min(o.d, new Date(year, o.m + 1, 0).getDate()));
          let nextYear = todayMid.getFullYear();
          if (occ(nextYear) < todayMid) nextYear++;
          const nextDate = occ(nextYear);
          const completed = nextYear - o.y - (nextDate.getTime() === todayMid.getTime() ? 0 : 1);
          const turning = nextYear - o.y;
          const nextISO = formatDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
          const isToday = nextDate.getTime() === todayMid.getTime();
          const daysLeft = Math.round((nextDate - todayMid) / 86400000);
          const nextTxt = fmtLong(nextISO);
          const ageTxt = completed < 0
            ? '-'
            : (isBday ? `${completed} ${completed === 1 ? 'año' : 'años'}` : `${completed} ${completed === 1 ? 'aniversario' : 'aniversarios'}`);
          return { nextDate, nextTxt, ageTxt };
        };
        const seenDates = new Set();
        const noteStats = {};

        Object.keys(dayDataMap || {}).sort().forEach(dateKey => {
          const items = Array.isArray(dayDataMap[dateKey]) ? dayDataMap[dateKey] : [];
          items.forEach(item => {
            if (!item) return;
            const titleTxt = item.title || item.text || '';
            if (item.isShift) {
              const tName = String(titleTxt || 'Turno').trim();
              shiftCountByType[tName] = (shiftCountByType[tName] || 0) + 1;
              const mins = (Number(item.hours) || 0) * 60 + (Number(item.mins) || 0);
              totalShiftMins += mins;
              const scheduleStr = item.shiftStatus
                ? item.shiftType || item.shiftStatus
                : ((item.shiftStart || item.shiftEnd) ? `${item.shiftStart || '--:--'} a ${item.shiftEnd || '--:--'}` : (item.shiftType || 'Regular'));
              const durStr = mins > 0 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : '-';
              shiftRows.push([
                dateKey,
                { text: tName, bold: true },
                scheduleStr,
                durStr,
                item.description || '-'
              ]);
            } else {
              const types = Array.isArray(item.eventTypes) ? item.eventTypes : [];
              const isBday = !!item.isBirthday || types.includes('birthday');
              const isAnniv = !!item.isAnniversary || types.includes('anniversary');
              let handled = false;
              if (isBday && item.birthDate) {
                handled = true;
                const key = `b|${String(titleTxt).trim().toLowerCase()}|${item.birthDate}`;
                if (!seenDates.has(key)) {
                  seenDates.add(key);
                  const occ = buildOccurrence(item.birthDate, true);
                  if (occ) dateRows.push({ sort: occ.nextDate.getTime(), row: [
                    { text: 'Cumpleaños', bold: true, color: [0.851, 0.467, 0.024] },
                    { text: titleTxt || 'Sin título', bold: true },
                    fmtLong(item.birthDate),
                    occ.ageTxt,
                    occ.nextTxt
                  ] });
                }
              }
              if (isAnniv && item.anniversaryDate) {
                handled = true;
                const key = `a|${String(titleTxt).trim().toLowerCase()}|${item.anniversaryDate}`;
                if (!seenDates.has(key)) {
                  seenDates.add(key);
                  const occ = buildOccurrence(item.anniversaryDate, false);
                  if (occ) dateRows.push({ sort: occ.nextDate.getTime(), row: [
                    { text: 'Aniversario', bold: true, color: [0.059, 0.463, 0.431] },
                    { text: titleTxt || 'Sin título', bold: true },
                    fmtLong(item.anniversaryDate),
                    occ.ageTxt,
                    occ.nextTxt
                  ] });
                }
              }
              if (!handled && !isBday && !isAnniv) {
                if (dateKey <= dateStr) {
                  const nKey = String(titleTxt || 'Sin título').trim().toLowerCase();
                  if (!noteStats[nKey]) {
                    noteStats[nKey] = { title: String(titleTxt || 'Sin título').trim(), kind: item.isEvent ? 'Evento' : 'Nota', count: 0, first: dateKey, last: dateKey };
                  }
                  const st = noteStats[nKey];
                  st.count++;
                  if (dateKey < st.first) st.first = dateKey;
                  if (dateKey > st.last) st.last = dateKey;
                }
              }
            }
          });
        });
        Object.values(noteStats)
          .sort((x, y) => y.count - x.count || x.title.localeCompare(y.title))
          .forEach(st => eventRows.push([
            { text: st.title, bold: true },
            { text: st.kind, color: [0.059, 0.463, 0.431] },
            { text: String(st.count), bold: true },
            st.first,
            st.last
          ]));
        dateRows.sort((x, y) => x.sort - y.sort);
        const dateTableRows = dateRows.map(r => r.row);

        const ctrlList = (Array.isArray(healthControls) ? [...healthControls] : [])
          .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const ctrlRows = ctrlList.map(c => [
          c.date || '-',
          c.time || '-',
          { text: c.person || 'Sin nombre', bold: true },
          formatHealthControlTypes(c) || c.name || 'Control',
          c.location || '-',
          c.notes || '-'
        ]);

        const medList = Array.isArray(medications) ? medications : [];
        const medRows = medList.map(m => [
          { text: m.person || 'Sin paciente', bold: true },
          m.name || 'Medicamento',
          formatMedicationDoseForPdf(m),
          m.frequency ? `Cada ${m.frequency} h` : '-',
          m.duration ? `${m.duration} días` : '-',
          m.startDate || '-',
          getMedicationEndDateKey(m.startDate, m.duration),
          m.notes || '-'
        ]);

        const incTurns = !opts || opts.turns !== false;
        const incEvents = !opts || opts.events !== false;
        const incHealth = !opts || opts.health !== false;
        const incBaby = !opts || opts.baby !== false;

        const selectedLabels = [];
        if (incTurns) selectedLabels.push('Turnos');
        if (incEvents) selectedLabels.push('Eventos y Notas');
        if (incHealth) selectedLabels.push('Salud');
        if (incBaby) selectedLabels.push('Bebé');
        const singleSection = selectedLabels.length === 1;
        const fileTag = singleSection
          ? '_' + selectedLabels[0].toLowerCase().replace(/ y /g, '_').replace(/[éÉ]/g, 'e').replace(/\s+/g, '_')
          : '';

        const pdf = createVectorPdfBuilder(
          singleSection ? `OMNITASK - ${selectedLabels[0].toUpperCase()}` : 'OMNITASK - RESUMEN GENERAL',
          `Exportado el ${exportedLabel}  |  ${selectedLabels.join(', ')}`,
          [0.059, 0.463, 0.431]
        );

        const totalShiftHours = Math.floor(totalShiftMins / 60);
        const kpiCards = [];
        if (incTurns) kpiCards.push({ label: 'Turnos Laborales', value: `${shiftRows.length} turnos`, sub: `${totalShiftHours} horas acumuladas`, color: [0.490, 0.231, 0.929] });
        if (incEvents) kpiCards.push({ label: 'Eventos y Notas', value: `${dateTableRows.length + eventRows.length} registros`, sub: `${dateTableRows.length} fechas especiales`, color: [0.851, 0.467, 0.024] });
        if (incHealth) {
          kpiCards.push({ label: 'Controles de Salud', value: `${ctrlRows.length} citas`, sub: `${ctrlList.length} registrados`, color: [0.231, 0.510, 0.965] });
          kpiCards.push({ label: 'Tratamientos Activos', value: `${medRows.length} med.`, sub: 'Modulo MiMedicina', color: [0.059, 0.463, 0.431] });
        }
        if (kpiCards.length > 0) {
          pdf.addSectionHeader(singleSection ? 'RESUMEN' : 'RESUMEN GENERAL', singleSection ? selectedLabels[0].toUpperCase() : 'VISTA GENERAL', [0.059, 0.463, 0.431]);
          pdf.addKpiRow(kpiCards);
        }

        if (incTurns) {
          const shiftBars = Object.entries(shiftCountByType).map(([k, v]) => ({ label: k.slice(0, 6), val: v }));
          if (shiftBars.length > 0) {
            pdf.addBarChart('Distribucion de Turnos Laborales por Tipo', '', shiftBars, [0.490, 0.231, 0.929]);
          }
          pdf.addSectionHeader('TURNOS LABORALES REGISTRADOS', `${shiftRows.length} REGISTROS`, [0.490, 0.231, 0.929]);
          pdf.addTable(
            ['Fecha', 'Turno', 'Horario / Modalidad', 'Duracion', 'Observaciones'],
            shiftRows.slice(-80),
            [68, 120, 120, 65, 150],
            [0.490, 0.231, 0.929]
          );
        }

        if (incHealth) {
          pdf.addSectionHeader('SALUD Y MIMEDICINA: CONTROLES Y TRATAMIENTOS', `${ctrlRows.length + medRows.length} REGISTROS`, [0.114, 0.306, 0.847]);
          pdf.addTable(
            ['Fecha', 'Hora', 'Paciente', 'Tipo de control', 'Lugar', 'Notas'],
            ctrlRows.slice(0, 50),
            [60, 38, 100, 90, 100, 135],
            [0.114, 0.306, 0.847]
          );
          if (medRows.length > 0) {
            pdf.addTable(
              ['Paciente', 'Medicamento', 'Dosis', 'Frecuencia', 'Duración', 'Inicio', 'Fin', 'Indicaciones'],
              medRows,
              [68, 80, 96, 50, 44, 54, 54, 77],
              [0.059, 0.463, 0.431]
            );
          }
        }

        if (incEvents) {
          pdf.addSectionHeader('CUMPLEAÑOS Y ANIVERSARIOS', `${dateTableRows.length} REGISTROS`, [0.851, 0.467, 0.024]);
          pdf.addTable(
            ['Tipo', 'Persona', 'Fecha inicial', 'Edad / Aniv.', 'Próxima fecha'],
            dateTableRows,
            [62, 100, 118, 78, 165],
            [0.851, 0.467, 0.024]
          );
          if (eventRows.length > 0) {
            pdf.addSectionHeader('RESUMEN HISTORICO DE NOTAS Y EVENTOS', `${eventRows.length} TITULOS`, [0.059, 0.463, 0.431]);
            pdf.addTable(
              ['Título', 'Tipo', 'Veces', 'Primer registro', 'Último registro'],
              eventRows,
              [190, 60, 50, 111, 112],
              [0.059, 0.463, 0.431]
            );
          }
        }

        if (incBaby) {
          const btStoreData = getBabyTrackerDataSafe();
          if (btStoreData && Array.isArray(btStoreData.babies) && btStoreData.babies.length > 0) {
            btStoreData.babies.forEach((babyObj, idx) => {
              appendBabyClinicalSectionsToPdf(pdf, babyObj, idx + 1);
            });
          }
        }

        const blob = pdf.buildBlob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte_omnitask${fileTag}_${dateStr}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('PDF Exportado', 'Reporte visual con gráficos descargado.', 'fa-file-pdf', 'text-rose-400');
      } catch (error) {
        console.error('Error al exportar PDF:', error);
        showToast('Error al exportar', 'No se pudo generar el archivo PDF.', 'fa-circle-exclamation', 'text-red-400');
      }
    }


window.exportBabyMedicalPDF = exportBabyMedicalPDF;
