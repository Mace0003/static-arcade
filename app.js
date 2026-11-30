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
const musicNav=$('.nav-music');
const spotifyPlayer=$('#spotify-player');
const spotifyOpenLink=$('#spotify-open-link');
const playlistSearch=$('#playlist-search');
const spotifyChoices=[...document.querySelectorAll('.spotify-choice')];
let selectedPlaylist=spotifyChoices[0];
function loadSpotifyPlaylist(choice){
  if(!choice)return;
  selectedPlaylist=choice;
  spotifyChoices.forEach(button=>{
    const active=button===choice;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  const playlistId=choice.dataset.spotifyId;
  const title=choice.dataset.spotifyTitle;
  const frame=document.createElement('iframe');
  frame.title=`Spotify player: ${title}`;
  frame.src=`https://open.spotify.com/embed/playlist/${encodeURIComponent(playlistId)}?utm_source=static_arcade`;
  frame.loading='lazy';
  frame.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  spotifyPlayer.replaceChildren(frame);
  spotifyOpenLink.href=`https://open.spotify.com/playlist/${encodeURIComponent(playlistId)}`;
  musicNav.querySelector('small').textContent='Listen now';
}
function openMusicPlayer(){musicModal.hidden=false;document.body.style.overflow='hidden';loadSpotifyPlaylist(selectedPlaylist);$('.music-close').focus()}
function closeMusicPlayer(){musicModal.hidden=true;document.body.style.overflow='';musicNav.focus()}
document.querySelectorAll('[data-music-open]').forEach(button=>button.addEventListener('click',openMusicPlayer));
document.querySelectorAll('[data-music-close]').forEach(button=>button.addEventListener('click',closeMusicPlayer));
spotifyChoices.forEach(button=>button.addEventListener('click',()=>loadSpotifyPlaylist(button)));
playlistSearch.addEventListener('input',()=>{
  const query=playlistSearch.value.trim().toLowerCase();
  spotifyChoices.forEach(button=>{button.hidden=!button.textContent.toLowerCase().includes(query)});
});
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
