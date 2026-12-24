// Мощность (л.с.) и разгон 0-100 (с): примерные значения, проверьте перед презентацией
const SPEC = {
"Lamborghini":"1015/2.5,920/2.7,666/3.5,610/3.2,780/2.8",
"Rolls-Royce":"571/5.3,571/4.8,571/5.2,585/4.5,632/4.6",
"BYD":"530/3.8,517/3.9,517/4.6,204/7.0,204/7.3",
"Kia":"191/8.6,187/9.3,281/6.7,290/7.8,325/5.2",
"Toyota":"225/8.0,169/8.2,203/8.3,409/6.7,382/3.9",
"BMW":"255/5.8,255/6.0,375/5.2,375/5.4,473/4.1",
"Mercedes-Benz":"255/6.0,255/6.2,442/4.4,443/4.4,255/6.6",
"Porsche":"388/4.1,348/6.0,261/6.4,348/5.3,402/4.8",
"Hyundai":"147/8.8,191/9.0,187/9.4,277/7.0,291/7.5",
"Chevrolet":"490/2.9,455/4.0,355/6.8,160/8.5,137/9.0"};
const ABOUT = {"Lamborghini":"Итальянский суперкар с резкими линиями и громким характером.","Rolls-Royce":"Британская роскошь ручной сборки: тишина и простор.","BYD":"Современные электромобили и гибриды с богатым оснащением.","Kia":"Яркий дизайн и много оснащения за разумные деньги.","Toyota":"Надёжность, проверенная на дорогах всего мира.","BMW":"Немецкая динамика с акцентом на водителя.","Mercedes-Benz":"Комфорт, статус и продуманный салон.","Porsche":"Спортивная точность для каждого дня.","Hyundai":"Практичный автомобиль для города и семьи.","Chevrolet":"Американский характер и простор."};
const TRIMS = [["Comfort",1,["Климат-контроль","Камера заднего вида","Мультимедиа с CarPlay"]],["Premium",1.1,["Всё из Comfort","Кожаный салон","Подогрев и вентиляция сидений"]],["Sport",1.2,["Всё из Premium","Спортивный пакет","Диски увеличенного диаметра","Премиум-аудио"]]];
const EN = {white:"white",black:"black",red:"red",blue:"blue",yellow:"yellow",green:"green",gray:"grey"};

drawing = () => '<div class="load"></div>';
const flat = s => s.toLowerCase().replace(/[^a-z0-9а-я]/g,"");
const found = {};
// Ищет настоящие фото нужного цвета на Wikimedia Commons
function search(c,color){
  const q = `${c.brand} ${c.name} ${color}`;
  return found[q] ||= fetch("https://commons.wikimedia.org/w/api.php?"+new URLSearchParams({action:"query",format:"json",origin:"*",generator:"search",gsrnamespace:6,gsrlimit:30,gsrsearch:q+" filetype:bitmap",prop:"imageinfo",iiprop:"url",iiurlwidth:960}))
  .then(r => r.json()).then(d => {
    const loose = /Series|Class/.test(c.name);
    return Object.values(d.query?.pages || {}).sort((a,b) => a.index-b.index)
      .filter(p => flat(p.title).includes(flat(loose ? c.brand : c.name)) && !/interior|engine|dashboard|logo|wheel|seat|badge|cockpit/i.test(p.title))
      .sort((a,b) => b.title.toLowerCase().includes(color) - a.title.toLowerCase().includes(color))
      .map(p => ({src:p.imageinfo[0].thumburl,page:p.imageinfo[0].descriptionurl}));
  }).catch(() => { delete found[q]; return []; });
}

