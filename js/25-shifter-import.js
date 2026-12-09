// Módulo independiente: Importador nativo SQLite3 de Shifter
    function isSQLite3Buffer(buffer) {
      if (!buffer || buffer.byteLength < 100) return false;
      const magic = 'SQLite format 3\0';
      const u8 = new Uint8Array(buffer, 0, 16);
      for (let i = 0; i < 16; i++) {
        if (u8[i] !== magic.charCodeAt(i)) return false;
      }
      return true;
    }

    function parseSQLite3Tables(arrayBuffer) {
      const u8 = new Uint8Array(arrayBuffer);
      const dv = new DataView(arrayBuffer);
      if (!isSQLite3Buffer(arrayBuffer)) {
        throw new Error('El archivo no tiene formato SQLite 3 válido.');
      }
      let pageSize = dv.getUint16(16, false);
      if (pageSize === 1) pageSize = 65536;
      const reservedSpace = u8[20] || 0;
      const usableSize = pageSize - reservedSpace;
      const encodingCode = dv.getUint32(56, false); // 1=UTF-8, 2=UTF-16LE, 3=UTF-16BE
      const totalPages = Math.floor(u8.length / pageSize);

      function decodeText(bytes) {
        try {
          if (encodingCode === 2) return new TextDecoder('utf-16le').decode(bytes);
          if (encodingCode === 3) return new TextDecoder('utf-16be').decode(bytes);
          return new TextDecoder('utf-8').decode(bytes);
        } catch (e) {
          return String.fromCharCode.apply(null, bytes);
        }
      }

      function readVarint(buf, offset) {
        let val = 0;
        for (let i = 0; i < 8; i++) {
          const b = buf[offset + i];
          val = val * 128 + (b & 0x7f);
          if ((b & 0x80) === 0) return { value: val, length: i + 1 };
        }
        val = val * 256 + buf[offset + 8];
        return { value: val, length: 9 };
      }

      function readSignedInt(buf, offset, size) {
        if (size === 0) return 0;
        let val = (buf[offset] & 0x80) ? -1 : 0;
        for (let i = 0; i < size; i++) {
          val = val * 256 + buf[offset + i];
        }
        return val;
      }

      function assemblePayload(startOffset, totalSize) {
        const maxLocal = usableSize - 35;
        if (totalSize <= maxLocal) {
          return u8.subarray(startOffset, startOffset + totalSize);
        }
        const minLocal = Math.floor(((usableSize - 12) * 32) / 255) - 23;
        const surplus = minLocal + ((totalSize - minLocal) % (usableSize - 4));
        const localLen = surplus <= maxLocal ? surplus : minLocal;
        const out = new Uint8Array(totalSize);
        let written = Math.min(localLen, totalSize);
        out.set(u8.subarray(startOffset, startOffset + written), 0);
        let nextOverflow = dv.getUint32(startOffset + localLen, false);
        let guard = 0;
        while (written < totalSize && nextOverflow >= 1 && nextOverflow <= totalPages && guard < 1000) {
          guard++;
          const pOff = (nextOverflow - 1) * pageSize;
          const nextPtr = dv.getUint32(pOff, false);
          const chunkLen = Math.min(usableSize - 4, totalSize - written);
          out.set(u8.subarray(pOff + 4, pOff + 4 + chunkLen), written);
          written += chunkLen;
          nextOverflow = nextPtr;
        }
        return out;
      }

      function parseRecord(payload) {
        if (!payload || payload.length === 0) return [];
        const hInfo = readVarint(payload, 0);
        const headerSize = hInfo.value;
        let pos = hInfo.length;
        const serialTypes = [];
        while (pos < headerSize && pos < payload.length) {
          const st = readVarint(payload, pos);
          serialTypes.push(st.value);
          pos += st.length;
        }
        let dataPos = headerSize;
        const cols = [];
        for (let i = 0; i < serialTypes.length; i++) {
          const st = serialTypes[i];
          if (st === 0) cols.push(null);
          else if (st === 1) { cols.push(readSignedInt(payload, dataPos, 1)); dataPos += 1; }
          else if (st === 2) { cols.push(readSignedInt(payload, dataPos, 2)); dataPos += 2; }
          else if (st === 3) { cols.push(readSignedInt(payload, dataPos, 3)); dataPos += 3; }
          else if (st === 4) { cols.push(readSignedInt(payload, dataPos, 4)); dataPos += 4; }
          else if (st === 5) { cols.push(readSignedInt(payload, dataPos, 6)); dataPos += 6; }
          else if (st === 6) { cols.push(readSignedInt(payload, dataPos, 8)); dataPos += 8; }
          else if (st === 7) {
            const tmp = new DataView(payload.buffer, payload.byteOffset + dataPos, 8);
            cols.push(tmp.getFloat64(0, false));
            dataPos += 8;
          }
          else if (st === 8) cols.push(0);
          else if (st === 9) cols.push(1);
          else if (st >= 12) {
            const len = Math.floor((st - 12) / 2);
            const slice = payload.subarray(dataPos, dataPos + len);
            cols.push((st % 2 === 1) ? decodeText(slice) : slice);
            dataPos += len;
          } else {
            cols.push(null);
          }
        }
        return cols;
      }

      function readTableBTree(pageNum, visited = new Set()) {
        if (!pageNum || pageNum < 1 || pageNum > totalPages || visited.has(pageNum)) return [];
        visited.add(pageNum);
        const pageOff = (pageNum - 1) * pageSize;
        const hdrOff = pageNum === 1 ? pageOff + 100 : pageOff;
        const pageType = u8[hdrOff];
        const cellCount = dv.getUint16(hdrOff + 3, false);
        const rows = [];

        if (pageType === 0x05) {
          const rightMost = dv.getUint32(hdrOff + 8, false);
          const ptrBase = hdrOff + 12;
          for (let i = 0; i < cellCount; i++) {
            const cellOff = pageOff + dv.getUint16(ptrBase + i * 2, false);
            const childPage = dv.getUint32(cellOff, false);
            rows.push(...readTableBTree(childPage, visited));
          }
          rows.push(...readTableBTree(rightMost, visited));
        } else if (pageType === 0x0d) {
          const ptrBase = hdrOff + 8;
          for (let i = 0; i < cellCount; i++) {
            const cellOff = pageOff + dv.getUint16(ptrBase + i * 2, false);
            const pLen = readVarint(u8, cellOff);
            const rId = readVarint(u8, cellOff + pLen.length);
            const payloadStart = cellOff + pLen.length + rId.length;
            const payload = assemblePayload(payloadStart, pLen.value);
            const values = parseRecord(payload);
            rows.push({ rowid: rId.value, values });
          }
        }
        return rows;
      }

      function extractColumnNames(createSql) {
        if (!createSql) return [];
        const start = createSql.indexOf('(');
        const end = createSql.lastIndexOf(')');
        if (start === -1 || end <= start) return [];
        const body = createSql.slice(start + 1, end);
        const parts = [];
        let cur = '';
        let depth = 0;
        let inQuote = false;
        let quoteChar = '';
        for (let i = 0; i < body.length; i++) {
          const ch = body[i];
          if (inQuote) {
            cur += ch;
            if (ch === quoteChar) inQuote = false;
          } else if (ch === '"' || ch === "'" || ch === '`' || ch === '[') {
            inQuote = true;
            quoteChar = ch === '[' ? ']' : ch;
            cur += ch;
          } else if (ch === '(') {
            depth++;
            cur += ch;
          } else if (ch === ')') {
            depth = Math.max(0, depth - 1);
            cur += ch;
          } else if (ch === ',' && depth === 0) {
            parts.push(cur.trim());
            cur = '';
          } else {
            cur += ch;
          }
        }
        if (cur.trim()) parts.push(cur.trim());
        const cols = [];
        let pkIdx = -1;
        parts.forEach(def => {
          if (/^(PRIMARY|UNIQUE|FOREIGN|CHECK|CONSTRAINT)\b/i.test(def)) return;
          const m = def.match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([^\s(]+))/);
          if (m) {
            if (/\bINTEGER\s+PRIMARY\s+KEY\b/i.test(def)) pkIdx = cols.length;
            cols.push(m[1] || m[2] || m[3] || m[4]);
          }
        });
        return { cols, pkIdx };
      }

      const schemaRows = readTableBTree(1);
      const tables = {};
      schemaRows.forEach(r => {
        const [type, name, tblName, rootpage, sql] = r.values;
        if (type !== 'table' || !name || /^sqlite_|^android_metadata$|^room_master_table$/i.test(name)) return;
        const { cols: colNames, pkIdx } = extractColumnNames(sql);
        const rawRows = readTableBTree(Number(rootpage));
        tables[name] = rawRows.map(rr => {
          const obj = { _rowid: rr.rowid };
          rr.values.forEach((v, idx) => {
            const col = colNames[idx] || `col_${idx}`;
            obj[col] = (v === null && idx === pkIdx) ? rr.rowid : v;
          });
          return obj;
        });
      });
      return tables;
    }

    function normalizeShifterColor(rawColor) {
      if (typeof rawColor === 'string') {
        const c = rawColor.trim();
        if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase();
        if (/^#[0-9a-f]{8}$/i.test(c)) return ('#' + c.slice(3)).toUpperCase();
        if (/^#[0-9a-f]{3}$/i.test(c)) return ('#' + c[1]+c[1]+c[2]+c[2]+c[3]+c[3]).toUpperCase();
        if (/^-?\d+$/.test(c)) rawColor = Number(c);
        else return '#8B5CF6';
      }
      if (typeof rawColor === 'number' && Number.isFinite(rawColor)) {
        const rgb = (rawColor >>> 0) & 0xFFFFFF;
        return '#' + rgb.toString(16).padStart(6, '0').toUpperCase();
      }
      return '#8B5CF6';
    }

    function decodeShifterHtmlText(raw) {
      if (raw === null || raw === undefined) return '';
      let txt = String(raw)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>\s*<p[^>]*>/gi, '\n')
        .replace(/<[^>]+>/g, '');
      txt = txt
        .replace(/&#(\d+);/g, (_, dec) => {
          try { return String.fromCodePoint(Number(dec)); } catch (e) { return _; }
        })
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
          try { return String.fromCodePoint(parseInt(hex, 16)); } catch (e) { return _; }
        })
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"');
      return txt.split('\n').map(l => l.trim()).filter(Boolean).join('\n').trim();
    }

    function parseShifterDateValue(rawDate, row = null, zeroIndexedMonth = false) {
      if (row && (row.year !== undefined || row.anio !== undefined) && (row.month !== undefined || row.mes !== undefined) && (row.day !== undefined || row.dia !== undefined)) {
        const y = Number(row.year ?? row.anio);
        let m = Number(row.month ?? row.mes);
        const d = Number(row.day ?? row.dia);
        if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
          if (zeroIndexedMonth || m === 0) m += 1;
          if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return formatDateKey(y, m - 1, d);
          }
        }
      }
      if (rawDate === null || rawDate === undefined) return null;
      if (typeof rawDate === 'number' && Number.isFinite(rawDate)) {
        if (rawDate > 100000000000) {
          const dt = new Date(rawDate);
          if (!isNaN(dt.getTime())) return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        } else if (rawDate > 100000000) {
          const dt = new Date(rawDate * 1000);
          if (!isNaN(dt.getTime())) return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
        } else if (/^\d{8}$/.test(String(rawDate))) {
          const s = String(rawDate);
          const y = Number(s.slice(0, 4));
          let m = Number(s.slice(4, 6));
          const d = Number(s.slice(6, 8));
          if (zeroIndexedMonth) m += 1;
          if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          }
        }
      }
      const str = String(rawDate).trim();
      const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
      const dmy = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
      if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
      if (/^\d{8}$/.test(str)) return parseShifterDateValue(Number(str), null, zeroIndexedMonth);
      if (/^\d{10,13}$/.test(str)) return parseShifterDateValue(Number(str), null, zeroIndexedMonth);
      return null;
    }

    function parseShifterTimeValue(rawTime) {
      if (rawTime === null || rawTime === undefined || rawTime === '') return '';
      if (typeof rawTime === 'number' && Number.isFinite(rawTime)) {
        if (rawTime >= 0 && rawTime < 1440) {
          return `${String(Math.floor(rawTime / 60)).padStart(2, '0')}:${String(Math.floor(rawTime % 60)).padStart(2, '0')}`;
        }
        if (rawTime > 100000000) {
          const dt = new Date(rawTime > 100000000000 ? rawTime : rawTime * 1000);
          if (!isNaN(dt.getTime())) {
            return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
          }
        }
      }
      const m = String(rawTime).trim().match(/(\d{1,2}):(\d{2})/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
    }

    function pickRowField(row, candidates) {
      if (!row || typeof row !== 'object') return undefined;
      const keys = Object.keys(row);
      for (const cand of candidates) {
        const found = keys.find(k => k.toLowerCase() === cand.toLowerCase());
        if (found !== undefined && row[found] !== null && row[found] !== undefined && row[found] !== '') {
          return row[found];
        }
      }
      return undefined;
    }

    function convertShifterTablesToOmniTask(tables) {
      const calendar = {};
      const shiftCatalog = new Map();
      const tableEntries = Object.entries(tables || {});

      // 1. Identificar catálogo de tipos de turno (incluye tablaTurnos de Shifter)
      tableEntries.forEach(([tName, rows]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const sample = rows[0];
        const hasDateCol = pickRowField(sample, ['date', 'fecha', 'day_date', 'timestamp', 'start_date', 'year', 'anio']) !== undefined;
        const looksLikeShiftCatalog = /shift|turno|type|jornada|tablaturnos/i.test(tName) && !/day|dias|calendar|event|note|log|assign/i.test(tName);
        if (!looksLikeShiftCatalog && hasDateCol) return;

        rows.forEach(r => {
          const id = pickRowField(r, ['id', '_id', 'shift_id', 'turno_id', 'code', '_rowid']);
          const title = pickRowField(r, ['texto', 'name', 'nombre', 'title', 'titulo', 'label', 'shift_name']);
          if (id === undefined || !title) return;
          const abbrev = pickRowField(r, ['abreviatura', 'abbrev', 'short_name', 'short', 'alias', 'icon_text', 'codigo']);
          const color = normalizeShifterColor(pickRowField(r, ['color', 'bg_color', 'background_color', 'tint']));
          const start = parseShifterTimeValue(pickRowField(r, ['horaInicio1', 'start_time', 'start', 'hora_inicio', 'inicio', 'from_time', 'entry_time']));
          const end = parseShifterTimeValue(pickRowField(r, ['horaFinal1', 'end_time', 'end', 'hora_fin', 'fin', 'to_time', 'exit_time']));
          const isSplit = Number(pickRowField(r, ['turnoPartido']) || 0) === 1;
          const start2 = isSplit ? parseShifterTimeValue(pickRowField(r, ['horaInicio2'])) : '';
          const end2 = isSplit ? parseShifterTimeValue(pickRowField(r, ['horaFinal2'])) : '';
          const isDayOff = /libre|descanso|free|off|vacacion|feriado/i.test(String(title));
          shiftCatalog.set(String(id), {
            title: String(title).trim(),
            abbrev: abbrev ? String(abbrev).trim().slice(0, 6).toUpperCase() : generateSmartAbbrev(String(title), 'TURN'),
            color: isDayOff && color === '#8B5CF6' ? '#34D399' : color,
            start,
            end,
            start2,
            end2,
            isDayOff
          });
        });
      });

      // 2. Extraer días, turnos asignados y notas (incluye tablas dias y festivos de Shifter)
      tableEntries.forEach(([tName, rows]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        if (/user|account|profile|auth|device|config|setting|tablaturnos|nombrecalendario|patrones|contenidopatron/i.test(tName)) return;

        const isShifterNativeDayTable = /^(dias|festivos)$/i.test(tName);

        rows.forEach(r => {
          const rawDate = pickRowField(r, ['date', 'fecha', 'day_date', 'calendar_date', 'start_date', 'timestamp', 'day', 'dia']) ?? (isShifterNativeDayTable ? r._rowid : undefined);
          const dateKey = parseShifterDateValue(rawDate, r, isShifterNativeDayTable);
          if (!dateKey) return;

          const shiftRefs = [];
          const ref1 = pickRowField(r, ['turno1', 'shift_id', 'id_shift', 'turno_id', 'id_turno', 'type_id', 'shift_type_id']);
          if (ref1 !== undefined && Number(ref1) > 0) shiftRefs.push(ref1);
          const ref2 = pickRowField(r, ['turno2']);
          if (ref2 !== undefined && Number(ref2) > 0) shiftRefs.push(ref2);

          const rawTitle = pickRowField(r, ['title', 'titulo', 'shift_name', 'name', 'nombre', 'event_title', 'fiesta']);
          const rawNoteRaw = pickRowField(r, ['note', 'nota', 'notes', 'notas', 'description', 'descripcion', 'comment', 'comentario', 'text', 'texto']);
          const rawNote = rawNoteRaw !== undefined ? decodeShifterHtmlText(rawNoteRaw) : '';
          const isNoteTable = /note|nota|memo|event|evento|reminder|festivos/i.test(tName) && shiftRefs.length === 0;

          if (shiftRefs.length === 0 && !rawTitle && !rawNote) return;

          if (!calendar[dateKey]) calendar[dateKey] = [];

          if (shiftRefs.length > 0) {
            shiftRefs.forEach((sRef, idx) => {
              const catalogShift = shiftCatalog.get(String(sRef));
              if (!catalogShift) return;
              const start = catalogShift.start || '';
              const end = catalogShift.end || '';
              const dur1 = computeShiftDurationFromHHMM(start, end);
              const dur2 = (catalogShift.start2 && catalogShift.end2) ? computeShiftDurationFromHHMM(catalogShift.start2, catalogShift.end2) : { hours: 0, mins: 0 };
              const totalMins = (dur1.hours * 60 + dur1.mins) + (dur2.hours * 60 + dur2.mins);
              const shiftObj = {
                id: generateId('shift'),
                title: catalogShift.title,
                text: catalogShift.title,
                description: (idx === 0 && rawNote) ? rawNote : '',
                abbrev: catalogShift.abbrev,
                color: catalogShift.color,
                isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
                shiftType: catalogShift.title,
                shiftStart: start,
                shiftEnd: end,
                hours: Math.floor(totalMins / 60),
                mins: totalMins % 60
              };
              if (catalogShift.start2 && catalogShift.end2) {
                shiftObj.shiftStart2 = catalogShift.start2;
                shiftObj.shiftEnd2 = catalogShift.end2;
              }
              if (catalogShift.isDayOff) shiftObj.shiftStatus = 'dayOff';
              calendar[dateKey].push(shiftObj);
            });
          } else if (!isNoteTable && (rawTitle || pickRowField(r, ['start_time', 'start', 'hora_inicio']))) {
            const title = String(rawTitle || 'Turno').trim();
            const start = parseShifterTimeValue(pickRowField(r, ['start_time', 'start', 'hora_inicio', 'inicio']));
            const end = parseShifterTimeValue(pickRowField(r, ['end_time', 'end', 'hora_fin', 'fin']));
            const dur = computeShiftDurationFromHHMM(start, end);
            const rawColor = pickRowField(r, ['color', 'bg_color']);
            const color = rawColor !== undefined ? normalizeShifterColor(rawColor) : '#8B5CF6';
            const isDayOff = !start && /libre|descanso|free|off/i.test(title);
            const shiftObj = {
              id: generateId('shift'),
              title,
              text: title,
              description: rawNote,
              abbrev: generateSmartAbbrev(title, 'TURN'),
              color,
              isShift: true,
        shiftProfileId: (typeof window.getActiveShiftProfileId === 'function' ? window.getActiveShiftProfileId() : 'sp_1'),
              shiftType: title,
              shiftStart: start,
              shiftEnd: end,
              hours: dur.hours,
              mins: dur.mins
            };
            if (isDayOff) shiftObj.shiftStatus = 'dayOff';
            calendar[dateKey].push(shiftObj);
          } else if (rawTitle || rawNote) {
            const fullText = String(rawTitle || rawNote).trim();
            const firstLine = fullText.split('\n')[0].trim();
            const noteTime = parseShifterTimeValue(pickRowField(r, ['time', 'hora', 'note_time']));
            const rawColor = pickRowField(r, ['color']);
            calendar[dateKey].push({
              id: generateId('note'),
              title: firstLine || fullText,
              text: firstLine || fullText,
              description: rawTitle && rawNote ? rawNote : (fullText.includes('\n') ? fullText : ''),
              noteTime,
              abbrev: generateSmartAbbrev(firstLine || fullText, 'NOTA'),
              color: rawColor !== undefined ? normalizeShifterColor(rawColor) : '#14B8A6',
              isShift: false
            });
          }
        });
      });

      return {
        app: 'OmniTask',
        type: 'shared_data',
        version: 3,
        calendar
      };
    }

    function importShifterBuffer(buffer) {
      if (isSQLite3Buffer(buffer)) {
        const tables = parseSQLite3Tables(buffer);
        const converted = convertShifterTablesToOmniTask(tables);
        const totalDays = Object.keys(converted.calendar).length;
        if (totalDays === 0) {
          throw new Error('No se encontraron turnos ni notas compatibles dentro del archivo .shifter.');
        }
        validateAndOpenImportModal(converted);
        return;
      }

      const rawText = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '').trim();
      const parsed = JSON.parse(rawText);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.calendar) {
        validateAndOpenImportModal(parsed);
        return;
      }
      if (Array.isArray(parsed)) {
        const converted = convertShifterTablesToOmniTask({ shifts: parsed });
        if (Object.keys(converted.calendar).length === 0) {
          throw new Error('El archivo .shifter no contiene fechas válidas.');
        }
        validateAndOpenImportModal(converted);
        return;
      }
      if (parsed && typeof parsed === 'object') {
        const converted = convertShifterTablesToOmniTask(parsed);
        if (Object.keys(converted.calendar).length === 0) {
          throw new Error('El archivo .shifter no contiene turnos ni eventos reconocibles.');
        }
        validateAndOpenImportModal(converted);
        return;
      }
      throw new Error('Formato de archivo .shifter no reconocido.');
    }

    function importShifterFile(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          importShifterBuffer(e.target.result);
        } catch (err) {
          console.error('Error al importar .shifter:', err);
          showToast('Error al leer .shifter', err.message || 'El archivo .shifter no pudo ser procesado.', 'fa-triangle-exclamation', 'text-red-400');
        } finally {
          event.target.value = '';
        }
      };
      reader.onerror = () => {
        showToast('Error de Lectura', 'No se pudo leer el archivo .shifter seleccionado.', 'fa-triangle-exclamation', 'text-red-400');
        event.target.value = '';
      };
      reader.readAsArrayBuffer(file);
    }

