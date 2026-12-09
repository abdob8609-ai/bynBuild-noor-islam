'use strict';

const $ = (id) => document.getElementById(id);
const STORE = {
  count: 'noor_tasbeeh_count',
  dhikr: 'noor_tasbeeh_dhikr',
  target: 'noor_tasbeeh_target',
  theme: 'noor_theme',
  font: 'noor_font',
  vibrate: 'noor_vibrate'
};

const pages = ['home','quran','tasbeeh','adhkar','radio','kids','settings'];
function showPage(name) {
  pages.forEach(p => {
    const el = $('page-' + p);
    if (el) el.classList.toggle('active', p === name);
  });
  document.querySelectorAll('[data-page]').forEach(btn => {
    if (btn.classList.contains('nav-item')) btn.classList.toggle('selected', btn.dataset.page === name);
  });
  window.scrollTo({top:0, behavior:'smooth'});
}
document.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => showPage(btn.dataset.page)));
$('settingsShortcut').addEventListener('click', () => showPage('settings'));

// Hijri date is shown only when the device supports the Islamic calendar formatter.
try {
  $('hijriDate').textContent = new Intl.DateTimeFormat('ar-EG-u-ca-islamic', {day:'numeric',month:'long',year:'numeric'}).format(new Date());
} catch (_) { $('hijriDate').textContent = 'التقويم الهجري'; }

// Tasbeeh: local persistence.
let count = Number(localStorage.getItem(STORE.count) || 0);
let target = Number(localStorage.getItem(STORE.target) || 33);
$('counter').textContent = count;
$('targetSelect').value = String(target);
$('targetLabel').textContent = target || 'مفتوح';
$('dhikrSelect').value = localStorage.getItem(STORE.dhikr) || 'سبحان الله';
$('dhikrSelect').addEventListener('change', e => localStorage.setItem(STORE.dhikr, e.target.value));
$('targetSelect').addEventListener('change', e => {
  target = Number(e.target.value);
  localStorage.setItem(STORE.target, String(target));
  $('targetLabel').textContent = target || 'مفتوح';
});
$('countBtn').addEventListener('click', () => {
  count++;
  localStorage.setItem(STORE.count, String(count));
  $('counter').textContent = count;
  if (localStorage.getItem(STORE.vibrate) === 'true' && navigator.vibrate) navigator.vibrate(25);
  $('tasbeehMessage').textContent = target && count >= target ? 'أحسنت! وصلت إلى الهدف المحدد.' : 'تقبل الله ذكرك.';
});
$('resetCount').addEventListener('click', () => {
  if (!confirm('هل تريد إعادة العداد إلى الصفر؟')) return;
  count = 0; localStorage.setItem(STORE.count, '0'); $('counter').textContent = '0'; $('tasbeehMessage').textContent = 'تمت إعادة العداد.';
});

// Quran API. No Quran text is fabricated or hard-coded.
let allSurahs = [];
async function loadSurahs() {
  const list = $('surahList');
  try {
    const response = await fetch('https://api.alquran.cloud/v1/surah');
    if (!response.ok) throw new Error('network');
    const payload = await response.json();
    if (payload.code !== 200 || !Array.isArray(payload.data)) throw new Error('data');
    allSurahs = payload.data;
    $('quranStatus').textContent = 'قائمة السور جاهزة';
    renderSurahs(allSurahs);
  } catch (_) {
    $('quranStatus').textContent = 'يلزم الاتصال لتحميل القائمة أول مرة';
    list.innerHTML = '<div class="empty">تعذر تحميل قائمة السور. تحقق من الإنترنت ثم أعد فتح قسم القرآن.</div>';
  }
}
function renderSurahs(items) {
  $('surahList').innerHTML = '';
  items.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'surah-item';
    const num = document.createElement('span'); num.className='surah-num'; num.textContent=s.number;
    const name = document.createElement('b'); name.textContent=s.name;
    const meta = document.createElement('small'); meta.textContent = `${s.numberOfAyahs} آية`;
    btn.append(num,name,meta);
    btn.addEventListener('click', () => openSurah(s.number));
    $('surahList').appendChild(btn);
  });
}
$('surahSearch').addEventListener('input', e => {
  const q = e.target.value.trim();
  renderSurahs(allSurahs.filter(s => s.name.includes(q) || String(s.number).includes(q)));
});
async function openSurah(number) {
  $('surahList').classList.add('hidden');
  $('surahReader').classList.remove('hidden');
  $('surahTitle').textContent = 'جارٍ تحميل السورة...';
  $('ayahText').textContent = '';
  try {
    const response = await fetch(`https://api.alquran.cloud/v1/surah/${number}/quran-uthmani`);
    if (!response.ok) throw new Error('network');
    const payload = await response.json();
    if (payload.code !== 200 || !payload.data?.ayahs) throw new Error('data');
    $('surahTitle').textContent = payload.data.name;
    payload.data.ayahs.forEach(a => {
      const span = document.createElement('span'); span.className='ayah'; span.textContent = a.text + ' ';
      const n = document.createElement('span'); n.className='ayah-num'; n.textContent = `۞${a.numberInSurah}`;
      $('ayahText').append(span,n,document.createTextNode(' '));
    });
  } catch (_) {
    $('surahTitle').textContent = 'تعذر تحميل السورة';
    $('ayahText').textContent = 'تحقق من اتصال الإنترنت وحاول مرة أخرى.';
  }
}
$('backToSurahs').addEventListener('click', () => {
  $('surahReader').classList.add('hidden');
  $('surahList').classList.remove('hidden');
});
loadSurahs();

