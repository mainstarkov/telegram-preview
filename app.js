import {pythonMenus} from "./python-menus.js";

const chat = document.querySelector("#messages");
const keys = document.querySelector("#keys");
const message = document.querySelector("#message");
const repo = document.querySelector("#repo");
const status = document.querySelector("#status");
const openButton = repo.querySelector("button");
const mode = document.querySelector("#preview-mode");
let active, state, selection = 0;

function say(text, mine = false, source) {
 const bubble = document.createElement("div");
 bubble.className = mine ? "bubble mine" : "bubble";
 bubble.textContent = text;
 if (source) {
  const link = document.createElement("a");
  link.textContent = "Строка в исходниках ↗";
  link.href = source;
  link.target = "_blank";
  link.rel = "noopener";
  bubble.append(link);
 }
 chat.append(bubble);
 chat.scrollTop = chat.scrollHeight;
}
function buttons(items) {
 keys.replaceChildren(...items.map(([caption, value]) => {
  const button = document.createElement("button");
  button.textContent = caption;
  button.onclick = () => submit(value, caption);
  return button;
 }));
}
const samples = {
 spy: {name:"Шпион", reply(text) {
  if (text === "/start") { state.phase = "menu"; return ["Игра для 3–12 игроков. Обсуждение идёт в группе, роли и голоса — в личке.", [["Как играть","/help"],["Моя комната","room"],["Открыть набор","/spy"]]]; }
  if (text === "/help") return ["Все игроки, кроме шпиона, знают локацию. Задавайте вопросы, затем голосуйте.", [["Назад","/start"]]];
  if (text === "room") return [state.phase === "menu" ? "Ты пока не в комнате." : "Демо-комната: ты, Маша и Илья.", [["Меню","/start"]]];
  if (text === "/spy") { state.phase = "lobby"; return ["В демо-комнату вступили Маша и Илья. Можно начать раунд.", [["Начать игру","play"]]]; }
  if (text === "play" && state.phase === "lobby") { state.phase = "cards"; return ["Выбери одну секретную карточку.", [["Карточка 1","card:1"],["Карточка 2","card:2"]]]; }
  if (["card:1","card:2"].includes(text) && state.phase === "cards") { state.phase = "playing"; return [text === "card:1" ? "Локация: аэропорт. Напиши вопрос или перейди к голосованию." : "Ты шпион. Попробуй угадать локацию по ответам игроков.", [["Голосовать","/vote"]]]; }
  if (text === "/vote" && state.phase === "playing") { state.phase = "voting"; return ["Кто шпион?", [["Маша","vote:Маша"],["Илья","vote:Илья"]]]; }
  if (["vote:Маша","vote:Илья"].includes(text) && state.phase === "voting") { state.phase = "end"; return [`Голос принят за ${text.slice(5) === "Илья" ? "Илью" : "Машу"}. Шпионом был Илья.`, [["Новый раунд","/spy"]]]; }
  if (state.phase === "playing") return ["Маша: «Там обычно много людей». Теперь можешь начать голосование.", [["Голосовать","/vote"]]];
  return ["Напиши /start, чтобы открыть меню.", [["Старт","/start"]]];
 }},
 study:{name:"Учебные карточки", reply(text){
  const cards=[["Столица Японии?","Токио"],["HTTP-статус 404?","Ресурс не найден"]];
  if(text==="/card"){state.card=(state.card??-1)+1;return [cards[state.card%cards.length][0],[["Ответ","/answer"],["Другая карточка","/card"]]];}
  if(text==="/answer")return [state.card===undefined?"Сначала вызови /card.":cards[state.card%cards.length][1],[["Другая карточка","/card"]]];
  return ["Напиши /card, чтобы получить вопрос, или /answer, чтобы увидеть ответ.",[["Карточка","/card"],["Ответ","/answer"]]];
 }},
 ocr:{name:"EZText",reply(text){
  if(text==="/balance")return ["Демо-баланс: 10 запросов.",[["Меню","/start"]]];
  if(text==="photo")return ["Пример распознавания: «Чек №123 · Итого 540 ₽».",[["Баланс","/balance"],["Меню","/start"]]];
  if(text==="/key")return ["В реальном боте ключ выдаётся в приватном чате. В демо ключи не создаются.",[["Меню","/start"]]];
  return ["Отправь фотографию для распознавания. Здесь можно посмотреть готовый пример.",[["Пример фото","photo"],["Баланс","/balance"],["API-ключ","/key"]]];
 }}
};
function load(bot) {
 active=bot;state={};chat.replaceChildren();
 document.querySelector("#bot-name").textContent=bot.name;
 mode.textContent = bot.walkthrough ? "Меню из исходников" : bot.structure ? "Разбор исходников" : "Готовый сценарий";
 const [answer,choices,source]=bot.reply("/start");
 say(answer,false,source);buttons(choices);
}
function submit(text, caption=text) {
 if(!text.trim())return;
 say(caption,true);
 const [answer,choices,source]=active.reply(text.trim());
 say(answer,false,source);buttons(choices);
}
message.onsubmit=event=>{
 event.preventDefault();const input=message.querySelector("input");
 submit(input.value);input.value="";
};
document.querySelector("#reset").onclick=()=>load(active);
function showPhone() {
 const phone = document.querySelector(".phone");
 if (innerWidth <= 720 && phone.getBoundingClientRect().top > innerHeight / 2) {
  phone.scrollIntoView({block:"start"});
 }
}

