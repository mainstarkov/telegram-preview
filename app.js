const chat = document.querySelector("#messages");
const keys = document.querySelector("#keys");
const message = document.querySelector("#message");
const repo = document.querySelector("#repo");
const status = document.querySelector("#status");
let active, state;

function say(text, mine = false) {
 const bubble = document.createElement("div");
 bubble.className = mine ? "bubble mine" : "bubble";
 bubble.textContent = text;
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
  if (text.startsWith("card:") && state.phase === "cards") { state.phase = "playing"; return ["Локация: аэропорт. Напиши вопрос или перейди к голосованию.", [["Голосовать","/vote"]]]; }
  if (text === "/vote" && state.phase === "playing") { state.phase = "voting"; return ["Кто шпион?", [["Маша","vote:Маша"],["Илья","vote:Илья"]]]; }
  if (text.startsWith("vote:") && state.phase === "voting") { state.phase = "end"; return [`Голос принят за ${text.slice(5)}. Шпионом был Илья.`, [["Новый раунд","/spy"]]]; }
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
 const [answer,choices]=bot.reply("/start");
 say(answer);buttons(choices);
}
function submit(text, caption=text) {
 if(!text.trim())return;
 say(caption,true);
 const [answer,choices]=active.reply(text.trim());
 say(answer);buttons(choices);
}
message.onsubmit=event=>{
 event.preventDefault();const input=message.querySelector("input");
 submit(input.value);input.value="";
};
document.querySelector("#reset").onclick=()=>load(active);
for(const button of document.querySelectorAll("[data-example]"))button.onclick=()=>{status.textContent="";load(samples[button.dataset.example]);};

function githubSlug(value){
 const url=new URL(value);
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
 let files, endpoint;
 try{
  const root=`https://api.github.com/repos/${slug}`;
  const info=await fetchJSON(root);
  const branch=encodeURIComponent(info.default_branch);
  const tree=await fetchJSON(`${root}/git/trees/${branch}?recursive=1`);
  files=tree.tree.filter(item=>item.type==="blob"&&/^100/.test(item.mode));
  endpoint=`https://raw.githubusercontent.com/${slug}/${branch}/`;
 }catch(error){
  if(error.status===404||error.status===401)throw error;
  const tree=await fetchJSON(`https://data.jsdelivr.com/v1/package/gh/${slug}@HEAD/flat`,12000);
  files=tree.files.map(file=>({path:file.name.replace(/^\//,""),size:file.size}));
  endpoint=`https://cdn.jsdelivr.net/gh/${slug}@HEAD/`;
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
 return texts;
}
function inferBot(slug,files){
 const routes=new Map();
 const discovered=new Map();
 const aliases=new Map();
 for(const {file,source} of files){
  if(!/telegram|telebot|telegraf|callback|sendMessage/i.test(source))continue;
  for(const m of source.matchAll(/(?:case\s+['"]\/(\w+)['"]|(?:CommandHandler|\.command)\s*\(\s*['"]\/?(\w+)['"]|(?:command|cmd)\s*={2,3}\s*['"]\/(\w+)['"])/g)){
   const command="/"+(m[1]||m[2]||m[3]);
   const tail=source.slice(m.index+m[0].length,m.index+m[0].length+450).split(/\bcase\s+|\belif\s+/)[0];
   const registered=tail.match(/^\s*,\s*([A-Za-z_]\w*)\s*\)/)?.[1];
   const declaration=registered ? source.search(new RegExp(`(?:def|function)\\s+${registered}\\s*\\(`)) : -1;
   const context=declaration>=0 ? source.slice(declaration,declaration+900).split(/\n(?:async )?def\s+/)[0] : tail;
   const literal=context.match(/(?:reply_text|reply|say|send_message|sendMessage)\s*\(\s*['"]([^'"\n]{2,180})['"]/);
   const handler=registered||tail.match(/\b([\w.]+)\s*\(/)?.[1];
   routes.set(command,literal?.[1]||`Найдена команда ${command} в ${file}.${handler ? " Возможный вызов: "+handler+"()." : ""}`);
  }
  for(const m of source.matchAll(/(?:\bText\s*:\s*|["']text["']\s*:\s*|(?:InlineKeyboardButton|\brow)\s*\(\s*(?:text=)?)["']([^"'\n]{1,80})["'](?:\s*,\s*(?:(?:Data|CallbackData|["']callback_data["'])\s*:\s*|callback_data\s*=\s*)?["']([^"'\n]{1,80})["'])?/g)){
   if(m[2])discovered.set(m[1],m[2]);
  }
  for(const m of source.matchAll(/case\s+['"]([\w:-]+)['"]\s*:\s*([\w.]+)\s*\(/g))aliases.set(m[1],m[2]);
 }
 if(!routes.size&&!discovered.size)throw Error("В просмотренных файлах команды или кнопки бота не найдены.");
 const menu=[...routes.keys()].slice(0,8).map(cmd=>[cmd,cmd]);
 for(const [label,action] of [...discovered].slice(0,12))menu.push([label,"callback:"+action]);
 return {name:slug,reply(text){
  if(text.startsWith("callback:")){
   const callback=text.slice(9);
   const handler=aliases.get(callback);
   return [`Кнопка отправляет callback: ${callback}.${handler ? " Найден обработчик "+handler+"()." : " Ответ зависит от логики бота."}`,menu];
  }
  const command=text.split(/\s+/)[0];
  return [routes.get(command) || (command==="/start"?"Найдены команды и кнопки. Выберите действие ниже.":"Для этого сообщения ответ в исходниках не распознан."),menu];
 }};
}
repo.onsubmit=async event=>{
 event.preventDefault();
 const button=repo.querySelector("button");
 button.disabled=true;status.textContent="Читаю исходники GitHub…";
 try{
  const slug=githubSlug(repo.querySelector("input").value);
  const known={"mainstarkov/spy-bot":"spy","mainstarkov/eztext-practice":"ocr"}[slug.toLowerCase()];
  if(known){
   load(samples[known]);
   status.textContent="Открыт подготовленный сценарий этого бота.";
  }else{
   const files=await sourceFiles(slug);
   load(inferBot(slug,files));
   status.textContent=`Прочитано файлов: ${files.length}. Показаны распознанные связи.`;
  }
 }catch(error){status.textContent=error.message;}
 finally{button.disabled=false;}
};
const demo=new URLSearchParams(location.search).get("demo");
load(Object.hasOwn(samples,demo)?samples[demo]:samples.spy);
