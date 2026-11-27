import { initBloom } from "./bloom.js";

const russian = {
  skip: "К содержанию",
  navWork: "Работы",
  navAbout: "Обо мне",
  navContact: "Связаться",
  heroLabel: "SCARLET / ВЕБ-РАЗРАБОТЧИК",
  heroFirst: "Код",
  heroSecond: "цветёт.",
  heroIntro: "Создаю веб-интерфейсы, в которых инженерная точность встречается с любопытством.",
  heroLink: "Смотреть работы",
  flowerHint: "ДВИГАЙТЕ КУРСОР / НАЖМИТЕ НА ЦВЕТОК",
  tapHint: "НАЖМИТЕ НА ЦВЕТОК",
  workLabel: "ПОРТФОЛИО",
  workFirst: "Избранные",
  workSecond: "работы.",
  workIntro: "Продуктовые сайты, анимация и эксперименты в браузере.",
  sakuraDescription: "Цветок сакуры, отрисованный символами ASCII.",
  flowDescription: "Сайт продукта с интерактивным калькулятором.",
  driadaDescription: "Эксперимент с веб-анимацией на Next.js.",
  aboutLabel: "ОБО МНЕ",
  aboutFirst: "Я —",
  aboutCopy: "Подхожу к разработке с инженерным любопытством. Люблю работать с возможностями браузера и искать несколько строк кода, которые оживят интерфейс.",
  contactLabel: "КОНТАКТЫ",
  contactFirst: "Давайте",
  contactSecond: "создадим.",
  contactLink: "Мой профиль на GitHub",
  top: "НАВЕРХ",
  nav: "Главная навигация",
  scatter: "Рассыпать лепестки сакуры",
  stack: "Инструменты, которыми я пользуюсь",
  pause: "Пауза",
  resume: "Пуск",
  pauseLabel: "Приостановить анимацию",
  resumeLabel: "Запустить анимацию",
  pausedHint: "АНИМАЦИЯ НА ПАУЗЕ",
  title: "Scarlet — Код цветёт",
};

const english = {
  tapHint: "TAP THE FLOWER TO SCATTER PETALS",
  pause: "Pause",
  resume: "Play",
  pauseLabel: "Pause animation",
  resumeLabel: "Play animation",
  pausedHint: "ANIMATION PAUSED",
  title: document.title,
};

const textNodes = [...document.querySelectorAll("[data-i]")];
const ariaNodes = [...document.querySelectorAll("[data-a]")];
for (const node of textNodes) english[node.dataset.i] = node.textContent;
for (const node of ariaNodes) english[node.dataset.a] = node.getAttribute("aria-label");

const locale = document.querySelector("[data-locale]");
const hint = document.querySelector(".sakura-hint");
const motion = document.querySelector(".motion");
const motionLabel = document.querySelector("[data-motion-label]");
const motionIcon = motion.querySelector("use");
const coarsePointer = matchMedia("(pointer: coarse)");
let lang = "en";
let animationPaused = false;

function updateAnimationLabels(paused = animationPaused) {
  animationPaused = paused;
  const terms = lang === "ru" ? russian : english;
  motionLabel.textContent = paused ? terms.resume : terms.pause;
  motion.setAttribute("aria-label", paused ? terms.resumeLabel : terms.pauseLabel);
  motionIcon.setAttribute("href", paused ? "#play" : "#pause");
  const hintKey = coarsePointer.matches ? "tapHint" : "flowerHint";
  hint.textContent = terms[paused ? "pausedHint" : hintKey];
}

function setLocale(value) {
  lang = value;
  const translated = lang === "ru" ? russian : english;
  document.documentElement.lang = lang;
  document.title = translated.title;
  for (const node of textNodes) node.textContent = translated[node.dataset.i];
  for (const node of ariaNodes) node.setAttribute("aria-label", translated[node.dataset.a]);
  locale.textContent = lang === "ru" ? "EN" : "RU";
  locale.setAttribute("aria-label", lang === "ru" ? "Switch to English" : "Переключить на русский");
  locale.setAttribute("lang", lang === "ru" ? "en" : "ru");
  updateAnimationLabels();
}

let savedLanguage;
try { savedLanguage = localStorage.getItem("scarlet-language"); } catch {}
setLocale(savedLanguage === "ru" ? "ru" : "en");
locale.hidden = false;
locale.addEventListener("click", () => {
  setLocale(lang === "en" ? "ru" : "en");
  try { localStorage.setItem("scarlet-language", lang); } catch {}
});
coarsePointer.addEventListener("change", () => updateAnimationLabels());

initBloom(updateAnimationLabels).catch((error) => {
  console.warn("Could not render ASCII sakura.", error);
});
