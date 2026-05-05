const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const img = new Image();
img.src = 'https://i.ibb.co/Q9yv5Jk/flappy-bird-set.png';

let gamePlaying = false;
const gravity = 0.5;
let currentSpeed = 1.5;
const baseSpeed = 1.5;
const maxSpeed = 10;
const size = [51, 36];
const jump = -11.5;
const cTenth = canvas.width / 10;

let index = 0;
let currentScore = 0;
let pipes = [];
let scoreSavedForRound = false;
let leaderboard = [];

const pipeWidth = 78;
const pipeGap = 270;
const pipeLoc = () => (Math.random() * ((canvas.height - (pipeGap + pipeWidth)) - pipeWidth)) + pipeWidth;

const modal = document.getElementById('nameModal');
const nameInput = document.getElementById('playerName');
const submitNameBtn = document.getElementById('submitName');
const leaderboardDiv = document.getElementById('leaderboard');

const loadLeaderboard = async () => {
  try {
    const res = await fetch('/api/leaderboard');
    const data = await res.json();
    leaderboard = data.leaderboard || [];
    updateLeaderboardDisplay();
  } catch (error) {
    console.error('Erreur chargement leaderboard:', error);
  }
};

const saveScore = async (scoreToSave, playerName) => {
  try {
    const res = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: scoreToSave, name: playerName || 'Joueur' })
    });
    const data = await res.json();
    leaderboard = data.leaderboard || [];
    updateLeaderboardDisplay();
  } catch (error) {
    console.error('Erreur sauvegarde score:', error);
  }
};

const updateLeaderboardDisplay = () => {
  const html = leaderboard
    .map((entry, i) => `
      <div class="leaderboard-entry rank-${i + 1}">
        <span class="rank">#${i + 1}</span>
        <span class="name">${entry.name}</span>
        <span class="score">${entry.score}</span>
      </div>
    `)
    .join('');
  document.querySelector('.leaderboard-list').innerHTML = html || '<p class="no-scores">Aucun score</p>';
};

const isInTop3 = (score) => {
  if (leaderboard.length < 3) return true;
  return score > leaderboard[2].score;
};

const openModal = () => {
  modal.style.display = 'flex';
  nameInput.focus();
  nameInput.value = '';
};

const closeModal = () => {
  modal.style.display = 'none';
};

submitNameBtn.addEventListener('click', async () => {
  const name = nameInput.value.trim() || 'Joueur';
  await saveScore(currentScore, name);
  closeModal();
});

nameInput.addEventListener('keypress', async (e) => {
  if (e.key === 'Enter') {
    const name = nameInput.value.trim() || 'Joueur';
    await saveScore(currentScore, name);
    closeModal();
  }
});

const setup = () => {
  currentScore = 0;
  let flight = jump;
  scoreSavedForRound = false;
  const flyHeight = (canvas.height / 2) - (size[1] / 2);
  pipes = Array(3).fill().map((_, i) => [canvas.width + (i * (pipeGap + pipeWidth)), pipeLoc()]);
  currentSpeed = baseSpeed;
  return { flight, flyHeight };
};

let gameState = setup();

const endRound = () => {
  gamePlaying = false;
  if (!scoreSavedForRound) {
    scoreSavedForRound = true;
    if (isInTop3(currentScore)) {
      openModal();
    } else {
      saveScore(currentScore, 'Joueur');
    }
  }
  gameState = setup();
};

const render = () => {
  index++;

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height, -((index * (currentSpeed / 2)) % canvas.width) + canvas.width, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height, -(index * (currentSpeed / 2)) % canvas.width, 0, canvas.width, canvas.height);

  if (gamePlaying) {
    pipes.forEach((pipe) => {
      pipe[0] -= currentSpeed;
      ctx.drawImage(img, 432, 588 - pipe[1], pipeWidth, pipe[1], pipe[0], 0, pipeWidth, pipe[1]);
      ctx.drawImage(img, 432 + pipeWidth, 108, pipeWidth, canvas.height - pipe[1] + pipeGap, pipe[0], pipe[1] + pipeGap, pipeWidth, canvas.height - pipe[1] + pipeGap);

      if (pipe[0] <= -pipeWidth) {
        currentScore++;
        pipes = [...pipes.slice(1), [pipes[pipes.length - 1][0] + pipeGap + pipeWidth, pipeLoc()]];
        if (currentScore % 5 === 0 && currentSpeed < maxSpeed) currentSpeed += 0.7;
      }

      const hitPipe = [pipe[0] <= cTenth + size[0], pipe[0] + pipeWidth >= cTenth, pipe[1] > gameState.flyHeight || pipe[1] + pipeGap < gameState.flyHeight + size[1]].every(Boolean);
      if (hitPipe) endRound();
    });
  }

  if (gamePlaying) {
    ctx.drawImage(img, 432, Math.floor((index % 9) / 3) * size[1], ...size, cTenth, gameState.flyHeight, ...size);
    gameState.flight += gravity;
    gameState.flyHeight = Math.min(gameState.flyHeight + gameState.flight, canvas.height - size[1]);
    if (gameState.flyHeight >= canvas.height - size[1]) endRound();
  } else {
    ctx.drawImage(img, 432, Math.floor((index % 9) / 3) * size[1], ...size, (canvas.width / 2) - (size[0] / 2), gameState.flyHeight, ...size);
    gameState.flyHeight = (canvas.height / 2) - (size[1] / 2);
    ctx.font = 'bold 30px courier';
    ctx.fillText('Click to play', 90, 535);
  }

  document.getElementById('currentScore').innerHTML = `Current : ${currentScore}`;
  window.requestAnimationFrame(render);
};

loadLeaderboard();
img.onload = render;

document.addEventListener('click', () => {
  if (!gamePlaying) gamePlaying = true;
  gameState.flight = jump;
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    if (!gamePlaying) gamePlaying = true;
    gameState.flight = jump;
    e.preventDefault();
  }
});

window.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});