openCar = c => {
  const d = $("car"), i = cars.filter(x => x.brand===c.brand).indexOf(c);
  const [hp,acc] = SPEC[c.brand].split(",")[i].split("/");
  let trim = 0, color = "", list = [], n = 0, turn = 0;
  d.innerHTML = `<button class="x">✕</button><h2>${c.brand} ${c.name}</h2><div class="pic"></div>
  <div class="row colors"></div><div class="row"><button class="next" hidden>Другое фото этого цвета</button></div><p class="note" role="status"></p>
  <p>${ABOUT[c.brand]}</p><div class="specs"><div><b>${hp}</b>л.с.</div><div><b>${acc} с</b>до 100 км/ч</div><div><b>${TRIMS.length}</b>комплектации</div></div>
  <div class="row trims"></div><ul></ul><div class="price"></div><button class="main buy">Купить</button>`;
  const q = s => d.querySelector(s), box = q(".pic"), note = q(".note"), next = q(".next");
  const cost = () => Math.round(c.price*TRIMS[trim][1]);
  q(".x").onclick = () => d.close();
  const key = () => `pick:${slug(c.brand+" "+c.name)}-${color}`;
  function paint(){
    const p = list[n];
    show(box,p.src);
    store.set(key(),p.src);
    note.innerHTML = `${COLORS[color][0]}: фото ${n+1} из ${list.length}. <a href="${p.page||p.src}" target="_blank" rel="noopener">Источник</a>`;
  }
  next.onclick = () => { n = (n+1)%list.length; paint(); };
  Object.entries(COLORS).forEach(([k,[label,hex]]) => {
    const b = document.createElement("button");
    b.className = "dot"; b.style.background = hex; b.setAttribute("aria-label",label); b.title = label;
    b.onclick = async () => {
      color = k; const me = ++turn;
      d.querySelectorAll(".dot").forEach(x => x.classList.toggle("on",x===b));
      box.dataset.src = ""; box.innerHTML = drawing(); next.hidden = true; note.textContent = "Ищем фото…";
      const res = await search(c,EN[k]);
      if(me!==turn) return;
      list = res; n = Math.max(0,list.findIndex(p => p.src===store.get(key())));
      if(!list.length){ note.textContent = "Фото этого цвета не найдено или нет интернета. Выберите другой цвет."; box.textContent = "Нет фото"; return; }
      next.hidden = list.length<2; paint();
    };
    q(".colors").append(b);
  });
  function pick(t){
    trim = t;
    [...q(".trims").children].forEach((b,j) => b.classList.toggle("on",j===t));
    q("ul").innerHTML = TRIMS[t][2].map(x => `<li>${x}</li>`).join("");
    q(".price").textContent = money(cost());
  }
  TRIMS.forEach(([name],t) => { const b = document.createElement("button"); b.textContent = name; b.onclick = () => pick(t); q(".trims").append(b); });
  pick(0);
  q(".buy").onclick = () => {
    if(!store.get("session")){ d.close(); openAuth("login"); return; }
    pay(d,`${c.brand} ${c.name}, ${TRIMS[trim][0]}${color ? ", "+COLORS[color][0].toLowerCase() : ""}`,money(cost()));
  };
  box.dataset.src = "wait"; box.innerHTML = drawing();
  photo(c).then(src => { if(box.dataset.src!=="wait") return; src ? show(box,src) : box.textContent = "Выберите цвет, чтобы увидеть фото"; });
  d.showModal(); d.scrollTop = 0;
};

// Демо-оплата: принимает только тестовую карту, ничего не отправляет и не сохраняет
function pay(d,item,sum){
  d.innerHTML = `<button class="x">✕</button><h2>Оплата (демо)</h2><p>${item}</p><div class="price">${sum}</div>
  <div class="bank">4242 4242 4242 4242<br><small>DEMO CARD 12/30</small></div>
  <p class="note">Это не настоящая оплата. Не вводите свою карту.</p>
  <input class="num" inputmode="numeric" placeholder="Номер тестовой карты" value="4242 4242 4242 4242">
  <input placeholder="Имя получателя" class="who">
  <button class="main go">Оплатить</button>`;
  const q = s => d.querySelector(s);
  q(".x").onclick = () => d.close();
  q(".go").onclick = () => {
    if(q(".num").value.replace(/\s/g,"")!=="4242424242424242" || !q(".who").value.trim()){ q(".note").textContent = "Введите имя и тестовую карту 4242 4242 4242 4242."; return; }
    q(".go").disabled = true; q(".note").innerHTML = '<div class="spin"></div>';
    setTimeout(() => {
      d.innerHTML = `<button class="x">✕</button><h2>Оплата прошла (демо)</h2><p>${item}</p><div class="price">${sum}</div><p>Номер заказа: AV-${Date.now().toString().slice(-6)}</p>`;
      q(".x").onclick = () => d.close();
    },1800);
  };
}

const hero = document.querySelector(".hero");
hero.querySelector("h1").textContent = "Скорость в вашем цвете";
[12,30,55,72,88].forEach((top,j) => { const l = document.createElement("i"); l.style.top = top+"%"; l.style.animationDelay = -j*.37+"s"; hero.append(l); });
render();
