const $=(selector,root=document)=>root.querySelector(selector);
const cards=[...document.querySelectorAll('.game-card')];
const filters=[...document.querySelectorAll('.filter')];
const modal=$('#game-modal');
const content=$('#game-content');
let activeFilter='all';
let cleanup=()=>{};
const guestGames={
  merge:{title:'Merge Numbers',src:'https://mentogames.com/embed/merge-numbers',page:'https://mentogames.com/game/merge-numbers',height:1081},
  sudoku:{title:'Sudoku',src:'https://mentogames.com/embed/sudoku',page:'https://mentogames.com/game/sudoku',height:1219},
  skystack:{title:'Sky Stack',src:'https://mentogames.com/embed/sky-stack',page:'https://mentogames.com/game/sky-stack',height:1164},
  marble:{title:'Marble Maze',src:'https://mentogames.com/embed/marble-maze',page:'https://mentogames.com/game/marble-maze',height:1068},
  pinball:{title:'Pinball Storm',src:'https://mentogames.com/embed/pinball-storm',page:'https://mentogames.com/game/pinball-storm',height:1164},
  drift:{title:'Drift Master',src:'https://mentogames.com/embed/drift-master',page:'https://mentogames.com/game/drift-master',height:624},
  apex:{title:'Apex Run',src:'https://mentogames.com/embed/apex-run',page:'https://mentogames.com/game/apex-run',height:624},
  cupcake:{title:'Cupcake Rush',src:'https://mentogames.com/embed/cupcake-rush',page:'https://mentogames.com/game/cupcake-rush',height:1044}
};

