// =========================================================================
// MÓDULO 19: FITNESS (ENTRENOS, RUTINAS, DESCANSO, PESO, AGUA Y TURNOS)
// =========================================================================
(function () {
  const PROFILES_KEY = 'omnitask_fitness_profiles_v1';
  const ACTIVE_KEY = 'omnitask_fitness_active_v1';
  const LOGS_KEY = 'omnitask_fitness_logs_v1';
  const WATER_KEY = 'omnitask_fitness_water_v1';
  const WEIGHT_KEY = 'omnitask_fitness_weight_v1';
  const HABITS_KEY = 'omnitask_fitness_habits_v1';
  const PRS_KEY = 'omnitask_fitness_prs_v1';
  const PHOTOS_KEY = 'omnitask_fitness_photos_v1'; // 100% local, nunca sincronizado

  const TEMPLATES = {
    casa: {
      name: 'Casa sin equipo (25 min)',
      exercises: [
        { id: 'ex_1', name: 'Sentadillas', sets: 4, reps: '15', weight: 0 },
        { id: 'ex_2', name: 'Flexiones de brazos', sets: 3, reps: '12', weight: 0 },
        { id: 'ex_3', name: 'Zancadas alternas', sets: 3, reps: '12 c/u', weight: 0 },
        { id: 'ex_4', name: 'Plancha abdominal', sets: 3, reps: '40s', weight: 0 }
      ]
    },
    gym3: {
      name: 'Gimnasio Full Body (45 min)',
      exercises: [
        { id: 'ex_5', name: 'Press banca', sets: 4, reps: '10', weight: 40 },
        { id: 'ex_6', name: 'Remo con mancuerna', sets: 3, reps: '12', weight: 16 },
        { id: 'ex_7', name: 'Prensa o Sentadilla', sets: 4, reps: '10', weight: 60 },
        { id: 'ex_8', name: 'Press militar', sets: 3, reps: '10', weight: 20 }
      ]
    },
    cardio: {
      name: 'Cardio / Caminata Activa',
      exercises: [
        { id: 'ex_9', name: 'Calentamiento articular', sets: 1, reps: '5 min', weight: 0 },
        { id: 'ex_10', name: 'Caminata rápida / Trote suave', sets: 1, reps: '25 min', weight: 0 },
        { id: 'ex_11', name: 'Respiración y vuelta a la calma', sets: 1, reps: '5 min', weight: 0 }
      ]
    },
    movilidad: {
      name: 'Estiramiento Post-Turno (12 min)',
      exercises: [
        { id: 'ex_12', name: 'Movilidad cervical y hombros', sets: 2, reps: '45s', weight: 0 },
        { id: 'ex_13', name: 'Gato-camello espalda baja', sets: 2, reps: '10 reps', weight: 0 },
        { id: 'ex_14', name: 'Estiramiento lumbar e isquios', sets: 2, reps: '45s', weight: 0 }
      ]
    }
  };

  const MET_BY_TYPE = {
    pesas: 5.0,
    cardio: 7.5,
    caminata: 3.8,
    bici: 6.8,
    funcional: 6.5,
    deporte: 7.0,
    movilidad: 2.5
  };

  let activeFitSubTab = 'hoy';
  let sessionTimerInt = null;
  let sessionRunning = false;
  let sessionSeconds = 0;
  let restTimerInt = null;
  let restRemaining = 0;
  let restTotal = 0;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function todayISO(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function readJSON(key, fallback) {
    try {
      const raw = window.OmniStore.get(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      window.OmniStore.set(key, JSON.stringify(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getProfiles() {
    const list = readJSON(PROFILES_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveProfiles(list) {
    writeJSON(PROFILES_KEY, Array.isArray(list) ? list : []);
  }

  function getActiveProfile() {
    const list = getProfiles();
    if (!list.length) return null;
    const aid = window.OmniStore.get(ACTIVE_KEY);
    const found = list.find(p => p.id === aid);
    return found || list[0];
  }

  function setActiveProfileId(id) {
    try { window.OmniStore.set(ACTIVE_KEY, String(id)); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('19-fitness.js', _err); }
  }

  function playFitBeep() {
    try {
      if (navigator.vibrate) navigator.vibrate([120, 70, 120]);
    } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('19-fitness.js', _err); }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('19-fitness.js', _err); }
  }

  function fmtSec(s) {
    const n = Math.max(0, Math.floor(Number(s) || 0));
    const m = Math.floor(n / 60);
    const sec = n % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function getLatestWeight(profile) {
    if (!profile) return 70;
    const weights = readJSON(WEIGHT_KEY, []).filter(w => w.profileId === profile.id);
    if (weights.length) {
      weights.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      return Number(weights[0].weight) || Number(profile.startWeight) || 70;
    }
    return Number(profile.startWeight) || 70;
  }

  function getShiftInfoForDate(isoDate) {
    try {
      const notesMap = (typeof notes !== 'undefined' && notes) ? notes : readJSON('omnitask_notes_v1', {});
      const list = Array.isArray(notesMap[isoDate]) ? notesMap[isoDate] : [];
      const shifts = list.filter(n => n && (n.type === 'shift' || n.shiftType || n.shiftProfileId));
      if (!shifts.length) return { hasShift: false, isHeavy: false, label: 'Libre' };
      const joined = shifts.map(s => String(s.title || s.text || s.shiftType || 'Turno')).join(' · ');
      const low = joined.toLowerCase();
      const isHeavy = /noche|nocturn|12h|24h|largo|doble/.test(low);
      return { hasShift: true, isHeavy, label: joined };
    } catch (_) {
      return { hasShift: false, isHeavy: false, label: 'Libre' };
    }
  }

  function getWeekDates() {
    const now = new Date();
    const day = now.getDay(); // 0 dom .. 6 sab
    const diffToMon = (day === 0 ? -6 : 1 - day);
    const res = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + diffToMon + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      res.push(iso);
    }
    return res;
  }

  function getWeeklyWorkoutCount(profileId) {
    const weekSet = new Set(getWeekDates());
    const logs = readJSON(LOGS_KEY, []).filter(l => l.profileId === profileId && weekSet.has(l.date));
    const uniqueDays = new Set(logs.map(l => l.date));
    return uniqueDays.size;
  }

  function estimateCalories(type, minutes, weightKg) {
    const met = MET_BY_TYPE[type] || 5.0;
    const hrs = (Number(minutes) || 30) / 60;
    return Math.round(met * (Number(weightKg) || 70) * hrs);
  }

  function renderProfileAvatarHtml(avatarVal, hero) {
    if (hero && typeof window.getOmniTaskHeroAvatarHtml === 'function') {
      const h = window.getOmniTaskHeroAvatarHtml(avatarVal || 'emoji', '💪');
      if (h) return h;
    }
    if (typeof window.getOmniTaskAvatarHtml === 'function') {
      return window.getOmniTaskAvatarHtml(avatarVal || 'emoji', '💪', hero ? 36 : 22);
    }
    return `<span>💪</span>`;
  }

  window.selectFitnessAvatarId = function (aid) {
    const inp = document.getElementById('fit-prof-avatar');
    if (inp) inp.value = aid || 'emoji';
    if (typeof window.renderOmniTaskAvatarPickerGrid === 'function') {
      window.renderOmniTaskAvatarPickerGrid('fit-profile-avatar-grid', aid || 'emoji', 'selectFitnessAvatarId');
    }
  };

  window.switchFitnessSubTab = function (tab) {
    activeFitSubTab = (['hoy', 'peso', 'agua', 'calendario'].includes(tab)) ? tab : 'hoy';
    window.renderFitnessView();
  };

  window.openFitnessProfileModal = async function (isEdit) {
    if (typeof window.otEnsureModal === 'function') await window.otEnsureModal('fitness-profile-modal');
        const modal = document.getElementById('fitness-profile-modal');
    if (!modal) return;
    const active = isEdit ? getActiveProfile() : null;
    document.getElementById('fit-prof-edit-id').value = active ? active.id : '';
    document.getElementById('fit-prof-modal-title').textContent = active ? 'Editar perfil Fitness' : 'Nuevo perfil Fitness';
    document.getElementById('fit-prof-name').value = active ? (active.name || '') : '';
    document.getElementById('fit-prof-height').value = active ? (active.heightCm || 170) : 170;
    document.getElementById('fit-prof-weight').value = active ? (active.startWeight || 72) : 72;
    document.getElementById('fit-prof-goal-weight').value = active ? (active.goalWeight || 70) : 70;
    document.getElementById('fit-prof-goal').value = active ? (active.goal || 'bajar') : 'bajar';
    document.getElementById('fit-prof-weekly-target').value = active ? (active.weeklyTarget || 4) : 4;
    document.getElementById('fit-prof-water-target').value = active ? (active.waterTargetMl || 2000) : 2000;
    document.getElementById('fit-prof-reminder').value = active ? (active.reminderTime || '') : '';
    document.getElementById('fit-prof-private-weight').checked = active ? (active.privateWeight !== false) : true;
    document.getElementById('fit-prof-share-streak').checked = active ? (active.shareStreak === true) : false;

    const chosenAv = (active && (active.avatar || active.avatarId)) ? (active.avatar || active.avatarId) : 'emoji';
    document.getElementById('fit-prof-avatar').value = chosenAv;
    if (typeof window.renderOmniTaskAvatarPickerGrid === 'function') {
      window.renderOmniTaskAvatarPickerGrid('fit-profile-avatar-grid', chosenAv, 'selectFitnessAvatarId');
    }
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    modal.classList.add('flex');
  };

  window.closeFitnessProfileModal = function () {
    const modal = document.getElementById('fitness-profile-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    modal.style.display = 'none';
  };

  window.saveFitnessProfile = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const name = String(document.getElementById('fit-prof-name').value || '').trim();
    if (!name) {
      if (typeof showToast === 'function') showToast('Falta el nombre', 'Escribe un nombre para este perfil.', 'fa-triangle-exclamation', 'text-amber-400');
      return;
    }
    const editId = document.getElementById('fit-prof-edit-id').value;
    const profiles = getProfiles();
    const avatar = document.getElementById('fit-prof-avatar').value || 'av_hombre';
    const heightCm = Math.max(100, Math.min(240, Number(document.getElementById('fit-prof-height').value) || 170));
    const startWeight = Math.max(30, Math.min(300, Number(document.getElementById('fit-prof-weight').value) || 70));
    const goalWeight = Math.max(30, Math.min(300, Number(document.getElementById('fit-prof-goal-weight').value) || 70));
    const goal = document.getElementById('fit-prof-goal').value || 'bajar';
    const weeklyTarget = Math.max(1, Math.min(7, Number(document.getElementById('fit-prof-weekly-target').value) || 4));
    const waterTargetMl = Math.max(500, Math.min(6000, Number(document.getElementById('fit-prof-water-target').value) || 2000));
    const reminderTime = String(document.getElementById('fit-prof-reminder').value || '').trim();
    const privateWeight = document.getElementById('fit-prof-private-weight').checked;
    const shareStreak = document.getElementById('fit-prof-share-streak').checked;

    let savedId = editId;
    if (editId) {
      const idx = profiles.findIndex(p => p.id === editId);
      if (idx >= 0) {
        profiles[idx] = { ...profiles[idx], name, avatar, heightCm, startWeight, goalWeight, goal, weeklyTarget, waterTargetMl, reminderTime, privateWeight, shareStreak, fitnessConfigured: true };
      }
    } else {
      savedId = 'fit_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      profiles.push({
        id: savedId,
        name,
        avatar,
        fitnessConfigured: true,
        heightCm,
        startWeight,
        goalWeight,
        goal,
        weeklyTarget,
        waterTargetMl,
        reminderTime,
        privateWeight,
        shareStreak,
        routineName: TEMPLATES.casa.name,
        routine: TEMPLATES.casa.exercises.map(x => ({ ...x })),
        habits: ['Creatina / Proteína', '10.000 pasos', 'Estiramiento']
      });
    }
    saveProfiles(profiles);
    setActiveProfileId(savedId);
    window.closeFitnessProfileModal();

    if (reminderTime && window.OmniTaskNative && typeof window.OmniTaskNative.scheduleAlarm === 'function') {
      try {
        const [hh, mm] = reminderTime.split(':').map(Number);
        const target = new Date();
        target.setHours(hh, mm, 0, 0);
        if (target.getTime() <= Date.now()) target.setDate(target.getDate() + 1);
        window.OmniTaskNative.scheduleAlarm(target.getTime(), '💪 Hora de entrenar — OmniTask', `Tu sesión diaria de Fitness (${name})`, 'fitness_' + savedId);
      } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('19-fitness.js', _err); }
    }

    if (typeof showToast === 'function') showToast('Perfil Fitness guardado', `${name} quedó listo para entrenar.`, 'fa-dumbbell', 'text-teal-400');
    window.renderFitnessView();
  };

  window.deleteActiveFitnessProfile = function () {
    const active = getActiveProfile();
    if (!active) return;
    const modal = getFitActionModal();
    document.getElementById('fit-act-title').textContent = '🗑️ Eliminar Perfil';
    document.getElementById('fit-act-fields').innerHTML = `
      <p class="text-xs text-slate-300">¿Eliminar este perfil Fitness y todos sus registros?</p>
      <p class="text-xs font-bold text-rose-300">${esc(active.name)}</p>`;
    const submitBtn = modal.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.textContent = 'Eliminar';
      submitBtn.className = 'flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow';
    }
    document.getElementById('fit-act-form').onsubmit = function (ev) {
      ev.preventDefault();
      const left = getProfiles().filter(p => p.id !== active.id);
      saveProfiles(left);
      setActiveProfileId(left[0] ? left[0].id : '');
      if (submitBtn) {
        submitBtn.textContent = 'Guardar';
        submitBtn.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow';
      }
      window.closeFitnessActionModal();
      window.renderFitnessView();
    };
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
  };

  window.selectFitnessProfile = function (id) {
    setActiveProfileId(id);
    window.renderFitnessView();
  };

  window.applyFitnessTemplate = function (tplKey) {
    const active = getActiveProfile();
    const tpl = TEMPLATES[tplKey];
    if (!active || !tpl) return;
    const profiles = getProfiles();
    const idx = profiles.findIndex(p => p.id === active.id);
    if (idx < 0) return;
    profiles[idx].routineName = tpl.name;
    profiles[idx].routine = tpl.exercises.map(e => ({ ...e, id: 'ex_' + Math.random().toString(36).slice(2, 7) }));
    saveProfiles(profiles);
    if (typeof showToast === 'function') showToast('Rutina cargada', tpl.name, 'fa-check', 'text-emerald-400');
    window.renderFitnessView();
  };

  window.toggleFitnessExerciseDone = function (exId) {
    const active = getActiveProfile();
    if (!active) return;
    const today = todayISO();
    const key = `omnitask_fit_done_${active.id}_${today}`;
    const done = readJSON(key, {});
    const nextState = !done[exId];
    done[exId] = nextState;
    writeJSON(key, done);

    // Detectar récord personal (PR) si tiene peso > 0
    if (nextState) {
      const ex = (active.routine || []).find(x => x.id === exId);
      if (ex && Number(ex.weight) > 0) {
        const prs = readJSON(PRS_KEY, {});
        const pPr = prs[active.id] || {};
        const prevBest = Number((pPr[ex.name] && pPr[ex.name].weight) || 0);
        if (Number(ex.weight) > prevBest) {
          pPr[ex.name] = { weight: Number(ex.weight), reps: ex.reps, date: today };
          prs[active.id] = pPr;
          writeJSON(PRS_KEY, prs);
          if (typeof showToast === 'function') showToast('🏆 ¡Nuevo Récord Personal!', `${ex.name}: ${ex.weight} kg`, 'fa-trophy', 'text-amber-400');
        }
      }
    }
    window.renderFitnessView();
  };

  function getFitActionModal() {
    let m = document.getElementById('fitness-action-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'fitness-action-modal';
    m.className = 'ot-v117-modal-bg hidden';
    m.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(2,6,23,0.84);display:flex;align-items:center;justify-content:center;padding:16px;';
    window.otSetClick(m, function (e) { if (e.target === m) window.closeFitnessActionModal(); });
    m.innerHTML = `
      <div class="ot-v117-card w-full max-w-sm p-4 space-y-3" style="background:#0f172a;border:1px solid #334155;border-radius:16px;box-shadow:0 24px 48px rgba(0,0,0,0.65);">
        <div class="flex items-center justify-between gap-2">
          <h3 id="fit-act-title" class="text-sm font-black text-emerald-300">💪 Fitness</h3>
          <button type="button" data-action="closeFitnessActionModal" class="text-slate-400 hover:text-white px-2 py-0.5 text-sm font-bold" aria-label="Cerrar">✕</button>
        </div>
        <form id="fit-act-form" class="space-y-2.5">
          <div id="fit-act-fields" class="space-y-2.5"></div>
          <div class="flex gap-2 pt-1">
            <button type="button" data-action="closeFitnessActionModal" class="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold">Cancelar</button>
            <button type="submit" class="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">Guardar</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(m);
    return m;
  }

  window.closeFitnessActionModal = function () {
    const m = document.getElementById('fitness-action-modal');
    if (m) { m.classList.add('hidden'); m.style.display = 'none'; }
  };

  window.updateExerciseWeightPrompt = function (exId) {
    const active = getActiveProfile();
    if (!active) return;
    const profiles = getProfiles();
    const pIdx = profiles.findIndex(p => p.id === active.id);
    if (pIdx < 0) return;
    const ex = (profiles[pIdx].routine || []).find(x => x.id === exId);
    if (!ex) return;

    const modal = getFitActionModal();
    const _sb1 = modal.querySelector('button[type="submit"]'); if (_sb1) { _sb1.textContent = 'Guardar'; _sb1.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow'; }
    document.getElementById('fit-act-title').textContent = '🏋️ Editar Peso';
    document.getElementById('fit-act-fields').innerHTML = `
      <div>
        <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-weight">${typeof escapeHtml === 'function' ? escapeHtml(ex.name) : ex.name} (kg)</label>
        <input id="fit-act-weight" type="number" step="0.5" min="0" value="${Number(ex.weight || 0)}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
      </div>`;
    document.getElementById('fit-act-form').onsubmit = function (ev) {
      ev.preventDefault();
      const val = document.getElementById('fit-act-weight').value || '0';
      const _newW = Math.max(0, Number(String(val).replace(',', '.')) || 0);
      if (ex.weight > 0 && ex.weight !== _newW) ex.prevWeight = ex.weight;
      ex.weight = _newW;
      saveProfiles(profiles);
      window.closeFitnessActionModal();
      window.renderFitnessView();
    };
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
  };

  window.editFitnessExerciseRepsPrompt = function (exId) {
    const active = getActiveProfile();
    if (!active) return;
    const profiles = getProfiles();
    const pIdx = profiles.findIndex(p => p.id === active.id);
    if (pIdx < 0) return;
    const ex = (profiles[pIdx].routine || []).find(x => x.id === exId);
    if (!ex) return;

    const modal = getFitActionModal();
    const _sb = modal.querySelector('button[type="submit"]');
    if (_sb) { _sb.textContent = 'Guardar'; _sb.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow'; }
    document.getElementById('fit-act-title').textContent = 'Editar Series / Reps';
    document.getElementById('fit-act-fields').innerHTML = `
      <p class="text-xs font-bold text-slate-200 truncate">${esc(ex.name)}</p>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-sets">Series</label>
          <input id="fit-act-sets" type="number" min="1" max="20" value="${Number(ex.sets || 3)}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-reps">Repeticiones</label>
          <input id="fit-act-reps" type="text" value="${esc(ex.reps || '12')}" placeholder="Ej. 10-12" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
      </div>`;
    document.getElementById('fit-act-form').onsubmit = function (ev) {
      ev.preventDefault();
      ex.sets = Math.max(1, Math.min(20, Number(document.getElementById('fit-act-sets').value) || 3));
      const rVal = String(document.getElementById('fit-act-reps').value || '').trim();
      if (rVal) ex.reps = rVal;
      saveProfiles(profiles);
      window.closeFitnessActionModal();
      window.renderFitnessView();
    };
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
  };

  window.addCustomFitnessExercise = function () {
    const active = getActiveProfile();
    if (!active) return;
    const modal = getFitActionModal();
    const _sb2 = modal.querySelector('button[type="submit"]'); if (_sb2) { _sb2.textContent = 'Guardar'; _sb2.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow'; }
    document.getElementById('fit-act-title').textContent = '➕ Nuevo Ejercicio';
    document.getElementById('fit-act-fields').innerHTML = `
      <div>
        <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-ex-name">Nombre del ejercicio</label>
        <input id="fit-act-ex-name" type="text" required placeholder="Ej. Curl bíceps" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-ex-reps">Series y reps</label>
          <input id="fit-act-ex-reps" type="text" value="3x12" placeholder="Ej. 3x12" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-ex-w">Peso (kg)</label>
          <input id="fit-act-ex-w" type="number" step="0.5" min="0" value="0" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
        </div>
      </div>`;
    document.getElementById('fit-act-form').onsubmit = function (ev) {
      ev.preventDefault();
      const name = (document.getElementById('fit-act-ex-name').value || '').trim();
      if (!name) return;
      const reps = (document.getElementById('fit-act-ex-reps').value || '3x12').trim();
      const wStr = document.getElementById('fit-act-ex-w').value || '0';
      const profiles = getProfiles();
      const pIdx = profiles.findIndex(p => p.id === active.id);
      if (pIdx < 0) return;
      profiles[pIdx].routine = profiles[pIdx].routine || [];
      profiles[pIdx].routine.push({
        id: 'ex_' + Date.now().toString(36),
        name,
        sets: 3,
        reps,
        weight: Math.max(0, Number(String(wStr).replace(',', '.')) || 0)
      });
      saveProfiles(profiles);
      window.closeFitnessActionModal();
      window.renderFitnessView();
    };
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
  };

  window.startFitnessRestTimer = function (sec) {
    if (restTimerInt) clearInterval(restTimerInt);
    restTotal = Math.max(5, Number(sec) || 60);
    restRemaining = restTotal;
    const updateBadge = () => {
      const el = document.getElementById('fit-rest-readout');
      if (el) el.textContent = restRemaining > 0 ? `⏱️ Descanso: ${fmtSec(restRemaining)}` : '✅ ¡A darle!';
    };
    updateBadge();
    restTimerInt = setInterval(() => {
      restRemaining -= 1;
      if (restRemaining <= 0) {
        clearInterval(restTimerInt);
        restTimerInt = null;
        restRemaining = 0;
        playFitBeep();
        if (typeof showToast === 'function') showToast('⏱️ Descanso terminado', 'Listo para la siguiente serie.', 'fa-stopwatch', 'text-cyan-400');
      }
      updateBadge();
    }, 1000);
  };

  window.toggleFitnessSessionTimer = function () {
    if (sessionRunning) {
      clearInterval(sessionTimerInt);
      sessionTimerInt = null;
      sessionRunning = false;
      const mins = Math.max(1, Math.round(sessionSeconds / 60));
      if (sessionSeconds >= 20) {
        const modal = getFitActionModal();
        document.getElementById('fit-act-title').textContent = '⏱️ Sesión Pausada';
        document.getElementById('fit-act-fields').innerHTML = `
          <p class="text-xs text-slate-300">¿Guardar esta sesión como entrenamiento completado de hoy?</p>
          <p class="text-xs font-bold text-emerald-300">${fmtSec(sessionSeconds)} (${mins} min)</p>`;
        const submitBtn = modal.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.textContent = 'Guardar';
          submitBtn.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow';
        }
        document.getElementById('fit-act-form').onsubmit = function (ev) {
          ev.preventDefault();
          window.closeFitnessActionModal();
          window.logFitnessWorkoutQuick('pesas', mins, activeProfileRoutineName());
          sessionSeconds = 0;
          window.renderFitnessView();
        };
        modal.classList.remove('hidden'); modal.style.display = 'flex';
        if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
      }
    } else {
      sessionRunning = true;
      sessionTimerInt = setInterval(() => {
        sessionSeconds += 1;
        const el = document.getElementById('fit-session-clock');
        if (el) el.textContent = fmtSec(sessionSeconds);
      }, 1000);
    }
    window.renderFitnessView();
  };

  function activeProfileRoutineName() {
    const p = getActiveProfile();
    return (p && p.routineName) ? p.routineName : 'Entrenamiento';
  }

  window.logFitnessWorkoutQuick = function (type, minutes, title) {
    if (typeof window.otTrackEvent === 'function') window.otTrackEvent('fitness_session_logged', { type: String(type || 'workout') });
    const active = getActiveProfile();
    if (!active) return;
    const mins = Math.max(5, Number(minutes) || 30);
    const weight = getLatestWeight(active);
    const kcal = estimateCalories(type, mins, weight);
    const logs = readJSON(LOGS_KEY, []);
    const today = todayISO();
    const entry = {
      id: 'fl_' + Date.now().toString(36),
      profileId: active.id,
      date: today,
      type: type || 'pesas',
      title: title || active.routineName || 'Entreno',
      minutes: mins,
      kcal
    };
    logs.unshift(entry);
    writeJSON(LOGS_KEY, logs);
    if (typeof showToast === 'function') showToast('💪 Entreno registrado', `${entry.title} · ${mins} min (~${kcal} kcal)`, 'fa-fire', 'text-emerald-400');
    window.renderFitnessView();
    if (typeof window.triggerInAppReviewAfterWin === 'function') window.triggerInAppReviewAfterWin();
  };

  window.openFitnessQuickLogModal = function () {
    const modal = getFitActionModal();
    const _sb3 = modal.querySelector('button[type="submit"]'); if (_sb3) { _sb3.textContent = 'Guardar'; _sb3.className = 'flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow'; }
    document.getElementById('fit-act-title').textContent = '💪 Registrar Entreno / Cardio';
    document.getElementById('fit-act-fields').innerHTML = `
      <div>
        <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-type">Tipo de actividad</label>
        <select id="fit-act-type" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
          <option value="pesas">🏋️ Pesas / Fuerza</option>
          <option value="cardio">🏃 Cardio</option>
          <option value="caminata">🚶 Caminata</option>
          <option value="bici">🚴 Bicicleta</option>
          <option value="funcional">⚡ Funcional</option>
          <option value="movilidad">🧘 Movilidad / Estiramiento</option>
        </select>
      </div>
      <div>
        <label class="block text-[11px] font-bold text-slate-400 mb-1" for="fit-act-mins">Duración (minutos)</label>
        <input id="fit-act-mins" type="number" min="5" max="300" value="35" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">
      </div>`;
    document.getElementById('fit-act-form').onsubmit = function (ev) {
      ev.preventDefault();
      const sel = document.getElementById('fit-act-type');
      const type = sel ? sel.value : 'pesas';
      const typeLbl = sel && sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text.replace(/^[^\w]+/, '').trim() : type;
      const mins = Number(document.getElementById('fit-act-mins').value) || 35;
      window.closeFitnessActionModal();
      window.logFitnessWorkoutQuick(type, mins, typeLbl);
    };
    modal.classList.remove('hidden'); modal.style.display = 'flex';
    if (typeof window.applyOmniTaskI18n === 'function') setTimeout(window.applyOmniTaskI18n, 20);
  };

  window.addFitnessWater = function (deltaMl) {
    const active = getActiveProfile();
    if (!active) return;
    const today = todayISO();
    const map = readJSON(WATER_KEY, {});
    const key = `${active.id}_${today}`;
    const cur = Number(map[key] || 0);
    map[key] = Math.max(0, cur + Number(deltaMl || 0));
    writeJSON(WATER_KEY, map);
    window.renderFitnessView();
  };

  window.toggleFitnessHabit = function (habitIdx) {
    const active = getActiveProfile();
    if (!active) return;
    const today = todayISO();
    const map = readJSON(HABITS_KEY, {});
    const key = `${active.id}_${today}`;
    const row = map[key] || {};
    row[habitIdx] = !row[habitIdx];
    map[key] = row;
    writeJSON(HABITS_KEY, map);
    window.renderFitnessView();
  };

  window.saveFitnessWeightEntry = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const active = getActiveProfile();
    if (!active) return;
    const w = Number(String(document.getElementById('fit-weight-input').value || '').replace(',', '.'));
    const waist = Number(String(document.getElementById('fit-waist-input').value || '').replace(',', '.')) || null;
    if (!w || w < 25 || w > 350) {
      if (typeof showToast === 'function') showToast('Peso inválido', 'Ingresa un peso válido en kg.', 'fa-triangle-exclamation', 'text-amber-400');
      return;
    }
    const list = readJSON(WEIGHT_KEY, []);
    list.unshift({
      id: 'fw_' + Date.now().toString(36),
      profileId: active.id,
      date: todayISO(),
      weight: Math.round(w * 10) / 10,
      waist
    });
    writeJSON(WEIGHT_KEY, list);
    document.getElementById('fit-weight-input').value = '';
    document.getElementById('fit-waist-input').value = '';
    if (typeof showToast === 'function') showToast('Peso registrado', `${w.toFixed(1)} kg guardado en privado.`, 'fa-weight-scale', 'text-sky-400');
    window.renderFitnessView();
  };

  window.calcFitness1RM = function () {
    const w = Number(document.getElementById('fit-1rm-w').value) || 0;
    const r = Number(document.getElementById('fit-1rm-r').value) || 0;
    const out = document.getElementById('fit-1rm-out');
    if (!out) return;
    if (w <= 0 || r <= 0) { out.textContent = 'Ingresa peso y repeticiones.'; return; }
    const oneRm = r === 1 ? w : Math.round(w * (1 + r / 30));
    out.innerHTML = `1RM estimado: <strong class="text-cyan-300">${oneRm} kg</strong> · 80%: <strong>${Math.round(oneRm * 0.8)} kg</strong> · 70%: <strong>${Math.round(oneRm * 0.7)} kg</strong>`;
  };

  window.handleFitnessPhotoUpload = function (input) {
    const active = getActiveProfile();
    const file = input && input.files && input.files[0];
    if (!active || !file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const maxW = 540;
        const scale = img.width > maxW ? (maxW / img.width) : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        const photos = readJSON(PHOTOS_KEY, []);
        photos.unshift({ id: 'fp_' + Date.now().toString(36), profileId: active.id, date: todayISO(), dataUrl });
        writeJSON(PHOTOS_KEY, photos.slice(0, 12));
        if (typeof showToast === 'function') showToast('📸 Foto guardada', 'Almacenada 100 % local en tu teléfono.', 'fa-camera', 'text-emerald-400');
        window.renderFitnessView();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.shareFitnessMonthlySummary = async function () {
    const active = getActiveProfile();
    if (!active) return;
    const monthPrefix = todayISO().slice(0, 7);
    const logs = readJSON(LOGS_KEY, []).filter(l => l.profileId === active.id && String(l.date).startsWith(monthPrefix));
    const totalMin = logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const totalKcal = logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
    const curW = getLatestWeight(active);
    const diff = Math.round((curW - Number(active.startWeight || curW)) * 10) / 10;
    const diffStr = diff > 0 ? `+${diff} kg` : `${diff} kg`;
    const txt = [
      `💪 *Resumen Fitness — ${active.name}*`,
      `• Mes actual: ${logs.length} sesiones (${totalMin} min · ~${totalKcal} kcal)`,
      `• Peso actual: ${curW} kg (${diffStr} vs inicio)`,
      `• Meta semanal: ${getWeeklyWorkoutCount(active.id)}/${active.weeklyTarget || 4} días`,
      '',
      '📲 Organizado con *OmniTask*: https://play.google.com/store/apps/details?id=cl.vorax2009.micalendario'
    ].join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: `Fitness ${active.name}`, text: txt });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
        if (typeof showToast === 'function') showToast('Resumen copiado', 'Listo para pegar o compartir.', 'fa-share-nodes', 'text-teal-400');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    window.copyFitnessMonthlySummary();
  };

  window.copyFitnessMonthlySummary = function () {
    const active = getActiveProfile();
    if (!active) return;
    const monthPrefix = todayISO().slice(0, 7);
    const logs = readJSON(LOGS_KEY, []).filter(l => l.profileId === active.id && String(l.date).startsWith(monthPrefix));
    const totalMin = logs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const totalKcal = logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
    const curW = getLatestWeight(active);
    const diff = Math.round((curW - Number(active.startWeight || curW)) * 10) / 10;
    const diffStr = diff > 0 ? `+${diff} kg` : `${diff} kg`;
    const txt = `💪 Resumen Fitness OmniTask (${active.name})\n• Mes actual: ${logs.length} entrenos (${totalMin} min · ~${totalKcal} kcal)\n• Peso actual: ${curW} kg (${diffStr} vs inicio)\n• Racha semanal: ${getWeeklyWorkoutCount(active.id)}/${active.weeklyTarget || 4} días`;
    const showFallback = () => {
      const modal = getFitActionModal();
      document.getElementById('fit-act-title').textContent = '📋 Resumen Fitness';
      document.getElementById('fit-act-fields').innerHTML = `<textarea readonly rows="4" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100">${esc(txt)}</textarea>`;
      const sb = modal.querySelector('button[type="submit"]');
      if (sb) { sb.textContent = 'Cerrar'; sb.className = 'flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow'; }
      document.getElementById('fit-act-form').onsubmit = function (ev) { if (ev) ev.preventDefault(); window.closeFitnessActionModal(); };
      modal.classList.remove('hidden'); modal.style.display = 'flex';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        if (typeof showToast === 'function') showToast('Resumen copiado', 'Listo para pegar o compartir.', 'fa-copy', 'text-teal-400');
      }).catch(showFallback);
    } else {
      showFallback();
    }
  };

  window.renderFitnessView = function () {
    const root = document.getElementById('view-fitness');
    if (!root) return;
    const profiles = getProfiles();
    const bar = document.getElementById('fitness-profiles-bar');
    const mainBox = document.getElementById('fitness-main-content');
    const gateBox = document.getElementById('fitness-gate-box');

    if (!profiles.length) {
      if (bar) bar.classList.add('hidden');
      if (mainBox) mainBox.classList.add('hidden');
      if (typeof window.otRenderProfileGate === 'function') {
        window.otRenderProfileGate(root, 'fitness-profile-gate', true, {
          emoji: '💪',
          title: 'Activa tu perfil Fitness',
          desc: 'Registra rutinas, descanso entre series, agua diaria, récords y evolución de peso cruzado con tus turnos.',
          btnText: '+ Crear perfil Fitness',
          btnClass: 'ot-subtab-emerald',
          onclick: 'openMasterProfileModal(false)'
        });
      } else if (gateBox) {
        gateBox.classList.remove('hidden');
        gateBox.innerHTML = `<div class="bg-[#1e2733] p-6 rounded-2xl border border-slate-700/70 text-center space-y-3"><div class="text-4xl">💪</div><h3 class="text-base font-black text-white">Activa tu perfil Fitness</h3><p class="text-xs text-slate-300">Registra rutinas, descanso, agua y evolución de peso.</p><button type="button" data-action="openMasterProfileModal" data-arg="false" class="px-4 py-2.5 rounded-xl font-black text-xs text-white ot-subtab-emerald shadow">+ Crear perfil Fitness</button></div>`;
      }
      return;
    }

    if (typeof window.otRenderProfileGate === 'function') {
      window.otRenderProfileGate(root, 'fitness-profile-gate', false, {});
    }
    if (gateBox) gateBox.classList.add('hidden');
    if (mainBox) mainBox.classList.remove('hidden');

    const active = getActiveProfile();
    if (bar) {
      const pillsHtml = profiles.map(p => {
        const isOn = p.id === active.id;
        return `<button type="button" data-action="selectFitnessProfile" data-arg="${esc(p.id)}" class="shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all ${isOn ? 'bg-teal-500/20 border-teal-400 text-white shadow' : 'bg-slate-900/70 border-slate-700 text-slate-300'}"><span class="w-6 h-6 rounded-lg overflow-hidden shrink-0">${renderProfileAvatarHtml(p.avatar || p.avatarId)}</span><span>${esc(p.name)}</span></button>`;
      }).join('');
      const activeAv = `<span class="w-5 h-5 rounded-md overflow-hidden shrink-0 inline-flex items-center justify-center">${renderProfileAvatarHtml(active.avatar || active.avatarId)}</span>`;
      if (typeof window.otRenderCollapsibleProfileBar === 'function') {
        window.otRenderCollapsibleProfileBar(bar, {
          activeName: active.name || 'Fitness',
          activeAvatarHtml: activeAv,
          count: profiles.length,
          hideWhenSingle: true,
          defaultExpanded: true,
          pillsHtml,
          rerender: window.renderFitnessView
        });
      } else {
        bar.classList.remove('hidden');
        bar.innerHTML = pillsHtml;
      }
    }

    const today = todayISO();
    const curW = getLatestWeight(active);
    const hM = (Number(active.heightCm) || 170) / 100;
    const imc = (curW / (hM * hM)).toFixed(1);
    const weekDone = getWeeklyWorkoutCount(active.id);
    const weekTarget = Number(active.weeklyTarget) || 4;
    const pct = Math.min(100, Math.round((weekDone / weekTarget) * 100));

    const waterMap = readJSON(WATER_KEY, {});
    const waterCur = Number(waterMap[`${active.id}_${today}`] || 0);
    const waterTarget = Number(active.waterTargetMl) || 2000;
    const waterPct = Math.min(100, Math.round((waterCur / waterTarget) * 100));

    const doneMap = readJSON(`omnitask_fit_done_${active.id}_${today}`, {});
    const habitsDone = (readJSON(HABITS_KEY, {})[`${active.id}_${today}`]) || {};
    const prs = (readJSON(PRS_KEY, {})[active.id]) || {};
    const weightLogs = readJSON(WEIGHT_KEY, []).filter(w => w.profileId === active.id);
    const logs = readJSON(LOGS_KEY, []).filter(l => l.profileId === active.id);
    const photos = readJSON(PHOTOS_KEY, []).filter(ph => ph.profileId === active.id);

    const shiftToday = getShiftInfoForDate(today);
    const weekDatesList = getWeekDates();
    const fitStreakDays = weekDatesList.filter(dIso => logs.some(l => l.date === dIso) || Number(waterMap[`${active.id}_${dIso}`] || 0) >= waterTarget).length;
    const fitQuickBar = `
      <div class="flex items-center justify-between gap-2 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-700/70">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-black shrink-0">🔥 Racha 7d: ${fitStreakDays}d</span>
          <span class="text-[11px] font-bold text-sky-300 truncate">💧 ${(waterCur / 1000).toFixed(2)}L / ${(waterTarget / 1000).toFixed(1)}L</span>
        </div>
        <button type="button" data-action="addFitnessWater" data-arg="250" class="px-2.5 py-1 rounded-lg ot-subtab-sky text-white text-[11px] font-black shrink-0 active:scale-95">+250 ml</button>
      </div>`;
    const shiftBanner = shiftToday.hasShift
      ? (shiftToday.isHeavy
          ? `<div class="px-3 py-2 rounded-xl bg-amber-950/50 border border-amber-500/40 text-[11px] text-amber-200 font-semibold">🕒 Turno exigente hoy (${esc(shiftToday.label)}): ideal rutina corta o estiramiento.</div>`
          : `<div class="px-3 py-2 rounded-xl bg-indigo-950/50 border border-indigo-500/40 text-[11px] text-indigo-200 font-semibold">🕒 Turno hoy (${esc(shiftToday.label)}): ajusta tu sesión a tu horario libre.</div>`)
      : `<div class="px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-[11px] text-emerald-200 font-semibold">✨ Día libre de turno: momento ideal para tu entrenamiento principal.</div>`;

    const tabsHtml = `
      <div class="grid grid-cols-4 gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-700/80 text-center text-[11px]">
        <button type="button" data-action="switchFitnessSubTab" data-arg="hoy" class="py-2 rounded-lg font-bold transition-all ${activeFitSubTab === 'hoy' ? 'ot-subtab-emerald shadow' : 'text-slate-400'}">🏋️ Hoy</button>
        <button type="button" data-action="switchFitnessSubTab" data-arg="peso" class="py-2 rounded-lg font-bold transition-all ${activeFitSubTab === 'peso' ? 'ot-subtab-cyan shadow' : 'text-slate-400'}">⚖️ Peso</button>
        <button type="button" data-action="switchFitnessSubTab" data-arg="agua" class="py-2 rounded-lg font-bold transition-all ${activeFitSubTab === 'agua' ? 'ot-subtab-sky shadow' : 'text-slate-400'}">💧 Agua</button>
        <button type="button" data-action="switchFitnessSubTab" data-arg="calendario" class="py-2 rounded-lg font-bold transition-all ${activeFitSubTab === 'calendario' ? 'ot-subtab-purple shadow' : 'text-slate-400'}">📅 Resumen</button>
      </div>`;

    let bodyHtml = '';
    if (activeFitSubTab === 'hoy') {
      const exRows = (active.routine || []).map(ex => {
        const isDone = !!doneMap[ex.id];
        const prInfo = prs[ex.name];
        const prBadge = prInfo ? `<span class="text-[11px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">🏆 PR ${prInfo.weight}kg</span>` : '';
        return `
          <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/75 border ${isDone ? 'border-emerald-500/50' : 'border-slate-700/70'}">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <button type="button" data-action="toggleFitnessExerciseDone" data-arg="${esc(ex.id)}" class="w-5 h-5 rounded-md flex items-center justify-center text-xs font-black shrink-0 ${isDone ? 'bg-emerald-500 text-slate-950' : 'border border-slate-500 text-transparent'}" aria-label="Completar ejercicio">✓</button>
              <div class="min-w-0 flex-1">
                <button type="button" data-action="toggleFitnessExerciseDone" data-arg="${esc(ex.id)}" class="block w-full text-left text-xs font-bold ${isDone ? 'line-through text-slate-400' : 'text-slate-100'} truncate">${esc(ex.name)}</button>
                <div class="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <button type="button" data-action="editFitnessExerciseRepsPrompt" data-arg="${esc(ex.id)}" class="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/80 text-slate-300 hover:text-white font-semibold active:scale-95">${ex.sets}×${esc(ex.reps)} ✏️</button>
                  ${prBadge}${ex.prevWeight > 0 ? `<span class="px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 font-semibold">Ant: ${ex.prevWeight} kg</span>` : ''}
                </div>
              </div>
            </div>
            <button type="button" data-action="updateExerciseWeightPrompt" data-arg="${esc(ex.id)}" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300 shrink-0">${ex.weight > 0 ? ex.weight + ' kg' : 'Peso'}</button>
          </div>`;
      }).join('');

      const habitChips = (active.habits || ['Creatina / Proteína', '10.000 pasos', 'Estiramiento']).map((hb, idx) => {
        const on = !!habitsDone[idx];
        return `<button type="button" data-action="toggleFitnessHabit" data-arg="${idx}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${on ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-slate-900/70 border-slate-700 text-slate-300'}">${on ? '✅ ' : '○ '}${esc(hb)}</button>`;
      }).join('');

      bodyHtml = `
        ${fitQuickBar}
        ${shiftBanner}
        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h4 class="text-xs font-black text-white">🎧 Modo Sesión & Descanso</h4>
              <p class="text-[11px] text-slate-400">Cronómetro + vibración automática</p>
            </div>
            <div class="flex items-center gap-1.5">
              <span id="fit-session-clock" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-cyan-300">${fmtSec(sessionSeconds)}</span>
              <button type="button" data-action="toggleFitnessSessionTimer" class="px-3 py-1.5 rounded-xl text-[11px] font-black text-white ${sessionRunning ? 'bg-rose-600' : 'ot-subtab-emerald'}">${sessionRunning ? '⏹ Terminar' : '▶ Iniciar'}</button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-1.5 flex-wrap pt-1 border-t border-slate-700/60">
            <span id="fit-rest-readout" class="text-[11px] font-bold text-slate-300">${restRemaining > 0 ? '⏱️ Descanso: ' + fmtSec(restRemaining) : '⏱️ Descanso entre series:'}</span>
            <div class="flex items-center gap-1">
              <button type="button" data-action="startFitnessRestTimer" data-arg="30" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300">30s</button>
              <button type="button" data-action="startFitnessRestTimer" data-arg="60" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300">60s</button>
              <button type="button" data-action="startFitnessRestTimer" data-arg="90" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300">90s</button>
              <button type="button" data-action="startFitnessRestTimer" data-arg="120" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300">2m</button>
            </div>
          </div>
        </div>

        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-xs font-black text-white truncate">🏋️ ${esc(active.routineName || 'Rutina de Hoy')}</h4>
            <button type="button" data-action="addCustomFitnessExercise" class="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-teal-300 shrink-0">+ Ejercicio</button>
          </div>
          <div class="space-y-1.5">${exRows || '<p class="text-xs text-slate-400">Elige una plantilla abajo para empezar.</p>'}</div>
          <div class="pt-2 border-t border-slate-700/60">
            <div class="text-[11px] font-bold text-slate-400 mb-1.5">📋 Plantillas rápidas (1 toque):</div>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" data-action="applyFitnessTemplate" data-arg="casa" class="px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-bold text-slate-200 text-left">🏠 Casa sin equipo</button>
              <button type="button" data-action="applyFitnessTemplate" data-arg="gym3" class="px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-bold text-slate-200 text-left">🏋️ Gimnasio 3 días</button>
              <button type="button" data-action="applyFitnessTemplate" data-arg="cardio" class="px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-bold text-slate-200 text-left">🚶 Cardio / Caminata</button>
              <button type="button" data-action="applyFitnessTemplate" data-arg="movilidad" class="px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-bold text-slate-200 text-left">🧘 Post-turno 12m</button>
            </div>
          </div>
        </div>

        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-black text-white">💊 Hábitos & Suplementos Hoy</h4>
            <button type="button" data-action="openFitnessQuickLogModal" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black">+ Registrar cardio/entreno</button>
          </div>
          <div class="flex flex-wrap gap-1.5">${habitChips}</div>
        </div>`;
    } else if (activeFitSubTab === 'peso') {
      const startW = Number(active.startWeight || curW);
      const diff = Math.round((curW - startW) * 10) / 10;
      const diffTxt = diff > 0 ? `+${diff} kg` : `${diff} kg`;
      const recentW = weightLogs.slice(0, 6).map(w => `<div class="flex justify-between text-[11px] py-1 border-b border-slate-800"><span class="text-slate-400">${esc(w.date)}</span><span class="font-bold text-slate-100">${w.weight} kg${w.waist ? ` · ${w.waist} cm` : ''}</span></div>`).join('');
      const photosHtml = photos.slice(0, 2).map(ph => `<div class="rounded-xl overflow-hidden border border-slate-700 bg-slate-900"><img src="${ph.dataUrl}" alt="Progreso" loading="lazy" decoding="async" class="w-full h-36 object-cover"><div class="p-1 text-center text-[11px] text-slate-300 font-bold">${esc(ph.date)}</div></div>`).join('');

      bodyHtml = `
        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-black text-white">⚖️ Control de Peso (🔒 100 % Local)</h4>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">IMC ${imc}</span>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-white">${curW} kg</strong><span class="text-[11px] text-slate-400">Actual</span></div>
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-emerald-400">${diffTxt}</strong><span class="text-[11px] text-slate-400">Cambio</span></div>
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-cyan-300">${active.goalWeight || 70} kg</strong><span class="text-[11px] text-slate-400">Meta</span></div>
          </div>
          <form data-submit="saveFitnessWeightEntry" class="grid grid-cols-3 gap-1.5">
            <input id="fit-weight-input" type="number" step="0.1" placeholder="Peso kg" class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white" required>
            <input id="fit-waist-input" type="number" step="0.5" placeholder="Cintura cm" class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white">
            <button type="submit" class="ot-subtab-cyan rounded-lg text-xs font-black text-white">Guardar</button>
          </form>
          <div>${recentW || '<p class="text-[11px] text-slate-400">Aún no hay mediciones nuevas.</p>'}</div>
        </div>

        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2">
          <h4 class="text-xs font-black text-white">🧮 Calculadora Rápida 1RM</h4>
          <div class="grid grid-cols-3 gap-1.5">
            <input id="fit-1rm-w" type="number" placeholder="Kg" data-input="calcFitness1RM" class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            <input id="fit-1rm-r" type="number" placeholder="Reps" data-input="calcFitness1RM" class="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            <button type="button" data-action="calcFitness1RM" class="bg-slate-800 border border-slate-700 rounded-lg text-xs font-bold text-cyan-300">Calcular</button>
          </div>
          <p id="fit-1rm-out" class="text-[11px] text-slate-300">Calcula tu fuerza máxima y pesos de trabajo.</p>
        </div>

        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-black text-white">📸 Fotos de Progreso (Privadas)</h4>
            <label class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-emerald-300 cursor-pointer">
              + Foto
              <input type="file" accept="image/*" class="hidden" data-change="handleFitnessPhotoUpload" data-pass="el">
            </label>
          </div>
          <div class="grid grid-cols-2 gap-2">${photosHtml || '<p class="col-span-2 text-[11px] text-slate-400">Guarda tus fotos aquí; nunca salen de tu dispositivo.</p>'}</div>
        </div>`;
    } else if (activeFitSubTab === 'agua') {
      const weekWater = getWeekDates().map(dIso => {
        const val = Number(waterMap[`${active.id}_${dIso}`] || 0);
        const dayLbl = dIso.slice(8);
        return `<div class="text-center p-1.5 rounded-lg bg-slate-900/80 border border-slate-800"><div class="text-[11px] text-slate-400">${dayLbl}</div><div class="text-[11px] font-black ${val >= waterTarget ? 'text-sky-300' : 'text-slate-300'}">${(val / 1000).toFixed(1)}L</div></div>`;
      }).join('');

      bodyHtml = `
        <div class="bg-[#1e2733] p-4 rounded-2xl border border-slate-700/60 space-y-3 text-center">
          <div class="text-3xl">💧</div>
          <h4 class="text-sm font-black text-white">Hidratación de Hoy</h4>
          <div class="text-2xl font-black text-sky-300">${(waterCur / 1000).toFixed(2)} L <span class="text-xs text-slate-400 font-semibold">/ ${(waterTarget / 1000).toFixed(1)} L</span></div>
          <div class="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div class="h-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all" style="width:${waterPct}%"></div>
          </div>
          <div class="flex items-center justify-center gap-2 pt-1">
            <button type="button" data-action="addFitnessWater" data-arg="-250" class="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300">-250 ml</button>
            <button type="button" data-action="addFitnessWater" data-arg="250" class="px-4 py-2 rounded-xl ot-subtab-sky text-xs font-black text-white">+250 ml</button>
            <button type="button" data-action="addFitnessWater" data-arg="500" class="px-4 py-2 rounded-xl ot-subtab-cyan text-xs font-black text-white">+500 ml</button>
          </div>
        </div>
        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2">
          <h4 class="text-xs font-black text-white">📅 Agua últimos 7 días</h4>
          <div class="grid grid-cols-7 gap-1">${weekWater}</div>
        </div>`;
    } else {
      const monthPrefix = today.slice(0, 7);
      const monthLogs = logs.filter(l => String(l.date).startsWith(monthPrefix));
      const totalMin = monthLogs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
      const totalKcal = monthLogs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
      const weekStrip = getWeekDates().map(dIso => {
        const sh = getShiftInfoForDate(dIso);
        const trained = logs.some(l => l.date === dIso);
        return `<div class="p-2 rounded-xl border text-center ${trained ? 'bg-emerald-500/20 border-emerald-400' : (sh.isHeavy ? 'bg-amber-950/40 border-amber-500/40' : 'bg-slate-900/70 border-slate-800')}">
          <div class="text-[11px] font-bold text-slate-400">${dIso.slice(8)}</div>
          <div class="text-sm">${trained ? '💪' : (sh.hasShift ? '🕒' : '✨')}</div>
          <div class="text-[11px] text-slate-300 truncate">${trained ? 'Hecho' : (sh.hasShift ? 'Turno' : 'Libre')}</div>
        </div>`;
      }).join('');

      bodyHtml = `
        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2.5">
          <h4 class="text-xs font-black text-slate-100">🔄 Tu Semana: Entrenos vs Turnos</h4>
          <div class="grid grid-cols-7 gap-1">${weekStrip}</div>
        </div>
        <div class="bg-[#1e2733] p-3.5 rounded-2xl border border-slate-700/60 space-y-2.5">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-black text-slate-100">📊 Resumen del Mes</h4>
            <button type="button" data-action="shareFitnessMonthlySummary" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-teal-500/40 text-[11px] font-bold text-teal-300 flex items-center gap-1 active:scale-95"><i class="fa-solid fa-share-nodes"></i> Compartir</button>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-emerald-400">${monthLogs.length}</strong><span class="text-[11px] text-slate-400">Sesiones</span></div>
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-cyan-300">${totalMin}m</strong><span class="text-[11px] text-slate-400">Tiempo</span></div>
            <div class="bg-slate-900/80 p-2 rounded-xl border border-slate-800"><strong class="block text-sm font-black text-amber-300">${totalKcal}</strong><span class="text-[11px] text-slate-400">kcal est.</span></div>
          </div>
        </div>`;
    }

    mainBox.innerHTML = `
      <div class="bg-[#1e2733] p-2 rounded-xl border border-slate-700/60 shadow-lg space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0 flex-1">
            <div data-action="openFitnessProfileModal" data-arg="true" title="Editar perfil" class="ot-hero-avatar-bills cursor-pointer active:scale-95 transition-transform overflow-hidden shrink-0" style="width:40px;height:40px;border-radius:10px;font-size:1.1rem;">${renderProfileAvatarHtml(active.avatar || active.avatarId, true)}</div>
            <div class="min-w-0 flex-1">
              <h3 class="text-xs font-black text-slate-100 leading-tight truncate">${esc(active.name)}</h3>
              <p class="text-[11px] text-teal-300 font-bold truncate">💪 ${weekDone}/${weekTarget} · ${curW} kg · IMC ${imc} · ${(waterCur / 1000).toFixed(1)}/${(waterTarget / 1000).toFixed(1)}L</p>
            </div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-action="openFitnessProfileModal" data-arg="true" class="w-7 h-7 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[11px] font-bold flex items-center justify-center shadow active:scale-95" title="Editar perfil" aria-label="Editar perfil"><i class="fa-solid fa-pen"></i></button>
            <button type="button" data-action="deleteActiveFitnessProfile" class="w-7 h-7 bg-red-500/15 text-red-300 border border-red-500/40 rounded-lg text-[11px] font-bold flex items-center justify-center active:scale-95" title="Eliminar perfil" aria-label="Eliminar perfil"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
        <div class="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
          <div class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all" style="width:${pct}%"></div>
        </div>
        ${!active.fitnessConfigured ? `
          <div id="fitness-complete-profile-banner" class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-teal-500/10 border border-teal-400/35">
            <div class="min-w-0">
              <p class="text-[11px] font-extrabold text-teal-200 leading-tight">Completa tus datos de Fitness</p>
              <p class="text-[11px] text-slate-400 truncate">Ajusta estatura, peso inicial, meta y objetivo.</p>
            </div>
            <button type="button" data-action="openFitnessProfileModal" data-arg="true" class="shrink-0 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold active:scale-95">Completar</button>
          </div>
        ` : ''}
      </div>
      ${tabsHtml}
      ${bodyHtml}
    `;
  };
})();
