const translations = {
en:{
skip:"Skip to prompt",examplesNav:"Examples",aboutNav:"About Scarlet",eyebrow:"YOUR PERSONAL AI",
heading:"Room for",headingSecond:"a new thought.",description:"An idea, a question, or your first line of code.<br>Start with whatever is on your mind.",
start:"Meet Scarlet",pause:"Pause",play:"Play",demoLabel:"INTERACTIVE PREVIEW",sample:"/ sample response",
reset:"New conversation ↗",promptLabel:"Your message to Scarlet",preview:"/ preview",
demoNote:"Demo with prepared responses. Model connection is coming later.",
examplesHeading:"Where shall we begin?",examplesHint:"Choose a starting point for your first conversation",
ideasTitle:"Find an idea",ideasCopy:"Suggest an unusual digital project",codeTitle:"Explore some code",codeCopy:"Explain async / await with an example",textTitle:"Find the right words",textCopy:"Write an introduction for a new project",
aboutHeading:"It begins<br>with curiosity.",aboutCopy:"Scarlet is a personal AI project. Explore its future interface here: ask a question, try the examples, and imagine your next conversation.",
footer:"A personal space for big ideas.",back:"Back to conversation ↑"
}};
const nodes=[...document.querySelectorAll("[data-i]")];
translations.ru=Object.fromEntries(nodes.map(node=>[node.dataset.i,node.innerHTML]));
translations.ru.play="Продолжить";
let language="ru";
const input=document.querySelector("#prompt");
const conversation=document.querySelector("#conversation");
let currentExample=null;
let userText="";
const answers={
ru:{
ideas:"Сад воспоминаний\n\nНебольшой цифровой сад, где каждое событие становится растением. Короткая заметка задаёт форму, а настроение — цвет.\n\nПервый прототип можно собрать из трёх частей: поле для заметки, генеративный цветок на Canvas и локальное сохранение. Начните с одного растения и одной истории.",
code:"async / await помогает читать асинхронный код по порядку.\n\nasync function loadMessage() {\n  const response = await fetch('/message.json');\n  if (!response.ok) throw new Error('Ошибка загрузки');\n  return await response.json();\n}\n\nawait ждёт завершения Promise внутри функции. Пока запрос выполняется, браузер продолжает отвечать на действия пользователя. Ошибки вызывающий код может обработать через try / catch.",
text:"«Всё началось с простого вопроса: а что, если дать идее немного больше пространства? Так появился наш проект — место, где любопытство становится первым шагом к чему-то новому».\n\nЭто заготовка вступления. Её можно дополнить названием проекта, его аудиторией и конкретной задачей.",
custom:"Вы отправили свой запрос в демо Scarlet. Сейчас здесь доступны подготовленные примеры диалога, а подключение к модели ещё не настроено.\n\nВыберите «Найти идею», «Разобраться в коде» или «Найти нужные слова», чтобы посмотреть пример ответа."
},
en:{
ideas:"A garden of memories\n\nA small digital garden where each event becomes a plant. A short note determines the shape; the mood determines its colour.\n\nThe first prototype needs three pieces: a note field, a generative Canvas flower, and local storage. Begin with one plant and one story.",
code:"async / await makes asynchronous code readable in sequence.\n\nasync function loadMessage() {\n  const response = await fetch('/message.json');\n  if (!response.ok) throw new Error('Request failed');\n  return await response.json();\n}\n\nawait waits for a Promise inside the function. The browser stays responsive while the request runs. The caller can handle failures with try / catch.",
text:"“It started with a simple question: what if we gave an idea a little more space? That became our project — a place where curiosity is the first step toward something new.”\n\nThis is a draft introduction. Add your project's name, its audience, and the specific problem it addresses.",
custom:"You sent a custom request to the Scarlet demo. Prepared conversations are available here; the model connection has not been configured yet.\n\nChoose “Find an idea”, “Explore some code”, or “Find the right words” to view a sample response."
}};
function updateMotionLabel(){
const button=document.querySelector(".motion");
button.textContent=translations[language][button.dataset.paused==="true"?"play":"pause"];
}
window.updateMotionLabel=updateMotionLabel;
function renderConversation(){
document.querySelector(".message-user").textContent=currentExample?translations[language][currentExample+"Copy"]:userText;
document.querySelector(".message-answer").textContent=answers[language][currentExample||"custom"];
}
function setLanguage(next){
language=next;
document.documentElement.lang=next;
for(const node of nodes)node.innerHTML=translations[next][node.dataset.i];
document.querySelector(".language").innerHTML=next==="ru"?'EN <span aria-hidden="true">↗</span>':'RU <span aria-hidden="true">↗</span>';
document.querySelector(".language").setAttribute("aria-label",next==="ru"?"Switch to English":"Переключить на русский");
input.placeholder=next==="ru"?"О чём вы думаете?":"What’s on your mind?";
document.querySelector(".send").setAttribute("aria-label",next==="ru"?"Отправить запрос":"Send message");
document.querySelector("nav").setAttribute("aria-label",next==="ru"?"Навигация":"Navigation");
document.querySelector(".bloom").setAttribute("aria-label",next==="ru"?"Сакура из символов, слегка наклоняется за курсором":"A character-based sakura that gently follows the pointer");
document.title=next==="ru"?"Scarlet — пространство для мысли":"Scarlet — room for a new thought";
updateMotionLabel();
if(!conversation.hidden)renderConversation();
}
document.querySelector(".language").addEventListener("click",()=>setLanguage(language==="ru"?"en":"ru"));
function showAnswer(example,text){
currentExample=example;userText=text;
conversation.hidden=false;
renderConversation();
input.value="";
}
document.querySelector("#chat-form").addEventListener("submit",event=>{
event.preventDefault();
const text=input.value.trim();
if(!text){input.setCustomValidity(language==="ru"?"Введите запрос":"Enter a message");input.reportValidity();return;}
const example=["ideas","code","text"].find(key=>text===translations[language][key+"Copy"]);
showAnswer(example||null,text);
});
input.addEventListener("input",()=>input.setCustomValidity(""));
input.addEventListener("keydown",event=>{
if(event.key==="Enter"&&!event.shiftKey&&!event.isComposing){event.preventDefault();document.querySelector("#chat-form").requestSubmit();}
});
for(const button of document.querySelectorAll("[data-example]")){
button.addEventListener("click",()=>{
showAnswer(button.dataset.example,"");
document.querySelector("#demo").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
input.focus({preventScroll:true});
});
}
document.querySelector(".reset").addEventListener("click",()=>{
conversation.hidden=true;currentExample=null;userText="";input.value="";input.focus();
});
setLanguage("ru");
initBloom();
