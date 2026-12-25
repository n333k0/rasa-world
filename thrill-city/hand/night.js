const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),scene=all('.gallery img')
let at=0
all('.slider button').forEach((b,i)=>b.onclick=()=>{scene[at].classList.remove('active');at=(at+2*i+3)%4;scene[at].classList.add('active');$('#count').textContent='0'+(at+1)+' / 04'})
const modal=$('dialog'),film=$('video')
function watch(){if(!modal.open)modal.showModal();film.play().catch(()=>{})}
all('.film').forEach(b=>b.onclick=watch)
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>{film.pause();if(location.hash==='#film')location.hash='home'}
function route(){if(location.hash==='#film')watch()}
addEventListener('hashchange',route);route()
$('#join').onsubmit=e=>{e.preventDefault();e.target.reset();$('#status').textContent='Preview complete. The form validated your entry. No signup was made.'}
let design=0,card=$('#card'),c=card.getContext('2d'),pics=all('#looks img'),mark=$('.logo img'),ivory='#fff0d9',ink='#130d12',hot='#ff471c'
function set(btn,i){btn.forEach((b,n)=>b.setAttribute('aria-pressed',i===n))}
function invite(){let pic=pics[design];if(!mark.naturalWidth||!pic.naturalWidth)return
const s=Math.max(1080/pic.naturalWidth,1350/pic.naturalHeight)
c.drawImage(pic,(1080-pic.naturalWidth*s)/2,(1350-pic.naturalHeight*s)*.31,pic.naturalWidth*s,pic.naturalHeight*s)
let grad=c.createLinearGradient(0,470,0,1350);grad.addColorStop(0,'#10041200');grad.addColorStop(1,'#100412f5');c.fillStyle=grad;c.fillRect(0,0,1080,1350)
c.drawImage(mark,40,15,250,250)
function line(s,font,x,y,width,col=ivory){c.textAlign='center';c.fillStyle=col;c.font=font;c.fillText(s,x,y,width)}
c.letterSpacing='-9px';line('I saved you','160px Ink',530,790,990);line('a seat.','198px Ink',521,968,955);c.letterSpacing='0px'
for(let i=0;i<2;i++){let x=55+485*i;c.fillStyle=i?ivory:hot;c.fillRect(x,1040,485,188)
line(i?'02    /    TO':'01    /    FROM','24px Mono',x+242,1089,400,ink)
line(($(i?'#to':'#from').value.trim()||(i?'YOU':'ME')).toUpperCase(),'91px Block',x+242,1196,440,ink)}
for(let i=0;i<9;i++){c.fillStyle=ink;c.beginPath();c.arc(540,1048+i*21,4,0,7);c.fill()}
line('THRILL CITY     /     LOS ANGELES     /     KEEPSAKE · NOT A TICKET','21px Mono',540,1293,970)}
const ready=Promise.all([document.fonts.load('160px Ink'),document.fonts.load('91px Block'),document.fonts.load('24px Mono'),...[mark,...pics].map(i=>i.decode())]);ready.then(invite)
all('.names input').forEach(t=>t.oninput=invite);all('#looks button').forEach((b,i)=>b.onclick=()=>{design=i;set(all('#looks button'),i);invite()})
$('#save').onclick=async()=>{try{await ready;invite();let a=document.createElement('a');a.href=card.toDataURL();a.download='Thrill-City-Invitation.png';a.click();$('.afterSave').hidden=false;$('#saveStatus').textContent='Your invitation is ready. Share the saved image with a friend.'}catch{$('#saveStatus').textContent='Open the standalone preview or serve the folder over localhost to save this image.'}}
const machine=$('#machine'),play=$('#play'),scrub=$('#scrub'),modes=all('#choices button')
let mode=0,p=0,running=false,visible=false,last=0,startX=null,first=0,raf=0,engines=[],failed=false
function draw(){if(failed)return
try{let k=mode<2?0:1
if(!engines[k]){let canvas=document.createElement('canvas');machine.insertBefore(canvas,$('.rideControls'));let w=Math.min(900,4*Math.ceil(machine.clientWidth*devicePixelRatio/4));engines[k]={canvas,obj:k?makePark(canvas,w,w*1.25):swing(canvas,w,w*1.25,false)}}
engines.forEach((x,i)=>x.canvas.hidden=i!==k)
let obj=engines[k].obj
if(k===0)obj.seek(p*6,mode)
else if(mode===2)obj.seek(p<.28?-24*Math.pow(1-p/.28,1.95)+.12:.12+147*Math.pow((p-.28)/.72,1.53),'ride',0)
else obj.seek(p*8,'loop',0)
scrub.value=Math.round(p*1000)
}catch(e){failed=true;pause();all('#machine canvas').forEach(x=>x.remove());$('#choices').hidden=true;$('#choices').style.display='none';$('.rideControls').innerHTML='<button class="film">Watch the ride in the film ↗</button>';$('.rideControls button').onclick=watch}}
function tick(t){if(!running||!visible||failed)return
if(last&&t-last<31){raf=requestAnimationFrame(tick);return}
if(last)p+=Math.min(.08,(t-last)/1000)/[6,6,11,8][mode]
if(p>=1){if(mode===2){p=1;pause()}else p%=1}
last=t;draw();if(running)raf=requestAnimationFrame(tick)}
function pause(){running=false;last=0;cancelAnimationFrame(raf);play.textContent='Play'}
function go(){pause();if(p===1)p=0;running=true;play.textContent='Pause';raf=requestAnimationFrame(tick)}
modes.forEach((b,i)=>b.onclick=()=>{mode=i;p=0;set(modes,i);draw()})
play.onclick=()=>running?pause():go();$('#reset').onclick=()=>{pause();p=0;draw()}
scrub.oninput=()=>{pause();p=+scrub.value/1000;draw()}
machine.onpointerdown=e=>{if(e.target.closest('.rideControls'))return;pause();startX=e.clientX;first=p;machine.setPointerCapture(e.pointerId)}
machine.onpointermove=e=>{if(startX===null)return;p=Math.min(1,Math.max(0,first+(e.clientX-startX)/machine.clientWidth));draw()}
machine.onpointerup=machine.onpointercancel=()=>startX=null
new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0;cancelAnimationFrame(raf);if(visible){draw();if(running)raf=requestAnimationFrame(tick)}},{rootMargin:'100px'}).observe(machine)