for(const button of document.querySelectorAll("[data-example]"))button.onclick=()=>{
 selection++;
 openButton.disabled = false;
 status.textContent = "";
 load(samples[button.dataset.example]);
 showPhone();
};

function githubSlug(value){
 let url;
 try { url = new URL(value.trim()); }
 catch { throw Error("Вставьте ссылку вида https://github.com/владелец/репозиторий."); }
 const match=url.pathname.match(/^\/([\w-]+)\/([\w.-]+?)\/?$/);
 if(url.origin!=="https://github.com"||!match||url.username||url.password)throw Error("Вставьте ссылку на корень репозитория GitHub.");
 const name=match[2].replace(/\.git$/,"");
 if(!name||name==="."||name==="..")throw Error("Укажите имя репозитория.");
 return match[1]+"/"+name;
}
async function fetchJSON(url,timeout=6500){
 const response=await fetch(url,{credentials:"omit",signal:AbortSignal.timeout(timeout)});
 if(!response.ok){const error=Error(`Источник вернул HTTP ${response.status}.`);error.status=response.status;throw error;}
 return response.json();
}
async function sourceFiles(slug){
 let files, endpoint, revision;
 try{
  const root=`https://api.github.com/repos/${slug}`;
  const info=await fetchJSON(root);
  const branch=encodeURIComponent(info.default_branch);
  revision=branch;
  const tree=await fetchJSON(`${root}/git/trees/${branch}?recursive=1`);
  files=tree.tree.filter(item=>item.type==="blob"&&/^100/.test(item.mode));
  endpoint=`https://raw.githubusercontent.com/${slug}/${branch}/`;
 }catch(error){
  if(error.status===404||error.status===401)throw Error("Репозиторий не найден или закрыт. Проверьте ссылку.");
  const tree=await fetchJSON(`https://data.jsdelivr.com/v1/package/gh/${slug}@HEAD/flat`,12000);
  files=tree.files.map(file=>({path:file.name.replace(/^\//,""),size:file.size}));
  endpoint=`https://cdn.jsdelivr.net/gh/${slug}@HEAD/`;
  revision="HEAD";
 }
 files=files.filter(item=>/\.(go|py|[cm]?js|ts)$/i.test(item.path)&&item.size<200000&&!/(?:^|\/)(node_modules|vendor|dist|tests)\/|_test\.go$/.test(item.path));
 const priority = file => /(?:^|\/)examples?\//i.test(file.path) ? 0 : /bot|telegram|handler|command/i.test(file.path) ? 1 : 2;
 files.sort((a,b)=>priority(a)-priority(b));
 const selected=files.slice(0,24);
 const texts=[];
 for(let i=0;i<selected.length;i+=6){
  const results=await Promise.allSettled(selected.slice(i,i+6).map(async file=>{
   const response=await fetch(endpoint+file.path.split("/").map(encodeURIComponent).join("/"),{credentials:"omit",signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error("Файл недоступен");
   return {file:file.path,source:(await response.text()).slice(0,200000)};
  }));
  texts.push(...results.filter(item=>item.status==="fulfilled").map(item=>item.value));
 }
 if (!selected.length) throw Error("Не нашёл подходящих файлов Go, Python, JavaScript или TypeScript.");
 if (!texts.length) throw Error("Не удалось скачать исходники. Попробуйте ещё раз позже.");
 return {texts, revision};
}
function inferBot(slug,{texts:files,revision}){
 const sourceLink = (file,source,index) => `https://github.com/${slug}/blob/${revision}/${file.split("/").map(encodeURIComponent).join("/")}#L${source.slice(0,index).split("\n").length}`;
 const screens = pythonMenus(files,sourceLink);
 const routes=new Map();
 const discovered=new Map();
 const aliases=new Map();
 for(const {file,source} of files){
  if(!/telegram|telebot|telegraf|grammy|aiogram|callback|sendMessage|tgbotapi/i.test(source))continue;
  const link = index => sourceLink(file,source,index);
  for (const [pattern, command] of [
   [/@[\w.]+\.message\s*\(\s*CommandStart\s*\(/g,"/start"],
   [/@[\w.]+\.message\s*\(\s*Command\s*\(\s*["']([\w]+)["']/g,null],
   [/\.handle\s*\(\s*["']\/([\w]+)["']/g,null]
  ]) {
   for (const found of source.matchAll(pattern)) {
    const name = command ?? "/"+found[1];
    const handler = source.slice(found.index,found.index+1000).split(/\n(?=@|(?:async )?def )/).slice(0,2).join("\n");
    const literal = handler.match(/\.(?:answer|reply|reply_text)\(\s*["']([^"'\n]{2,180})["']/);
    routes.set(name,{text:literal ? "Ответ из исходников: "+literal[1] : "Найден обработчик команды "+name+".",source:link(found.index)});
   }
  }
  for(const m of source.matchAll(/(?:case\s+['"]\/(\w+)['"]|(?:CommandHandler|\.command)\s*\(\s*['"]\/?(\w+)['"]|(?:command|cmd)\s*={2,3}\s*['"]\/(\w+)['"])/g)){
   const command="/"+(m[1]||m[2]||m[3]);
   const tail=source.slice(m.index+m[0].length,m.index+m[0].length+450).split(/\bcase\s+|\belif\s+/)[0];
   const registered=tail.match(/^\s*,\s*([A-Za-z_]\w*)\s*\)/)?.[1];
   const declaration=registered ? source.search(new RegExp(`(?:def|function)\\s+${registered}\\s*\\(`)) : -1;
   const context=declaration>=0 ? source.slice(declaration,declaration+900).split(/\n(?:async )?def\s+/)[0] : tail;
   const literal=context.match(/(?:reply_text|reply|say|send_message|sendMessage)\s*\(\s*['"]([^'"\n]{2,180})['"]/);
   const handler=registered||tail.match(/\b([\w.]+)\s*\(/)?.[1];
   routes.set(command,{text:literal ? "Ответ из исходников: "+literal[1] :
    `Найдена команда ${command}.${handler ? " Возможный вызов: "+handler+"()." : ""}`,source:link(m.index)});
  }
  for(const m of source.matchAll(/(?:\bText\s*:\s*|["']text["']\s*:\s*|(?:InlineKeyboardButton|\brow)\s*\(\s*(?:text=)?)["']([^"'\n]{1,80})["'](?:\s*,\s*(?:(?:Data|CallbackData|["']callback_data["'])\s*:\s*|callback_data\s*=\s*)?["']([^"'\n]{1,80})["'])?/g)){
   if(m[2])discovered.set(m[2],{caption:m[1],source:link(m.index)});
  }
  for (const m of source.matchAll(/(?:InlineKeyboardButton|Keyboard\.button\.callback)\s*\(\s*(?:text\s*=\s*)?["']([^"'\n]+)["']\s*,\s*(?:callback_data\s*=\s*)?["']([^"'\n]+)["']/g)) {
   discovered.set(m[2],{caption:m[1],source:link(m.index)});
  }
  for (const m of source.matchAll(/@[\w.]+\.callback_query\s*\(\s*F\.data\s*==\s*["']([^"'\n]+)["'][^\n]*\n\s*(?:async\s+)?def\s+(\w+)|\.action\s*\(\s*["']([^"'\n]+)["']\s*,\s*([A-Za-z_]\w*)\s*\)/g)) {
   aliases.set(m[1]||m[3],{name:m[2]||m[4],source:link(m.index)});
  }
  for(const m of source.matchAll(/case\s+['"]([\w:-]+)['"]\s*:\s*([\w.]+)\s*\(/g))aliases.set(m[1],{name:m[2],source:link(m.index)});
 }
 if(!routes.size&&!discovered.size)throw Error("В просмотренных файлах команды или кнопки бота не найдены.");
 const menu=[...routes.keys()].slice(0,8).map(cmd=>[cmd,cmd]);
 for(const [action,{caption}] of [...discovered].slice(0,12))menu.push([caption,"callback:"+action]);
 const hasWalkthrough = [...screens.values()].some(screen=>screen?.buttons.some(([,target])=>screens.get(target)));
 let lastScreen;
 return {name:slug,structure:true,walkthrough:hasWalkthrough,reply(text){
  if (text === "preview:actions") return ["Команды и кнопки, найденные в исходниках.",menu];
  if (text === "/start") lastScreen = null;
  const step = screens.get(text.startsWith("callback:") ? text : text.split(/\s+/)[0]);
  if (step) {
   lastScreen = step;
   const choices = step.buttons.length ? step.buttons : [["В начало","/start"]];
   if (!step.buttons.length && menu.some(([,target])=>target !== "/start")) {
    choices.push(["Все найденные действия","preview:actions"]);
   }
   return [step.text,choices,step.source];
  }
  if(text.startsWith("callback:")){
   const callback=text.slice(9);
   const handler=aliases.get(callback);
   return [`Кнопка отправляет callback: ${callback}.${handler ? " Найден обработчик "+handler.name+"()." : " Обработчик не распознан."} Следующий экран не удалось восстановить.`,lastScreen?.buttons.length ? lastScreen.buttons : menu,handler?.source ?? discovered.get(callback)?.source];
  }
  const command=text.split(/\s+/)[0];
  const route = routes.get(command);
  return [route?.text ?? (command==="/start"?"Выберите найденную команду или кнопку.":"Для этого сообщения обработчик не распознан."),menu,route?.source];
 }};
}
repo.onsubmit=async event=>{
 event.preventDefault();
 const current = ++selection;
 openButton.disabled=true;status.textContent="Читаю исходники GitHub…";
 try{
  const slug=githubSlug(repo.querySelector("input").value);
  const known={"mainstarkov/spy-bot":"spy","mainstarkov/eztext-practice":"ocr"}[slug.toLowerCase()];
  if(known){
   load(samples[known]);
   status.textContent="Открыт подготовленный сценарий этого бота.";
   showPhone();
  }else{
   const files=await sourceFiles(slug);
   if (current !== selection) return;
   const bot = inferBot(slug,files);
   load(bot);
   status.textContent = bot.walkthrough
    ? "Меню восстановлено из исходников. Нажимайте кнопки в чате."
    : `Проверено файлов: ${files.texts.length}. Показаны найденные команды и кнопки.`;
   showPhone();
  }
 }catch(error){
  if (current === selection) status.textContent = error instanceof TypeError || error.name === "TimeoutError"
   ? "GitHub или зеркало недоступны. Попробуйте ещё раз позже." : error.message;
 }
 finally{if (current === selection) openButton.disabled=false;}
};
document.querySelector("#menu-example").onclick = () => {
 repo.querySelector("input").value = "https://github.com/mainstarkov/telegram-preview";
 repo.requestSubmit();
};
const demo=new URLSearchParams(location.search).get("demo");
load(Object.hasOwn(samples,demo)?samples[demo]:samples.spy);