// Radio: only activate when a verified official/authorized stream URL is configured.
const RADIO_STREAM_URL = ''; // ضع هنا رابط بث رسمي/مرخص بعد التحقق منه.
if (RADIO_STREAM_URL) {
  $('radioAudio').src = RADIO_STREAM_URL;
  $('radioStatus').textContent = 'تم إعداد رابط البث. اضغط تشغيل.';
} else {
  $('radioAudio').hidden = true;
}

// Kids mini quiz.
const kidQuestions = [
  {q:'كم عدد الصلوات المفروضة في اليوم؟', a:['ثلاث صلوات','خمس صلوات','سبع صلوات'], correct:1},
  {q:'ما اسم كتاب المسلمين؟', a:['القرآن الكريم','كتاب آخر','لا شيء'], correct:0},
  {q:'ما تحية الإسلام؟', a:['صباح الخير','السلام عليكم','إلى اللقاء'], correct:1}
];
let kidIndex = 0;
function renderKidQuestion() {
  const item = kidQuestions[kidIndex % kidQuestions.length];
  $('kidQuestion').textContent = item.q;
  $('kidAnswers').innerHTML = '';
  $('kidFeedback').textContent = '';
  item.a.forEach((answer, i) => {
    const b = document.createElement('button'); b.textContent = answer;
    b.addEventListener('click', () => {
      $('kidFeedback').textContent = i === item.correct ? 'إجابة صحيحة، أحسنت!' : 'حاول مرة أخرى.';
      if (i === item.correct) setTimeout(() => { kidIndex++; renderKidQuestion(); }, 900);
    });
    $('kidAnswers').appendChild(b);
  });
}
renderKidQuestion();

// Settings.
function applySettings() {
  const theme = localStorage.getItem(STORE.theme) || 'light';
  const font = localStorage.getItem(STORE.font) || 'normal';
  document.body.classList.toggle('dark', theme === 'dark');
  document.body.classList.remove('font-large','font-xlarge');
  if (font !== 'normal') document.body.classList.add('font-' + font);
  $('themeSelect').value = theme;
  $('fontSelect').value = font;
  $('vibrateToggle').checked = localStorage.getItem(STORE.vibrate) === 'true';
}
$('themeSelect').addEventListener('change', e => {localStorage.setItem(STORE.theme,e.target.value);applySettings();});
$('fontSelect').addEventListener('change', e => {localStorage.setItem(STORE.font,e.target.value);applySettings();});
$('vibrateToggle').addEventListener('change', e => localStorage.setItem(STORE.vibrate,String(e.target.checked)));
$('clearLocal').addEventListener('click', () => {
  if (!confirm('سيتم مسح إعدادات التطبيق المحلية وعدّاد التسبيح. هل تريد المتابعة؟')) return;
  Object.values(STORE).forEach(k => localStorage.removeItem(k));
  count = 0; target = 33; applySettings();
  $('counter').textContent = '0'; $('targetLabel').textContent = '33';
  $('targetSelect').value = '33'; $('tasbeehMessage').textContent = 'تم مسح البيانات المحلية.';
});
applySettings();