const musicModal=$('#music-modal');
const musicToggle=$('#music-toggle');
const volumeSlider=$('#music-volume');
const volumeValue=$('#volume-value');
const musicState=$('#music-state');
const musicTrackTitle=$('#music-track-title');
const musicTrackSubtitle=$('#music-track-subtitle');
const musicNav=$('.nav-music');
const soundscapes={
  stardust:{title:'Stardust',subtitle:'Soft lights, slow orbit',bpm:72,chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]]},
  moonwater:{title:'Moonwater',subtitle:'Quiet blue reflections',bpm:66,chords:[[62,65,69,72],[57,62,65,69],[53,57,60,65],[55,59,62,65]]},
  aurora:{title:'Aurora',subtitle:'Color moving through the dark',bpm:78,chords:[[65,69,72,76],[60,64,67,72],[62,65,69,74],[57,60,64,69]]}
};
let audioContext=null,musicMaster=null,musicDelay=null,musicTimer=null,nextBeatTime=0,musicBeat=0;
let selectedSoundscape='stardust',musicPlaying=false;
function midiHz(note){return 440*Math.pow(2,(note-69)/12)}
function setupMusicAudio(){
  if(audioContext)return true;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass){musicState.textContent='AUDIO IS NOT AVAILABLE IN THIS BROWSER';return false}
  audioContext=new AudioContextClass();
  musicMaster=audioContext.createGain();musicMaster.gain.value=Number(volumeSlider.value)/100;
  musicDelay=audioContext.createDelay(1);musicDelay.delayTime.value=.34;
  const feedback=audioContext.createGain();feedback.gain.value=.2;
  const echoLevel=audioContext.createGain();echoLevel.gain.value=.14;
  musicMaster.connect(audioContext.destination);
  musicDelay.connect(feedback);feedback.connect(musicDelay);musicDelay.connect(echoLevel);echoLevel.connect(audioContext.destination);
  return true;
}
function playSoftNote(midi,when,duration,level,type='sine'){
  const osc=audioContext.createOscillator(),env=audioContext.createGain(),send=audioContext.createGain();
  osc.type=type;osc.frequency.setValueAtTime(midiHz(midi),when);
  env.gain.setValueAtTime(.0001,when);env.gain.exponentialRampToValueAtTime(level,when+.035);env.gain.exponentialRampToValueAtTime(.0001,when+duration);
  send.gain.value=.55;osc.connect(env);env.connect(musicMaster);env.connect(send);send.connect(musicDelay);
  osc.start(when);osc.stop(when+duration+.06);
}
function playSoftChord(chord,when,duration){
  chord.forEach((midi,index)=>{
    const osc=audioContext.createOscillator(),env=audioContext.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(midiHz(midi-12),when);
    const level=index===0?.026:.018;
    env.gain.setValueAtTime(.0001,when);env.gain.exponentialRampToValueAtTime(level,when+1.1);
    env.gain.setValueAtTime(level,when+duration-1.3);env.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(env);env.connect(musicMaster);osc.start(when);osc.stop(when+duration+.04);
  });
}
function scheduleMusic(){
  if(!musicPlaying||!audioContext)return;
  const song=soundscapes[selectedSoundscape],beatLength=60/song.bpm;
  while(nextBeatTime<audioContext.currentTime+.18){
    const chordIndex=Math.floor(musicBeat/8)%song.chords.length,chord=song.chords[chordIndex];
    if(musicBeat%8===0)playSoftChord(chord,nextBeatTime,beatLength*8);
    const pattern=[0,1,2,1,3,2,1,2],note=chord[pattern[musicBeat%pattern.length]];
    if(musicBeat%4!==3)playSoftNote(note+12,nextBeatTime,1.25,.038,'sine');
    if(musicBeat%8===4)playSoftNote(note+19,nextBeatTime,.9,.018,'triangle');
    musicBeat++;nextBeatTime+=beatLength;
  }
}
function updateMusicDisplay(){
  const song=soundscapes[selectedSoundscape];
  musicTrackTitle.textContent=song.title;musicTrackSubtitle.textContent=song.subtitle;
  musicState.textContent=musicPlaying?'NOW PLAYING':'READY WHEN YOU ARE';
  musicToggle.innerHTML=musicPlaying?'<span aria-hidden="true">Ⅱ</span> Pause':'<span aria-hidden="true">▶</span> Play';
  $('#music-orb').classList.toggle('playing',musicPlaying);
  musicNav.querySelector('small').textContent=musicPlaying?'Playing':'Listen now';
  document.querySelectorAll('.track-choice').forEach(button=>{
    const active=button.dataset.track===selectedSoundscape;
    button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
  });
}
async function startSoundscape(){
  if(!setupMusicAudio())return;
  try{await audioContext.resume();musicMaster.gain.setTargetAtTime(Number(volumeSlider.value)/100,audioContext.currentTime,.14)}catch(error){musicState.textContent='TAP PLAY TO ENABLE AUDIO';return}
  musicPlaying=true;musicBeat=0;nextBeatTime=audioContext.currentTime+.12;
  clearInterval(musicTimer);scheduleMusic();musicTimer=setInterval(scheduleMusic,100);updateMusicDisplay();
}
function pauseSoundscape(){
  musicPlaying=false;clearInterval(musicTimer);musicTimer=null;
  if(musicMaster&&audioContext){musicMaster.gain.setTargetAtTime(0,audioContext.currentTime,.12);setTimeout(()=>{if(!musicPlaying&&audioContext?.state==='running')audioContext.suspend()},500)}
  updateMusicDisplay();
}
function openMusicPlayer(){musicModal.hidden=false;document.body.style.overflow='hidden';updateMusicDisplay();$('.music-close').focus()}
function closeMusicPlayer(){musicModal.hidden=true;document.body.style.overflow='';musicNav.focus()}
document.querySelectorAll('[data-music-open]').forEach(button=>button.addEventListener('click',openMusicPlayer));
document.querySelectorAll('[data-music-close]').forEach(button=>button.addEventListener('click',closeMusicPlayer));
musicToggle.addEventListener('click',()=>musicPlaying?pauseSoundscape():startSoundscape());
volumeSlider.addEventListener('input',()=>{
  volumeValue.value=volumeSlider.value+'%';volumeValue.textContent=volumeSlider.value+'%';
  if(musicMaster&&audioContext)musicMaster.gain.setTargetAtTime(Number(volumeSlider.value)/100,audioContext.currentTime,.08);
});
document.querySelectorAll('.track-choice').forEach(button=>button.addEventListener('click',()=>{
  selectedSoundscape=button.dataset.track;const resume=musicPlaying;
  if(resume){clearInterval(musicTimer);musicPlaying=false;musicMaster.gain.setTargetAtTime(0,audioContext.currentTime,.08)}
  updateMusicDisplay();if(resume)setTimeout(startSoundscape,140);
}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!musicModal.hidden)closeMusicPlayer()});

