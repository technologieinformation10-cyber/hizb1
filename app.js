let mode='all', index=0, recorder=null, chunks=[], stream=null, timerId=null, seconds=0, currentBlob=null, maxSeconds=120;
const $=id=>document.getElementById(id);
let verses={};

function limitFor(x){ return x.scope==='quarter' ? 180 : 120; } // 3 min per quarter, 2 min per thumn — enough time to actually finish reciting before auto-stop
function list(){
 if(mode==='quarters') return DATA.questions.filter(x=>x.scope==='quarter');
 if(mode==='athman') return DATA.questions.filter(x=>x.scope==='thumn'||x.scope==='segment');
 return DATA.questions;
}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function renderChoices(){
 const c=$('choices'); c.innerHTML='';
 const items=mode==='quarters'?DATA.quarters:mode==='athman'?DATA.athman:[...DATA.quarters,...DATA.athman];
 items.forEach(x=>{
  const b=document.createElement('button'); b.className='choice';
  b.textContent=x.name || `الثمن ${x.id}`;
  b.onclick=()=>{const first=list().findIndex(q=>q.scope===('qname' in x?'thumn':'quarter')&&q.scopeId===x.id); if(first>=0){index=first;render()}};
  c.appendChild(b)
 });
}
function reset(){
 if(timerId)clearInterval(timerId);timerId=null;seconds=0;$('timer').textContent='00:00 / '+fmt(maxSeconds);
 if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;recorder=null;chunks=[];currentBlob=null;
 $('record').disabled=false;$('stop').disabled=true;$('next').disabled=true;$('studentBox').classList.add('hidden');$('answer').classList.add('hidden');$('student').removeAttribute('src');
}
function verseText(surah,n){return verses[`${surah}:${n}`]||'جاري تحميل نص الآية…'}
function showAnswer(x){
 $('answer').classList.remove('hidden');
 const box=$('quranText');box.innerHTML='';
 let meta='الموضع الصحيح: ';
 if(x.prefix){
  meta+=`سورة ${x.prefix.surahName} كاملةً، ثم البقرة ${x.start} إلى ${x.end}`;
  for(let n=x.prefix.start;n<=x.prefix.end;n++){const d=document.createElement('div');d.className='ayah';d.innerHTML=`<b>${n}</b>${verseText(x.prefix.surah,n)}`;box.appendChild(d)}
 } else {
  meta+=`الآيات ${x.start} إلى ${x.end}`;
 }
 $('answerMeta').textContent=meta;
 for(let n=x.start;n<=x.end;n++){const d=document.createElement('div');d.className='ayah';d.innerHTML=`<b>${n}</b>${verseText(2,n)}`;box.appendChild(d)}
}
function render(){
 const arr=list(),x=arr[index];
 maxSeconds=limitFor(x);
 reset();
 $('progress').textContent=`${index+1} / ${arr.length}`;
 $('scope').textContent=x.scope==='quarter'?`الربع ${x.scopeId}`:`الثمن ${x.scopeId}`;
 $('type').textContent=x.type;$('prompt').textContent=x.prompt;
 if(x.cue){
  $('cueLabel').textContent=`أول الموضع (الآية ${x.cueVerse}):`;
  $('cueText').innerHTML=`${x.cue} <span class="dots">…</span>`;
  $('cueBox').classList.remove('hidden');
 } else {
  $('cueBox').classList.add('hidden');
 }
}
async function loadQuran(){
 try{
  const r=await fetch('https://api.quran.com/api/v4/verses/by_chapter/2?fields=text_uthmani&per_page=100');
  const j=await r.json();(j.verses||[]).forEach(v=>verses[`2:${v.verse_number||Number(v.verse_key.split(':')[1])}`]=v.text_uthmani);
 }catch(e){
  // If offline, the interface still works; the correct text can be loaded when connection is restored.
 }
 try{
  const r=await fetch('https://api.quran.com/api/v4/verses/by_chapter/1?fields=text_uthmani&per_page=10');
  const j=await r.json();(j.verses||[]).forEach(v=>verses[`1:${v.verse_number||Number(v.verse_key.split(':')[1])}`]=v.text_uthmani);
 }catch(e){
  // Same graceful fallback for Al-Fatiha.
 }
}
async function start(){
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  recorder=new MediaRecorder(stream);chunks=[];
  recorder.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  recorder.onstop=()=>{currentBlob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});$('student').src=URL.createObjectURL(currentBlob);$('studentBox').classList.remove('hidden');showAnswer(list()[index]);$('next').disabled=false};
  recorder.start();seconds=0;$('record').disabled=true;$('stop').disabled=false;
  timerId=setInterval(()=>{seconds++;$('timer').textContent=fmt(seconds)+' / '+fmt(maxSeconds);if(seconds>=maxSeconds)stop()},1000);
 }catch(e){alert('فعّلي إذن الميكروفون للمتصفح ثم حاولي مرة أخرى.')}
}
function stop(){
 if(timerId)clearInterval(timerId);timerId=null;
 if(recorder&&recorder.state!=='inactive')recorder.stop();
 $('stop').disabled=true;
}
$('record').onclick=start;$('stop').onclick=stop;
$('next').onclick=()=>{if(index<list().length-1){index++;render()}else alert('انتهت هذه المجموعة. أحسنتِ!')};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(z=>z.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;index=0;renderChoices();render()});
renderChoices();render();loadQuran();
