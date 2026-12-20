// =========================================================================
// MÓDULO 21: INTERNACIONALIZACIÓN PROFUNDA (ES · EN · PT) - ETAPA COMPLETA
// =========================================================================
(function () {
  const LANG_KEY = 'omnitask_lang_v1';

  const DICT = {
    es: {
      nav_cal: 'CALENDARIO',
      nav_notes_1: 'EVENTOS', nav_notes_2: 'NOTAS',
      nav_mf_1: 'MANTENCIONES', nav_mf_2: 'FINANZAS',
      nav_care_1: 'FAMILIA', nav_care_2: 'SALUD',
      sub_turns: 'Turnos', sub_bills: 'Finanzas', sub_vehicles: 'Vehículos',
      sub_meds: 'Salud', sub_baby: 'Bebé', sub_pets: 'Mascotas', sub_fitness: 'Fitness',
      today_btn: 'HOY',
      months: ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'],
      weekdays: ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'],
      settings_title: 'Ajustes y Respaldos',
      lang_label: '🌐 Idioma de la app',
      welcome_title: '¡Bienvenido a OmniTask!',
      welcome_skip: 'Saltar',
      welcome_next: 'Siguiente',
      welcome_prev: 'Atrás',
      welcome_start: 'Empezar a usar OmniTask',
      w1_t: '1. Tu Calendario Central',
      w1_d: 'Toca cualquier día del mes para agregar notas con alarma, turnos laborales o medicinas al instante. Incluye feriados por país y cumpleaños.',
      w2_t: '2. A tu medida (oculta lo que no uses)',
      w2_d: 'Tienes Turnos, Finanzas, Vehículos, Salud + Ciclo privado, Bebé, Mascotas y 💪 Fitness. En Ajustes > Pestañas visibles puedes ocultar los submenús que no necesites.',
      w3_t: '3. Salas compartidas en familia',
      w3_d: 'Toca Sincronizar arriba para crear o unirte a una sala con código y compartir turnos, bebé, mascotas o finanzas en tiempo real.',
      w4_t: '4. 12 Widgets en tu pantalla',
      w4_d: 'Mantén presionado el fondo de tu celular → Widgets → elige OmniTask Hoy, Bebé, Turnos, Fitness, Medicinas, Finanzas o Mascotas. ¡Puedes achicarlos o agrandarlos!',
      toast_lang: 'Idioma actualizado a Español'
    },
    en: {
      nav_cal: 'CALENDAR',
      nav_notes_1: 'EVENTS', nav_notes_2: 'NOTES',
      nav_mf_1: 'MAINTENANCE', nav_mf_2: 'FINANCE',
      nav_care_1: 'FAMILY', nav_care_2: 'HEALTH',
      sub_turns: 'Shifts', sub_bills: 'Finance', sub_vehicles: 'Vehicles',
      sub_meds: 'Health', sub_baby: 'Baby', sub_pets: 'Pets', sub_fitness: 'Fitness',
      today_btn: 'TODAY',
      months: ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'],
      weekdays: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      settings_title: 'Settings & Backups',
      lang_label: '🌐 App Language',
      welcome_title: 'Welcome to OmniTask!',
      welcome_skip: 'Skip',
      welcome_next: 'Next',
      welcome_prev: 'Back',
      welcome_start: 'Start using OmniTask',
      w1_t: '1. Your Central Calendar',
      w1_d: 'Tap any day of the month to add notes with alarms, work shifts, or medications right away. Includes local holidays and birthdays.',
      w2_t: '2. Tailored to You (hide unused tabs)',
      w2_d: 'Includes Shifts, Finance, Vehicles, Health + Private Cycle, Baby, Pets, and 💪 Fitness. Hide any tab anytime in Settings > Visible Tabs.',
      w3_t: '3. Shared Family Rooms',
      w3_d: 'Tap Sync at the top to create or join a room with a code and share shifts, baby logs, pets, or bills in real time.',
      w4_t: '4. 12 Resizable Home Widgets',
      w4_d: 'Long-press your home screen → Widgets → pick OmniTask Today, Baby, Shifts, Fitness, Meds, Finance, or Pets. Resize them to fit!',
      toast_lang: 'Language set to English'
    },
    pt: {
      nav_cal: 'CALENDÁRIO',
      nav_notes_1: 'EVENTOS', nav_notes_2: 'NOTAS',
      nav_mf_1: 'MANUTENÇÃO', nav_mf_2: 'FINANÇAS',
      nav_care_1: 'FAMÍLIA', nav_care_2: 'SAÚDE',
      sub_turns: 'Turnos', sub_bills: 'Finanças', sub_vehicles: 'Veículos',
      sub_meds: 'Saúde', sub_baby: 'Bebê', sub_pets: 'Pets', sub_fitness: 'Fitness',
      today_btn: 'HOJE',
      months: ['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'],
      weekdays: ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'],
      settings_title: 'Ajustes e Backups',
      lang_label: '🌐 Idioma do aplicativo',
      welcome_title: 'Bem-vindo ao OmniTask!',
      welcome_skip: 'Pular',
      welcome_next: 'Próximo',
      welcome_prev: 'Voltar',
      welcome_start: 'Começar a usar o OmniTask',
      w1_t: '1. Seu Calendário Central',
      w1_d: 'Toque em qualquer dia do mês para adicionar notas com alarme, turnos de trabalho ou remédios na hora. Inclui feriados e aniversários.',
      w2_t: '2. Do seu jeito (oculte o que não usa)',
      w2_d: 'Você tem Turnos, Finanças, Veículos, Saúde + Ciclo privado, Bebê, Pets e 💪 Fitness. Em Ajustes > Abas visíveis você oculta o que não precisar.',
      w3_t: '3. Salas compartilhadas em família',
      w3_d: 'Toque em Sincronizar no topo para criar ou entrar em uma sala com código e compartilhar turnos, bebê, pets ou contas em tempo real.',
      w4_t: '4. 12 Widgets na sua tela',
      w4_d: 'Pressione a tela inicial do celular → Widgets → escolha OmniTask Hoje, Bebê, Turnos, Fitness, Remédios, Finanças ou Pets. Redimensionáveis!',
      toast_lang: 'Idioma alterado para Português'
    }
  };

  const _i18nData = window.OMNITASK_I18N_DATA || { PHRASES: { en: {}, pt: {} }, PLACEHOLDERS: { en: {}, pt: {} } };
  const PHRASES = _i18nData.PHRASES;
  const PLACEHOLDERS = _i18nData.PLACEHOLDERS;

  function translateDynamic(trimmed, lang) {
    if (lang === 'es') return trimmed;
    let dm;
    if ((dm = trimmed.match(/^Detectado en tu ubicación:\s*(.+)$/i))) {
      return lang === 'en' ? `Detected at your location: ${dm[1]}` : `Detectado na sua localização: ${dm[1]}`;
    }
    if ((dm = trimmed.match(/^Turnos, Salud, Bebé, Finanzas, Mascotas y Fitness están libres sin necesidad de videos\.\s*Compra OmniTask Premium \(([^)]+) pago único\) para Reportes PDF, perfiles ilimitados y todos los temas\.?$/i))) {
      return lang === 'en'
        ? `Shifts, Health, Baby, Finance, Pets, and Fitness are free without ads. Buy OmniTask Premium (${dm[1]} one-time) for PDF Reports, unlimited profiles, and all themes.`
        : `Turnos, Saúde, Bebê, Finanças, Mascotas e Fitness estão livres sem vídeos. Compre o OmniTask Premium (${dm[1]} pagamento único) para Relatórios em PDF, perfis ilimitados e todos os temas.`;
    }
    if ((dm = trimmed.match(/^Te quedan (\d+) hora\(s\) de prueba completa \(incluye PDF, múltiples perfiles y temas\)\. Turnos, Salud, Bebé, Finanzas, Mascotas y Fitness siguen libres sin videos\.?$/i))) {
      return lang === 'en'
        ? `You have ${dm[1]} hour(s) left in your full trial (includes PDF, multiple profiles, and themes). Shifts, Health, Baby, Finance, Pets, and Fitness remain free without ads.`
        : `Restam ${dm[1]} hora(s) do seu teste completo (inclui PDF, vários perfis e temas). Turnos, Saúde, Bebê, Finanças, Mascotas e Fitness continuam livres sem vídeos.`;
    }
    if ((dm = trimmed.match(/^⭐\s*OmniTask Premium\s*—\s*(.+)$/i))) {
      return `⭐ OmniTask Premium — ${dm[1]}`;
    }
    if ((dm = trimmed.match(/^Pago Único \(([^)]+)\)$/i))) {
      return lang === 'en' ? `One-Time Payment (${dm[1]})` : `Pagamento Único (${dm[1]})`;
    }
    if ((dm = trimmed.match(/^🔥 Racha 7d:\s*(\d+)d$/i))) {
      return lang === 'en' ? `🔥 7d Streak: ${dm[1]}d` : `🔥 Sequência 7d: ${dm[1]}d`;
    }
    if ((dm = trimmed.match(/^💉 Próximo:\s*(.+)$/i))) {
      return lang === 'en' ? `💉 Next: ${dm[1]}` : `💉 Próximo: ${dm[1]}`;
    }
    if ((dm = trimmed.match(/^(\d+)\.\s*(Largo|Noche|Día libre|Mañana|Tarde|Diurno|24h)$/i))) {
      const k = dm[2].toLowerCase();
      const mapEn = { largo: 'Long', noche: 'Night', 'día libre': 'Day off', 'mañana': 'Morning', tarde: 'Afternoon', diurno: 'Day', '24h': '24h' };
      const mapPt = { largo: 'Longo', noche: 'Noite', 'día libre': 'Folga', 'mañana': 'Manhã', tarde: 'Tarde', diurno: 'Diurno', '24h': '24h' };
      return `${dm[1]}. ${(lang === 'en' ? mapEn : mapPt)[k] || dm[2]}`;
    }
    if ((dm = trimmed.match(/^(⚠️|🚨)\s*([^:]+):\s*(Revisión Técnica|Permiso de Circulación|SOAP|Cambio de Aceite)$/i))) {
      const dk = dm[3].toLowerCase();
      const mapEn = { 'revisión técnica': 'Technical Inspection', 'permiso de circulación': 'Vehicle Registration', 'soap': 'SOAP', 'cambio de aceite': 'Oil Change' };
      const mapPt = { 'revisión técnica': 'Vistoria Técnica', 'permiso de circulación': 'Licenciamento', 'soap': 'Seguro Obrigatório', 'cambio de aceite': 'Troca de Óleo' };
      return `${dm[1]} ${dm[2].trim()}: ${(lang === 'en' ? mapEn : mapPt)[dk] || dm[3]}`;
    }
    if ((dm = trimmed.match(/^En (\d+)d$/i))) {
      return lang === 'en' ? `In ${dm[1]}d` : `Em ${dm[1]}d`;
    }
    if ((dm = trimmed.match(/^Disponible:\s*(.+)$/i))) {
      return lang === 'en' ? `Available: ${dm[1]}` : `Disponível: ${dm[1]}`;
    }
    if ((dm = trimmed.match(/^Excedido:\s*(.+)$/i))) {
      return lang === 'en' ? `Over budget: ${dm[1]}` : `Excedido: ${dm[1]}`;
    }
    if ((dm = trimmed.match(/^📊\s*Adherencia 7d:\s*(\d+)%\s*\((\d+\/\d+)\)$/i))) {
      return lang === 'en' ? `📊 7d Adherence: ${dm[1]}% (${dm[2]})` : `📊 Adesão 7d: ${dm[1]}% (${dm[2]})`;
    }
    if ((dm = trimmed.match(/^⏱️\s*Mes:\s*(\d+) turnos\s*·\s*~(\d+)h$/i))) {
      return lang === 'en' ? `⏱️ Month: ${dm[1]} shifts · ~${dm[2]}h` : `⏱️ Mês: ${dm[1]} turnos · ~${dm[2]}h`;
    }
    if ((dm = trimmed.match(/^\+(\d+) más$/i))) {
      return lang === 'en' ? `+${dm[1]} more` : `+${dm[1]} mais`;
    }
    if ((dm = trimmed.match(/^⚠️\s*Hay (\d+) día\(s\) con turnos en este rango\.?$/i))) {
      return lang === 'en'
        ? `⚠️ ${dm[1]} day(s) already have shifts in this range.`
        : `⚠️ Há ${dm[1]} dia(s) com turnos neste intervalo.`;
    }
    let m;
    // Tira resumen de HOY (#today-summary-inline y chips)
    if (trimmed.includes(' · ') && /(?:🕒|📝|🎂|💍|❤️‍🩹|💊|👶|🚗|💸)/.test(trimmed)) {
      return trimmed.split(' · ').map(seg => translateDynamic(seg.trim(), lang)).join(' · ');
    }
    if ((m = trimmed.match(/^🕒\s*(Turno|Mañana|Tarde|Noche|Día|Libre)$/i))) {
      const w = m[1].toLowerCase();
      const mapEn = { turno: 'Shift', 'mañana': 'Morning', tarde: 'Afternoon', noche: 'Night', 'día': 'Day', libre: 'Off' };
      const mapPt = { turno: 'Turno', 'mañana': 'Manhã', tarde: 'Tarde', noche: 'Noite', 'día': 'Dia', libre: 'Folga' };
      return `🕒 ${(lang === 'en' ? mapEn : mapPt)[w] || m[1]}`;
    }
    if ((m = trimmed.match(/^📝\s*(\d+)\s+notas?$/i))) {
      return lang === 'en' ? `📝 ${m[1]} ${m[1] === '1' ? 'note' : 'notes'}` : `📝 ${m[1]} ${m[1] === '1' ? 'nota' : 'notas'}`;
    }
    if ((m = trimmed.match(/^🎂\s*(\d+)\s+cumple$/i))) {
      return lang === 'en' ? `🎂 ${m[1]} bday` : `🎂 ${m[1]} aniv.`;
    }
    if ((m = trimmed.match(/^💍\s*(\d+)\s+aniv\.?$/i))) {
      return lang === 'en' ? `💍 ${m[1]} anniv.` : `💍 ${m[1]} bodas`;
    }
    if ((m = trimmed.match(/^❤️‍🩹\s*(\d+)\s+salud$/i))) {
      return lang === 'en' ? `❤️‍🩹 ${m[1]} health` : `❤️‍🩹 ${m[1]} saúde`;
    }
    if ((m = trimmed.match(/^(❤️‍🩹|👶)\s*(\d+)\s+control(?:es)?$/i))) {
      return lang === 'en' ? `${m[1]} ${m[2]} ${m[2] === '1' ? 'visit' : 'visits'}` : `${m[1]} ${m[2]} ${m[2] === '1' ? 'consulta' : 'consultas'}`;
    }
    if ((m = trimmed.match(/^(💊|👶)\s*(\d+)\s+tomas?(\s+med\.)?$/i))) {
      const med = m[3] ? ' med.' : '';
      return lang === 'en' ? `${m[1]} ${m[2]} ${m[2] === '1' ? 'dose' : 'doses'}${med}` : `${m[1]} ${m[2]} ${m[2] === '1' ? 'dose' : 'doses'}${med}`;
    }
    if ((m = trimmed.match(/^👶\s*(\d+)\s+bebé$/i))) {
      return lang === 'en' ? `👶 ${m[1]} baby` : `👶 ${m[1]} bebê`;
    }
    if ((m = trimmed.match(/^🚗\s*(\d+)\s+por vencer$/i))) {
      return lang === 'en' ? `🚗 ${m[1]} due soon` : `🚗 ${m[1]} a vencer`;
    }
    if ((m = trimmed.match(/^🚗\s*(Rev\. Técnica|Permiso|Cambio de Aceite|Trámite)(\s*\(\+\d+\))?$/i))) {
      const lbl = m[1].toLowerCase();
      const extra = m[2] || '';
      const mapEn = { 'rev. técnica': 'Inspection', permiso: 'Registration', 'cambio de aceite': 'Oil Change', 'trámite': 'Task' };
      const mapPt = { 'rev. técnica': 'Vistoria', permiso: 'Licenciamento', 'cambio de aceite': 'Troca de Óleo', 'trámite': 'Pendência' };
      return `🚗 ${(lang === 'en' ? mapEn : mapPt)[lbl] || m[1]}${extra}`;
    }
    if ((m = trimmed.match(/^💸\s*(\d+)\s+(?:cuenta|cuentas|por vencer)$/i))) {
      return lang === 'en' ? `💸 ${m[1]} ${m[1] === '1' ? 'bill' : 'bills'}` : `💸 ${m[1]} ${m[1] === '1' ? 'conta' : 'contas'}`;
    }
    if ((m = trimmed.match(/^(\d+)\s+en\s+total$/i))) {
      return lang === 'en' ? `${m[1]} total` : `${m[1]} no total`;
    }
    if ((m = trimmed.match(/^(\d+)\s+reg\.$/i))) {
      return lang === 'en' ? `${m[1]} log${m[1] === '1' ? '' : 's'}` : `${m[1]} reg.`;
    }
    if ((m = trimmed.match(/^(\d+)\s+vehículos?\s*·\s*(\d+\/\d+)\s+realizadas$/i))) {
      return lang === 'en'
        ? `${m[1]} ${m[1] === '1' ? 'vehicle' : 'vehicles'} · ${m[2]} completed`
        : `${m[1]} ${m[1] === '1' ? 'veículo' : 'veículos'} · ${m[2]} concluídas`;
    }
    if ((m = trimmed.match(/^Día\s+(\d+)\s+de\s+tu\s+periodo$/i))) {
      return lang === 'en' ? `Day ${m[1]} of your period` : `Dia ${m[1]} do seu período`;
    }
    if ((m = trimmed.match(/^(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s+de\s+(\d{4})$/i))) {
      const idxM = DICT.es.months.indexOf(m[1].toUpperCase());
      if (idxM >= 0) {
        const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
        return lang === 'en' ? `${cap(DICT.en.months[idxM])} ${m[2]}` : `${cap(DICT.pt.months[idxM])} de ${m[2]}`;
      }
    }
    if ((m = trimmed.match(/^(\d{2})-(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)$/i))) {
      const mEn = { ene:'Jan', feb:'Feb', mar:'Mar', abr:'Apr', may:'May', jun:'Jun', jul:'Jul', ago:'Aug', sep:'Sep', oct:'Oct', nov:'Nov', dic:'Dec' };
      const mPt = { ene:'jan', feb:'fev', mar:'mar', abr:'abr', may:'mai', jun:'jun', jul:'jul', ago:'ago', sep:'set', oct:'out', nov:'nov', dic:'dez' };
      const key = m[2].toLowerCase();
      return lang === 'en' ? `${mEn[key]} ${m[1]}` : `${m[1]}-${mPt[key]}`;
    }
    if ((m = trimmed.match(/^(\d+)\s+tarros?$/i))) {
      return lang === 'en' ? `${m[1]} ${m[1] === '1' ? 'can' : 'cans'}` : `${m[1]} ${m[1] === '1' ? 'lata' : 'latas'}`;
    }
    if ((m = trimmed.match(/^(~?\d+)\s+días?$/i))) {
      return lang === 'en' ? `${m[1]} ${m[1].replace('~','') === '1' ? 'day' : 'days'}` : `${m[1]} ${m[1].replace('~','') === '1' ? 'dia' : 'dias'}`;
    }
    if ((m = trimmed.match(/^No hay cambios de pañal registrados hoy\s*\(([^)]+)\)\.?$/i))) {
      return lang === 'en'
        ? `No diaper changes logged today (${m[1]}).`
        : `Nenhuma troca de fralda registrada hoje (${m[1]}).`;
    }
    if ((m = trimmed.match(/^Acumulado histórico de\s+(.+)$/i))) {
      return lang === 'en' ? `All-time total for ${m[1]}` : `Acumulado histórico de ${m[1]}`;
    }
    if ((m = trimmed.match(/^(💪\s*)?(\d+)\s*\/\s*(\d+)\s+entrenos esta semana$/i))) {
      const ico = m[1] || '';
      return lang === 'en' ? `${ico}${m[2]} / ${m[3]} workouts this week` : `${ico}${m[2]} / ${m[3]} treinos esta semana`;
    }
    if ((m = trimmed.match(/^Peso:\s*([^·]+)\s*·\s*IMC\s*([^·]+)\s*·\s*Agua\s*(.+)$/i))) {
      return lang === 'en'
        ? `Weight: ${m[1].trim()} · BMI ${m[2].trim()} · Water ${m[3].trim()}`
        : `Peso: ${m[1].trim()} · IMC ${m[2].trim()} · Água ${m[3].trim()}`;
    }
    if ((m = trimmed.match(/^IMC\s+([\d.,]+)$/i))) {
      return lang === 'en' ? `BMI ${m[1]}` : `IMC ${m[1]}`;
    }
    if ((m = trimmed.match(/^(\+?\d+)\s+u\.$/i))) {
      return lang === 'en' ? `${m[1]} pcs` : `${m[1]} un.`;
    }
    if ((m = trimmed.match(/^(~?\d+)\/día$/i))) {
      return lang === 'en' ? `${m[1]}/day` : `${m[1]}/dia`;
    }
    if ((m = trimmed.match(/^No hay registros de comida para esta fecha\s*\(([^)]+)\)\.?$/i))) {
      return lang === 'en'
        ? `No feeding logs for this date (${m[1]}).`
        : `Nenhum registro de alimentação para esta data (${m[1]}).`;
    }
    if ((m = trimmed.match(/^\((\d+)\s+paq\.\)$/i))) {
      return lang === 'en' ? `(${m[1]} ${m[1] === '1' ? 'pack' : 'packs'})` : `(${m[1]} ${m[1] === '1' ? 'pct.' : 'pcts.'})`;
    }
    if ((m = trimmed.match(/^(?:🚼\s*)?CAMBIOS DE PAÑAL EN ESTE PERIODO\s*\((\d+)\)$/i))) {
      return lang === 'en' ? `🚼 DIAPER CHANGES IN THIS PERIOD (${m[1]})` : `🚼 TROCAS DE FRALDA NESTE PERÍODO (${m[1]})`;
    }
    if ((m = trimmed.match(/^No hay sesiones de sueño registradas hoy\s*\(([^)]+)\)\.?$/i))) {
      return lang === 'en'
        ? `No sleep sessions logged today (${m[1]}).`
        : `Nenhuma sessão de sono registrada hoje (${m[1]}).`;
    }
    if ((m = trimmed.match(/^(👶\s*)?Cambio de Pañal de\s+(.+)$/i))) {
      const ico = m[1] || '';
      return lang === 'en' ? `${ico}Diaper Change · ${m[2]}` : `${ico}Troca de Fralda · ${m[2]}`;
    }
    if ((m = trimmed.match(/^(🍼\s*)?Alimentación de\s+(.+)$/i))) {
      const ico = m[1] || '';
      return lang === 'en' ? `${ico}Feeding · ${m[2]}` : `${ico}Alimentação · ${m[2]}`;
    }
    if ((m = trimmed.match(/^Próximos controles\s*\((\d+)\)$/i))) {
      return lang === 'en' ? `Upcoming checkups (${m[1]})` : `Próximas consultas (${m[1]})`;
    }
    if ((m = trimmed.match(/^(?:📅\s*|🗓️\s*)?Agendar Control para\s+(.+)$/i))) {
      return lang === 'en' ? `Schedule Checkup for ${m[1]}` : `Agendar Consulta para ${m[1]}`;
    }
    if ((m = trimmed.match(/^Llega en\s+(\d+)\s+días?$/i))) {
      return lang === 'en' ? `Due in ${m[1]} ${m[1] === '1' ? 'day' : 'days'}` : `Chega em ${m[1]} ${m[1] === '1' ? 'dia' : 'dias'}`;
    }
    if ((m = trimmed.match(/^Dura\s+(\d+)\s+días?\s*\(hasta el\s+(\d{1,2})\s+([a-z]{3})\)$/i))) {
      const mEn = { ene:'Jan', feb:'Feb', mar:'Mar', abr:'Apr', may:'May', jun:'Jun', jul:'Jul', ago:'Aug', sep:'Sep', oct:'Oct', nov:'Nov', dic:'Dec' };
      const mPt = { ene:'jan', feb:'fev', mar:'mar', abr:'abr', may:'mai', jun:'jun', jul:'jul', ago:'ago', sep:'set', oct:'out', nov:'nov', dic:'dez' };
      const key = m[3].toLowerCase();
      return lang === 'en'
        ? `Lasts ${m[1]} ${m[1] === '1' ? 'day' : 'days'} (until ${mEn[key] || m[3]} ${m[2]})`
        : `Dura ${m[1]} ${m[1] === '1' ? 'dia' : 'dias'} (até ${m[2]} ${mPt[key] || m[3]})`;
    }
    if ((m = trimmed.match(/^Tratamientos\s*\((\d+)\)$/i))) {
      return lang === 'en' ? `Treatments (${m[1]})` : `Tratamentos (${m[1]})`;
    }
    if ((m = trimmed.match(/^(?:💊\s*)?Medicamento para\s+(.+)$/i))) {
      return lang === 'en' ? `Medication for ${m[1]}` : `Medicamento para ${m[1]}`;
    }
    if ((m = trimmed.match(/^(📈\s*)?CURVA DE CRECIMIENTO\s*\((\d+)\)$/i))) {
      const ico = m[1] || '';
      return lang === 'en' ? `${ico}GROWTH CHART (${m[2]})` : `${ico}CURVA DE CRESCIMENTO (${m[2]})`;
    }
    if ((m = trimmed.match(/^([\u{1F300}-\u{1FAFF}\u2600-\u27BF\s]+)\s+(Aries|Tauro|Géminis|Cáncer|Leo|Virgo|Libra|Escorpio|Sagitario|Capricornio|Acuario|Piscis|Rata|Buey|Tigre|Conejo|Dragón|Serpiente|Caballo|Cabra|Mono|Gallo|Perro|Cerdo)$/u))) {
      const signTrans = PHRASES[lang] && PHRASES[lang][m[2]];
      if (signTrans) return `${m[1].trim()} ${signTrans}`;
    }
    if ((m = trimmed.match(/^Peso actual \(kg\) para "([^"]+)":$/i))) {
      return lang === 'en' ? `Current weight (kg) for "${m[1]}":` : `Peso atual (kg) para "${m[1]}":`;
    }
    if ((m = trimmed.match(/^¿Eliminar el perfil Fitness "([^"]+)" y sus registros\?$/i))) {
      return lang === 'en' ? `Delete Fitness profile "${m[1]}" and all logs?` : `Excluir o perfil Fitness "${m[1]}" e seus registros?`;
    }
    if ((m = trimmed.match(/^Sesión pausada \(([^)]+)\)\. ¿Guardar como entrenamiento completado.*$/i))) {
      return lang === 'en' ? `Session paused (${m[1]}). Save as completed workout?` : `Sessão pausada (${m[1]}). Salvar como treino concluído?`;
    }
    if ((m = trimmed.match(/^Próximo:\s*(.+)$/i))) {
      return lang === 'en' ? `Next: ${m[1]}` : `Próximo: ${m[1]}`;
    }
    if ((m = trimmed.match(/^\(Cumplirá\s+(\d+)\s+años?\s+de\s+aniversario\)$/i))) {
      return lang === 'en'
        ? `(Turning ${m[1]} ${m[1] === '1' ? 'yr' : 'yrs'} anniversary)`
        : `(Fará ${m[1]} ${m[1] === '1' ? 'ano' : 'anos'} de aniversário)`;
    }
    if ((m = trimmed.match(/^(Mañana|Tarde|Noche|Día|Libre)(\s*·\s*.+)$/i))) {
      const w = m[1].toLowerCase();
      const mapEn = { 'mañana': 'Morning', tarde: 'Afternoon', noche: 'Night', 'día': 'Day', libre: 'Off' };
      const mapPt = { 'mañana': 'Manhã', tarde: 'Tarde', noche: 'Noite', 'día': 'Dia', libre: 'Folga' };
      return `${(lang === 'en' ? mapEn : mapPt)[w] || m[1]}${m[2]}`;
    }
    if ((m = trimmed.match(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo),\s+(\d{1,2})\s+de\s+(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s+de\s+(\d{4})(.*)$/i))) {
      const dMapEn = { lunes: 'Monday', martes: 'Tuesday', 'miércoles': 'Wednesday', jueves: 'Thursday', viernes: 'Friday', 'sábado': 'Saturday', domingo: 'Sunday' };
      const dMapPt = { lunes: 'Segunda-feira', martes: 'Terça-feira', 'miércoles': 'Quarta-feira', jueves: 'Quinta-feira', viernes: 'Sexta-feira', 'sábado': 'Sábado', domingo: 'Domingo' };
      const mMapEn = { enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June', julio: 'July', agosto: 'August', septiembre: 'September', octubre: 'October', noviembre: 'November', diciembre: 'December' };
      const mMapPt = { enero: 'Janeiro', febrero: 'Fevereiro', marzo: 'Março', abril: 'Abril', mayo: 'Maio', junio: 'Junho', julio: 'Julho', agosto: 'Agosto', septiembre: 'Setembro', octubre: 'Outubro', noviembre: 'Novembro', diciembre: 'Dezembro' };
      const dKey = m[1].toLowerCase();
      const mKey = m[3].toLowerCase();
      if (lang === 'en') return `${dMapEn[dKey]}, ${mMapEn[mKey]} ${m[2]}, ${m[4]}${m[5] || ''}`;
      return `${dMapPt[dKey]}, ${m[2]} de ${mMapPt[mKey]} de ${m[4]}${m[5] || ''}`;
    }
    if ((m = trimmed.match(/^(\d+)\s+Registrados?$/))) {
      return lang === 'en' ? `${m[1]} Saved` : `${m[1]} Salvos`;
    }
    if ((m = trimmed.match(/^(\d+)\s+Aniversarios?$/))) {
      return lang === 'en' ? `${m[1]} ${m[1] === '1' ? 'Anniversary' : 'Anniversaries'}` : `${m[1]} ${m[1] === '1' ? 'Aniversário' : 'Aniversários'}`;
    }
    if ((m = trimmed.match(/^Global:\s*(\d+)\s+Notas$/))) {
      return lang === 'en' ? `Total: ${m[1]} Notes` : `Total: ${m[1]} Notas`;
    }
    if ((m = trimmed.match(/^(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s+(\d{4})$/i))) {
      const upM = m[1].toUpperCase();
      const idx = DICT.es.months.indexOf(upM);
      if (idx >= 0) return `${DICT[lang].months[idx]} ${m[2]}`;
    }
    if ((m = trimmed.match(/^(\d+)\s+de\s+(\d+)$/))) {
      return lang === 'en' ? `${m[1]} of ${m[2]}` : `${m[1]} de ${m[2]}`;
    }
    if ((m = trimmed.match(/^(\d+)%\s+pagado$/))) {
      return lang === 'en' ? `${m[1]}% paid` : `${m[1]}% pago`;
    }
    if ((m = trimmed.match(/^(\d+)\s+Notas?$/))) {
      return lang === 'en' ? `${m[1]} Notes` : `${m[1]} Notas`;
    }
    if ((m = trimmed.match(/^(\d+)\s+Próximos?$/))) {
      return lang === 'en' ? `${m[1]} Upcoming` : `${m[1]} Próximos`;
    }
    if ((m = trimmed.match(/^Hoy\s*\((\d+)\)$/))) {
      return lang === 'en' ? `Today (${m[1]})` : `Hoje (${m[1]})`;
    }
    if ((m = trimmed.match(/^Historial y Estadísticas\s*\((\d+)\)$/))) {
      return lang === 'en' ? `History & Stats (${m[1]})` : `Histórico e Estatísticas (${m[1]})`;
    }
    if ((m = trimmed.match(/^(\d+)\s+porciones?$/))) {
      return lang === 'en' ? `${m[1]} servings` : `${m[1]} porções`;
    }
    if ((m = trimmed.match(/^(\d+)\s+días desde su nacimiento$/))) {
      return lang === 'en' ? `${m[1]} days since birth` : `${m[1]} dias desde o nascimento`;
    }
    if ((m = trimmed.match(/^(\d+)\s+años?\s*·\s*(\d+)\s+mes(?:es)?\s*·\s*(\d+)\s+días?$/))) {
      return lang === 'en' ? `${m[1]}y · ${m[2]}m · ${m[3]}d` : `${m[1]} anos · ${m[2]} meses · ${m[3]} dias`;
    }
    if ((m = trimmed.match(/^(\d+)\s+años?$/))) {
      return lang === 'en' ? (m[1] === '1' ? '1 yr' : `${m[1]} yrs`) : (m[1] === '1' ? '1 ano' : `${m[1]} anos`);
    }
    if ((m = trimmed.match(/^(\d+)\s+(?:vez|veces)$/))) {
      return lang === 'en' ? (m[1] === '1' ? '1 time' : `${m[1]} times`) : (m[1] === '1' ? '1 vez' : `${m[1]} vezes`);
    }
    if ((m = trimmed.match(/^Horas de esta semana\s*(.*)$/))) {
      return lang === 'en' ? `Hours this week ${m[1]}` : `Horas desta semana ${m[1]}`;
    }
    if ((m = trimmed.match(/^(\d+)\s+turnos?\s*·\s*(.+)$/))) {
      return lang === 'en' ? `${m[1]} ${m[1] === '1' ? 'shift' : 'shifts'} · ${m[2]}` : `${m[1]} ${m[1] === '1' ? 'turno' : 'turnos'} · ${m[2]}`;
    }
    if ((m = trimmed.match(/^En\s+(\d+)\s+días?$/))) {
      const n = m[1];
      return lang === 'en' ? (n === '1' ? 'In 1 day' : `In ${n} days`) : (n === '1' ? 'Em 1 dia' : `Em ${n} dias`);
    }
    if ((m = trimmed.match(/^(\d+)\s+días?$/))) {
      const n = m[1];
      return lang === 'en' ? (n === '1' ? '1 day' : `${n} days`) : (n === '1' ? '1 dia' : `${n} dias`);
    }
    if ((m = trimmed.match(/^Cada\s+(\d+)\s+horas$/))) {
      return lang === 'en' ? `Every ${m[1]} hours` : `A cada ${m[1]} horas`;
    }
    return null;
  }

  function translateDocumentDOM(lang) {
    const map = PHRASES[lang];
    const phMap = PLACEHOLDERS[lang];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node._otOrigText === undefined) {
        node._otOrigText = node.nodeValue;
      }
      const orig = node._otOrigText;
      if (!orig || !orig.trim()) continue;
      if (lang === 'es') {
        if (node.nodeValue !== orig) node.nodeValue = orig;
        continue;
      }
      const trimmed = orig.trim();
      let repl = (map && map[trimmed]) || translateDynamic(trimmed, lang);
      if (!repl && map) {
        if (!PHRASES._lowerCache) PHRASES._lowerCache = {};
        if (!PHRASES._lowerCache[lang]) {
          const lc = {};
          for (const k of Object.keys(map)) lc[k.toLowerCase()] = map[k];
          PHRASES._lowerCache[lang] = lc;
        }
        repl = PHRASES._lowerCache[lang][trimmed.toLowerCase()] || null;
      }
      if (repl) {
        const nextVal = orig.replace(trimmed, repl);
        if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
      }
    }

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      if (el.dataset.otOrigPh === undefined) el.dataset.otOrigPh = el.placeholder;
      const origPh = el.dataset.otOrigPh;
      if (lang === 'es') {
        if (el.placeholder !== origPh) el.placeholder = origPh;
      } else if (phMap && phMap[origPh]) {
        if (el.placeholder !== phMap[origPh]) el.placeholder = phMap[origPh];
      }
    });
  }

  window.getOmniTaskLangPref = function () {
    try { return window.OmniStore.get(LANG_KEY) || 'auto'; } catch (_) { return 'auto'; }
  };

  window.getOmniTaskLang = function () {
    const pref = window.getOmniTaskLangPref();
    if (pref === 'en' || pref === 'pt' || pref === 'es') return pref;
    const nav = String((navigator.language || 'es')).toLowerCase();
    if (nav.startsWith('en')) return 'en';
    if (nav.startsWith('pt')) return 'pt';
    return 'es';
  };

  window.t = function (key, fallback) {
    const lang = window.getOmniTaskLang();
    return (DICT[lang] && DICT[lang][key] !== undefined) ? DICT[lang][key] : (DICT.es[key] !== undefined ? DICT.es[key] : (fallback || key));
  };

  function setTwoLineTabLabel(btnId, line1, line2) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const spans = btn.querySelectorAll('span');
    if (spans.length >= 2) spans[1].innerHTML = `${line1}<br class="md:hidden"> ${line2}`;
  }

  function setSubTabLabel(btnId, text) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const spans = btn.querySelectorAll('span');
    if (spans.length >= 2) spans[1].textContent = text;
  }

  let _applying = false;
  window.applyOmniTaskI18n = function () {
    if (_applying) return;
    _applying = true;
    try {
      const lang = window.getOmniTaskLang();
      const d = DICT[lang] || DICT.es;
      document.documentElement.lang = lang;

      const sel = document.getElementById('ot-lang-setting');
      if (sel) sel.value = window.getOmniTaskLangPref();

      const calLbl = document.getElementById('tab-calendar-label');
      if (calLbl) calLbl.textContent = d.nav_cal;
      setTwoLineTabLabel('tab-summary-btn', d.nav_notes_1, d.nav_notes_2);
      setTwoLineTabLabel('tab-vehicles-btn', d.nav_mf_1, d.nav_mf_2);
      setTwoLineTabLabel('tab-meds-btn', d.nav_care_1, d.nav_care_2);

      setSubTabLabel('mf-subtab-turns', d.sub_turns);
      setSubTabLabel('mf-subtab-bills', d.sub_bills);
      setSubTabLabel('mf-subtab-vehicles', d.sub_vehicles);
      setSubTabLabel('care-subtab-meds', d.sub_meds);
      setSubTabLabel('care-subtab-baby', d.sub_baby);
      setSubTabLabel('care-subtab-pets', d.sub_pets);
      setSubTabLabel('care-subtab-fitness', d.sub_fitness);

      const todayBtn = document.querySelector('button[data-action="goToToday"]');
      if (todayBtn) todayBtn.textContent = d.today_btn;

      const setTitleText = document.getElementById('settings-title-text');
      const setTitle = document.getElementById('settings-modal-title');
      if (setTitleText) setTitleText.textContent = d.settings_title;
      else if (setTitle) setTitle.innerHTML = `<i class="fa-solid fa-gear text-teal-400"></i> ${d.settings_title}`;
      const langLbl = document.getElementById('ot-lang-label');
      if (langLbl) langLbl.textContent = d.lang_label;

      const wTitle = document.getElementById('welcome-onboarding-title');
      if (wTitle) wTitle.textContent = d.welcome_title;
      const wSkip = document.getElementById('welcome-skip-btn');
      if (wSkip) wSkip.textContent = d.welcome_skip;
      const wPrev = document.getElementById('welcome-prev-btn');
      if (wPrev) wPrev.textContent = d.welcome_prev;
      for (let i = 1; i <= 4; i++) {
        const box = document.getElementById(`welcome-step-${i}`);
        if (box) {
          const h4 = box.querySelector('h4');
          const p = box.querySelector('p');
          if (h4) h4.textContent = d[`w${i}_t`];
          if (p) p.textContent = d[`w${i}_d`];
        }
      }

      const wdHeader = document.getElementById('weekdays-header');
      if (wdHeader && wdHeader.children.length === 7 && typeof weekStart !== 'undefined') {
        for (let k = 0; k < 7; k++) {
          const dow = (weekStart + k) % 7;
          wdHeader.children[k].textContent = d.weekdays[dow];
        }
      }
      const mt = document.getElementById('month-year-title');
      if (mt && typeof currentDate !== 'undefined' && currentDate) {
        mt.textContent = `${d.months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
      }

      translateDocumentDOM(lang);
    } finally {
      _applying = false;
    }
  };

  function ensureLangPackLoaded(lang) {
    if (lang === 'es' || typeof window.otLoadLanguagePack !== 'function') {
      return Promise.resolve();
    }
    return window.otLoadLanguagePack(lang).catch(_err => {
      if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err);
    });
  }

  window.setOmniTaskLang = function (val) {
    const clean = (val === 'en' || val === 'pt' || val === 'es') ? val : 'auto';
    try { window.OmniStore.set(LANG_KEY, clean); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
    const resolved = window.getOmniTaskLang();
    const applyNow = () => {
      if (typeof renderAll === 'function') {
        try { renderAll(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
      }
      window.applyOmniTaskI18n();
      setTimeout(window.applyOmniTaskI18n, 60);
      if (typeof showToast === 'function') {
        showToast('OmniTask', window.t('toast_lang'), 'fa-globe', 'text-teal-400');
      }
    };
    if (resolved !== 'es' && PHRASES[resolved] && Object.keys(PHRASES[resolved]).length === 0) {
      ensureLangPackLoaded(resolved).then(applyNow);
    } else {
      applyNow();
    }
  };


  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.showToast === 'function' && !window._otToastI18nWrapped) {
      const origToast = window.showToast;
      window.showToast = function (title, msg, icon, color) {
        const lang = window.getOmniTaskLang();
        const map = PHRASES[lang];
        const tTitle = (lang !== 'es' && map && map[title]) ? map[title] : title;
        const tMsg = (lang !== 'es' && map && map[msg]) ? map[msg] : msg;
        return origToast(tTitle, tMsg, icon, color);
      };
      window._otToastI18nWrapped = true;
    }
    if (typeof window.prompt === 'function' && !window._otPromptI18nWrapped) {
      const origPrompt = window.prompt.bind(window);
      window.prompt = function (msg, defVal) {
        const lang = window.getOmniTaskLang();
        const map = PHRASES[lang];
        const tMsg = (lang !== 'es' && msg) ? ((map && map[msg]) || translateDynamic(String(msg).trim(), lang) || msg) : msg;
        const tDef = (lang !== 'es' && defVal === 'pesas') ? (lang === 'en' ? 'weights' : 'musculação') : defVal;
        return origPrompt(tMsg, tDef);
      };
      window._otPromptI18nWrapped = true;
    }
    if (typeof window.confirm === 'function' && !window._otConfirmI18nWrapped) {
      const origConfirm = window.confirm.bind(window);
      window.confirm = function (msg) {
        const lang = window.getOmniTaskLang();
        const map = PHRASES[lang];
        const tMsg = (lang !== 'es' && msg) ? ((map && map[msg]) || translateDynamic(String(msg).trim(), lang) || msg) : msg;
        return origConfirm(tMsg);
      };
      window._otConfirmI18nWrapped = true;
    }
    const _bootLang = window.getOmniTaskLang();
    if (_bootLang !== 'es') {
      ensureLangPackLoaded(_bootLang).then(() => {
        try { window.applyOmniTaskI18n(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
        requestAnimationFrame(() => {
          try { window.applyOmniTaskI18n(); } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
          if (typeof window._hideOmniTaskSplash === 'function') window._hideOmniTaskSplash();
        });
      });
    } else if (typeof window._hideOmniTaskSplash === 'function') {
      window._hideOmniTaskSplash();
    }
    try {
      let timer = null;
      const obs = new MutationObserver(() => {
        if (_applying || window.getOmniTaskLang() === 'es') return;
        clearTimeout(timer);
        timer = setTimeout(window.applyOmniTaskI18n, 45);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
  });

      const _origApplyI18n = window.applyOmniTaskI18n;
      window.applyOmniTaskI18n = function () {
        if (typeof _origApplyI18n === 'function') _origApplyI18n();
        try {
          const dynPrice = typeof window.getOmniTaskPriceLabel === 'function' ? window.getOmniTaskPriceLabel() : '';
          if (dynPrice && dynPrice !== '$4.990') {
            document.querySelectorAll('#settings-buy-premium-btn, #paywall-buy-btn, #trial-day6-banner, #paywall-desc').forEach(el => {
              if (el.innerHTML && el.innerHTML.includes('$4.990')) {
                el.innerHTML = el.innerHTML.replace(/\$4\.990/g, dynPrice);
              }
            });
          }
        } catch (_err) { if (typeof window !== 'undefined' && typeof window.reportAppError === 'function') window.reportAppError('21-i18n.js', _err); }
      };
})();