const menu=$('#menu')
function menuOpen(v){menu.setAttribute('aria-expanded',v);menu.textContent=v?'Close':'Menu'}
menu.onclick=()=>menuOpen(menu.getAttribute('aria-expanded')!=='true')
$('.links').onclick=()=>menuOpen(false)
addEventListener('keydown',e=>{if(e.key==='Escape')menuOpen(false)})
const pin=$('.pin'),scrollRide=$('#scrollRide')
function follow(on){let y=pin.getBoundingClientRect().top+scrollY;pause();pin.classList.toggle('on',on);scrollRide.setAttribute('aria-pressed',on);scrollRide.textContent=on?'Exit scroll ride ×':'Ride by scrolling ↓';window.scrollTo({top:y,behavior:'instant'});if(on){p=0;draw()}}
scrollRide.onclick=()=>follow(!pin.classList.contains('on'))
let queued=false
addEventListener('scroll',()=>{if(queued||!pin.classList.contains('on'))return;queued=true;requestAnimationFrame(()=>{queued=false;if(!pin.classList.contains('on'))return;let r=pin.getBoundingClientRect();let pos=Math.min(1,Math.max(0,-r.top/(r.height-$('#ride').clientHeight)));if(pos!==p){pause();p=pos;draw()}})},{passive:true})
function rideLink(){let i=['#spin','#front','#drop','#wheel'].indexOf(location.hash);if(i!==-1){modes[i].click();pin.scrollIntoView({behavior:'instant'})}}
addEventListener('hashchange',rideLink);rideLink()
