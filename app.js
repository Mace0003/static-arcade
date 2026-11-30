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
const youtubePlayer=$('#youtube-player');
const playlistSearch=$('#playlist-search');
const songList=$('.song-list');
const songChoices=[...document.querySelectorAll('.song-choice')];
const youtubeApiKey=''; // Add a site-restricted YouTube Data API key to enable live catalog search.
let selectedSong=songChoices[0];
let searchTimer;
let searchRequest=0;
let nextSongPageToken='';
let activeYouTubeQuery='';
function normalizeSongText(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function editDistance(left,right){
  const previous=Array.from({length:right.length+1},(_,index)=>index);
  for(let row=1;row<=left.length;row++){
    let diagonal=previous[0];
    previous[0]=row;
    for(let column=1;column<=right.length;column++){
      const above=previous[column];
      previous[column]=Math.min(previous[column]+1,previous[column-1]+1,diagonal+(left[row-1]===right[column-1]?0:1));
      diagonal=above;
    }
  }
  return previous[right.length];
}
function songMatchScore(query,button){
  if(!query)return 0;
  const title=normalizeSongText(button.dataset.songTitle||'');
  const artist=normalizeSongText(button.dataset.songArtist||'');
  const fields=[title,artist,`${title} ${artist}`];
  if(fields.some(field=>field.includes(query)||query.includes(field)))return 0;
  const queryWords=query.split(' ').filter(Boolean);
  const candidates=[...new Set(fields.flatMap(field=>field.split(' ')))].filter(Boolean);
  const tokenScore=queryWords.reduce((total,word)=>total+Math.min(...candidates.map(candidate=>editDistance(word,candidate)/Math.max(word.length,candidate.length,1))),0)/Math.max(queryWords.length,1);
  const phraseScore=Math.min(...fields.map(field=>editDistance(query,field)/Math.max(query.length,field.length,1)));
  return Math.min(tokenScore,phraseScore);
}
function loadSong(choice){
  if(!choice)return;
  const currentFrame=youtubePlayer.querySelector('iframe');
  const keepCurrentFrame=currentFrame&&selectedSong===choice;
  selectedSong=choice;
  songList.querySelectorAll('.song-choice').forEach(button=>{
    const active=button===choice;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  if(!keepCurrentFrame){
    const videoId=choice.dataset.videoId;
    const title=choice.dataset.songTitle;
    const artist=choice.dataset.songArtist;
    const frame=document.createElement('iframe');
    frame.title=`${title} by ${artist} — embedded YouTube player`;
    frame.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    frame.loading='eager';
    frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    youtubePlayer.replaceChildren(frame);
  }
  musicNav.querySelector('small').textContent='Listen now';
}
function openMusicPlayer(){musicModal.hidden=false;document.body.style.overflow='hidden';if(!youtubePlayer.querySelector('iframe'))loadSong(selectedSong);$('.music-close').focus()}
function closeMusicPlayer(){const frame=youtubePlayer.querySelector('iframe');if(frame)frame.contentWindow.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}), '*');musicModal.hidden=true;document.body.style.overflow='';musicNav.focus()}
document.querySelectorAll('[data-music-open]').forEach(button=>button.addEventListener('click',openMusicPlayer));
document.querySelectorAll('[data-music-close]').forEach(button=>button.addEventListener('click',closeMusicPlayer));
songList.addEventListener('click',event=>{
  const choice=event.target.closest('.song-choice');
  if(choice)loadSong(choice);
});
function renderRecommendedSongs(query=''){
  const ranked=songChoices.map((button,index)=>({button,index,score:songMatchScore(query,button)}));
  ranked.sort((a,b)=>a.score-b.score||a.index-b.index);
  ranked.forEach(({button},index)=>{
    button.hidden=false;
    const number=button.querySelector('span');
    if(number)number.textContent=String(index+1).padStart(2,'0');
    songList.append(button);
  });
  const matches=query?ranked.filter(item=>item.score<=0.68):ranked;
  songChoices.forEach(button=>{button.hidden=!matches.some(item=>item.button===button)});
  $('#song-result-count').textContent=query?`${matches.length} CLOSEST IN TOP 10`:'TOP 10 PICKS';
  $('#song-no-results').textContent='No close match in these picks. Live YouTube search needs a restricted API key.';
  $('#song-no-results').hidden=matches.length!==0;
  $('#load-more-songs').hidden=true;
}
function makeYouTubeResult(result,index){
  const button=document.createElement('button');
  button.className='song-choice';
  button.type='button';
  button.dataset.videoId=result.id.videoId;
  button.dataset.songTitle=result.snippet.title;
  button.dataset.songArtist=result.snippet.channelTitle;
  button.setAttribute('aria-pressed','false');
  const number=document.createElement('span');number.textContent=String(index+1).padStart(2,'0');
  const title=document.createElement('strong');title.textContent=result.snippet.title;
  const artist=document.createElement('small');artist.textContent=`${result.snippet.channelTitle} · YouTube`;
  button.append(number,title,artist);
  return button;
}
async function requestYouTubeSongs(query,pageToken=''){
  const requestId=searchRequest;
  const url=new URL('https://www.googleapis.com/youtube/v3/search');
  url.search=new URLSearchParams({part:'snippet',type:'video',q:query,videoCategoryId:'10',videoEmbeddable:'true',videoSyndicated:'true',maxResults:'10',order:'relevance',key:youtubeApiKey,...(pageToken?{pageToken}:{})});
  const response=await fetch(url);
  if(!response.ok)throw new Error('YouTube search request failed.');
  const data=await response.json();
  if(requestId!==searchRequest)return;
  const results=(data.items||[]).filter(item=>item.id&&item.id.videoId&&item.snippet);
  if(pageToken){
    const start=songList.querySelectorAll('.song-choice').length;
    results.forEach((result,index)=>songList.append(makeYouTubeResult(result,start+index)));
  }else{
    songList.replaceChildren(...results.map(makeYouTubeResult));
  }
  nextSongPageToken=data.nextPageToken||'';
  $('#song-result-count').textContent=`${songList.querySelectorAll('.song-choice').length} YOUTUBE RESULTS`;
  $('#song-no-results').textContent=results.length?'':'No embeddable music results found for that search.';
  $('#song-no-results').hidden=songList.querySelectorAll('.song-choice').length!==0;
  $('#load-more-songs').hidden=!nextSongPageToken;
}
playlistSearch.addEventListener('input',()=>{
  const query=playlistSearch.value.trim();
  clearTimeout(searchTimer);
  searchRequest++;
  nextSongPageToken='';
  activeYouTubeQuery=query;
  if(!query){renderRecommendedSongs();return}
  if(!youtubeApiKey){renderRecommendedSongs(normalizeSongText(query));return}
  searchTimer=setTimeout(async()=>{
    $('#song-result-count').textContent='SEARCHING YOUTUBE…';
    $('#song-no-results').hidden=true;
    try{await requestYouTubeSongs(query)}
    catch{$('#song-result-count').textContent='SEARCH UNAVAILABLE';$('#song-no-results').textContent='YouTube search is temporarily unavailable. Try again in a moment.';$('#song-no-results').hidden=false}
  },350);
});
playlistSearch.addEventListener('keydown',event=>{
  if(event.key!=='Enter')return;
  const closestMatch=$('.song-choice:not([hidden])');
  if(closestMatch){event.preventDefault();loadSong(closestMatch)}
});
$('#load-more-songs').addEventListener('click',async()=>{
  if(!youtubeApiKey||!nextSongPageToken)return;
  const button=$('#load-more-songs');button.disabled=true;button.textContent='Loading…';
  try{await requestYouTubeSongs(activeYouTubeQuery,nextSongPageToken)}
  catch{$('#song-result-count').textContent='SEARCH UNAVAILABLE';$('#song-no-results').textContent='Could not load more songs. Try again.';$('#song-no-results').hidden=false}
  finally{button.disabled=false;button.textContent='Load more songs'}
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