function filterGames(){
  const term=$('#search').value.trim().toLowerCase();
  let visible=0;
  cards.forEach(card=>{
    const matchesFilter=activeFilter==='all'||card.dataset.category.split(' ').includes(activeFilter);
    const matchesText=card.innerText.toLowerCase().includes(term);
    card.hidden=!(matchesFilter&&matchesText);
    if(!card.hidden)visible++;
  });
  $('#game-count').textContent=`${visible} GAME${visible===1?'':'S'}`;
  $('#no-results').hidden=visible!==0;
}
$('#search').addEventListener('input',filterGames);
filters.forEach(button=>button.addEventListener('click',()=>{
  filters.forEach(item=>item.classList.toggle('active',item===button));
  activeFilter=button.dataset.filter;
  filterGames();
}));
function closeGame(){
  cleanup(); cleanup=()=>{};
  modal.hidden=true;
  document.body.style.overflow='';
}
function openGame(id){
  cleanup(); cleanup=()=>{};
  modal.hidden=false;
  document.body.style.overflow='hidden';
  if(id.startsWith('embed:')){
    const game=guestGames[id.slice(6)];
    $('#modal-title').textContent=game.title;
    content.innerHTML='<p class="embed-note">Tap the Play button inside the game to start. The game stays here in STATIC.</p><div class="embed-stage"><iframe class="embed-frame" src="'+game.src+'" title="'+game.title+' game" loading="eager" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation" allow="fullscreen; autoplay; gyroscope; accelerometer"></iframe></div><p class="embed-credit"><a href="https://mentogames.com" target="_blank" rel="noopener noreferrer" aria-label="Creator credit">Creator credit ↗</a></p>';
    cleanup=()=>{content.innerHTML=''};
  }else if(id==='tictactoe')ticTacToe();
  else if(id==='reaction')reflexRally();
  $('.close-button').focus();
}
cards.forEach(card=>{
  const title=card.querySelector('h3')?.textContent.trim()||'game';
  const launchId=card.classList.contains('guest-card')?'embed:'+card.dataset.game:card.dataset.game;
  card.tabIndex=0;
  card.setAttribute('role','group');
  card.setAttribute('aria-label','Play '+title);
  card.addEventListener('click',event=>{
    if(event.target.closest('a'))return;
    openGame(launchId);
  });
  card.addEventListener('keydown',event=>{
    if(event.target!==card||!['Enter',' '].includes(event.key))return;
    event.preventDefault();
    openGame(launchId);
  });
});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',closeGame));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!modal.hidden)closeGame()});
function ticTacToe(){
  $('#modal-title').textContent='Tic-Tac-Toe';
  content.innerHTML='<p class="game-status" id="ttt-status">Your turn — you’re X.</p><div class="board-ttt" id="ttt-board"></div><div class="game-actions"><button class="small-button" id="ttt-reset">New round</button></div><p class="game-help">Take turns with a friend. Get three in a row to win.</p>';
  const board=$('#ttt-board');
  let cells=Array(9).fill(''),turn='X',done=false;
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function draw(){
    board.innerHTML='';
    cells.forEach((value,index)=>{
      const cell=document.createElement('button');
      cell.textContent=value;
      cell.setAttribute('aria-label',`Square ${index+1}${value?', '+value:''}`);
      cell.disabled=!!value||done;
      cell.addEventListener('click',()=>play(index));
      board.append(cell);
    });
  }
  function play(index){
    if(cells[index]||done)return;
    cells[index]=turn;
    const won=lines.some(line=>line.every(i=>cells[i]===turn));
    done=won||cells.every(Boolean);
    $('#ttt-status').textContent=won?`${turn} gets three in a row!`:done?'It’s a draw. Play another round?':`Your turn — ${turn==='X'?'O':'X'} goes next.`;
    if(!done)turn=turn==='X'?'O':'X';
    draw();
  }
  $('#ttt-reset').addEventListener('click',()=>{cells=Array(9).fill('');turn='X';done=false;$('#ttt-status').textContent='Your turn — you’re X.';draw()});
  draw();
}
function reflexRally(){
  $('#modal-title').textContent='Reflex Rally';
  const key='reflexBest';
  content.innerHTML=`<p class="reaction-score" id="reaction-score">—</p><p class="reaction-best" id="reaction-best">Best: ${localStorage.getItem(key)?`${localStorage.getItem(key)} ms`:'No score yet'}</p><button class="reaction-stage" id="reaction-stage">Tap to start</button><p class="game-help">Wait for the green, then tap as fast as you can.</p>`;
  const stage=$('#reaction-stage'),score=$('#reaction-score');
  let state='idle',timeout,start;
  function reset(){clearTimeout(timeout);state='idle';stage.className='reaction-stage';stage.textContent='Tap to start';score.textContent='—'}
  stage.addEventListener('click',()=>{
    if(['idle','result','early'].includes(state)){
      state='waiting';stage.className='reaction-stage waiting';stage.textContent='Wait for green…';
      timeout=setTimeout(()=>{if(state!=='waiting')return;state='ready';start=performance.now();stage.className='reaction-stage ready';stage.textContent='TAP NOW!'},1100+Math.random()*2600);
    }else if(state==='waiting'){
      clearTimeout(timeout);state='early';stage.className='reaction-stage early';stage.textContent='Too soon! Tap to try again';score.textContent='Oops';
    }else if(state==='ready'){
      const ms=Math.round(performance.now()-start);state='result';stage.className='reaction-stage';stage.textContent='Tap to try again';score.textContent=`${ms} ms`;
      const best=Number(localStorage.getItem(key)||Infinity);
      if(ms<best)localStorage.setItem(key,String(ms));
      $('#reaction-best').textContent=`Best: ${localStorage.getItem(key)} ms`;
    }
  });
  cleanup=reset;
}
