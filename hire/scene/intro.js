// Keep all particle, canvas and 3D work off the initial page load.
const launch=document.querySelector('.launch');
const status=document.querySelector('.intro-status');
const root=document.documentElement;
let busy=false;
async function play(automatic=false){
 if(busy)return;
 busy=true;
 launch.setAttribute('aria-busy','true');
 const slow=setTimeout(()=>{status.textContent='Loading intro…'},200);
 try{
  const film=await import('./experience.js');
  await film.openIntro(automatic);
  status.textContent='';
 }catch(error){
  status.textContent='Intro unavailable. Please try again.';
  console.warn(error);
 }finally{
  clearTimeout(slow);
  root.classList.remove('opening');
  launch.removeAttribute('aria-busy');
  busy=false;
 }
}
launch.addEventListener('click',()=>play());
if(root.classList.contains('opening'))play(true);
