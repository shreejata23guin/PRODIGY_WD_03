// ----- State -----
const cells = Array.from(document.querySelectorAll(".cell"));
const statusEl = document.getElementById("status");
const hintEl = document.getElementById("hint");
const resetBtn = document.getElementById("reset");
const modeSel = document.getElementById("mode");
const firstMoveSel = document.getElementById("firstMove");
const firstMoveWrap = document.getElementById("firstMoveWrap");
const scoreXEl = document.getElementById("scoreX");
const scoreOEl = document.getElementById("scoreO");
const scoreDEl = document.getElementById("scoreD");

const WINS = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diagonals
];

let board = Array(9).fill("");
let current = "X";
let locked = false;
let scores = { X:0, O:0, D:0 };

// ----- Init -----
function init(){
  board = Array(9).fill("");
  current = "X";
  locked = false;
  cells.forEach(c=>{
    c.textContent = "";
    c.classList.remove("filled","win");
    c.disabled = false;
  });
  updateStatus();
  updateHint();
  controlVisibility();

  // If AI goes first
  if(isAI() && firstMoveSel.value === "O"){
    current = "O";
    updateStatus();
    aiMove();
  }
}

function controlVisibility(){
  firstMoveWrap.style.display = (modeSel.value.startsWith("ai")) ? "flex" : "none";
}

// ----- Helpers -----
function emptyIndexes(b){ return b.map((v,i)=> v==="" ? i : null).filter(i=> i!==null); }

function winnerOf(b){
  for(const [a,b1,c] of WINS){
    if(b[a] && b[a]===b[b1] && b[a]===b[c]) return {player:b[a], line:[a,b1,c]};
  }
  if(!b.includes("")) return {player:"D", line:[]}; // Draw
  return null;
}

function updateStatus(endState){
  if(endState){
    if(endState.player==="D") statusEl.textContent = "It’s a draw!";
    else statusEl.textContent = `Player ${endState.player} wins!`;
    return;
  }
  statusEl.textContent = `Player ${current}’s turn`;
}

function updateHint(){
  if(modeSel.value==="pvp"){
    hintEl.textContent = "Two-player mode";
  }else if(modeSel.value==="ai-easy"){
    hintEl.textContent = "AI Easy: random legal moves";
  }else{
    hintEl.textContent = "AI Hard: unbeatable (minimax)";
  }
}

function isAI(){ return modeSel.value!=="pvp"; }
function aiIsHard(){ return modeSel.value==="ai-hard"; }

// ----- UI Events -----
cells.forEach(btn=>{
  btn.addEventListener("click", ()=>{
    const i = +btn.dataset.index;
    if(locked || board[i]!=="" ) return;

    place(i, current);
    const end = winnerOf(board);
    if(end) return finish(end);

    togglePlayer();

    if(isAI() && current==="O"){
      aiMove();
    }
  });
});

resetBtn.addEventListener("click", init);
modeSel.addEventListener("change", init);
firstMoveSel.addEventListener("change", init);

// ----- Core Actions -----
function place(i, player){
  board[i] = player;
  const cell = cells[i];
  cell.textContent = player;
  cell.classList.add("filled");
  cell.disabled = true;
}

function togglePlayer(){ current = current==="X" ? "O" : "X"; updateStatus(); }

function finish(end){
  locked = true;
  updateStatus(end);
  if(end.player==="D"){
    scores.D++; scoreDEl.textContent = scores.D;
  }else{
    end.line.forEach(idx=> cells[idx].classList.add("win"));
    scores[end.player]++; 
    if(end.player==="X") scoreXEl.textContent = scores.X; else scoreOEl.textContent = scores.O;
  }
  // Re-enable reset only, keep cells disabled
  cells.forEach(c=> c.disabled = true);
}

// ----- AI -----
function aiMove(){
  if(locked) return;

  let idx;
  if(aiIsHard()){
    idx = bestMoveMinimax(board, "O").index;
  }else{
    // EASY: try win in one, else block, else random
    idx = findImmediateWin(board,"O") ?? findImmediateWin(board,"X") ?? randomMove(board);
  }

  place(idx, "O");
  const end = winnerOf(board);
  if(end) return finish(end);

  togglePlayer();
}

function randomMove(b){
  const empties = emptyIndexes(b);
  return empties[Math.floor(Math.random()*empties.length)];
}

function findImmediateWin(b, player){
  for(const i of emptyIndexes(b)){
    const copy = b.slice();
    copy[i] = player;
    if(winnerOf(copy)?.player===player) return i;
  }
  return null;
}

// Minimax (unbeatable)
function bestMoveMinimax(b, player){
  const end = winnerOf(b);
  if(end){
    if(end.player==="O") return {score: +10};
    if(end.player==="X") return {score: -10};
    return {score: 0}; // draw
  }

  const moves = [];
  for(const i of emptyIndexes(b)){
    const move = { index: i };
    b[i] = player;

    if(player==="O"){
      const result = bestMoveMinimax(b, "X");
      move.score = result.score - 1; // small depth incentive
    }else{
      const result = bestMoveMinimax(b, "O");
      move.score = result.score + 1;
    }

    b[i] = "";
    moves.push(move);
  }

  // Choose best for current player
  if(player==="O"){
    return moves.reduce((best,m)=> m.score>best.score ? m : best);
  }else{
    return moves.reduce((best,m)=> m.score<best.score ? m : best);
  }
}

// ----- Start -----
init();
