const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const dataDirectory = path.join(__dirname, 'data');
const scoreFile = path.join(dataDirectory, 'scores.json');

async function ensureScoreFile() {
  await fs.mkdir(dataDirectory, { recursive: true });
  try {
    await fs.access(scoreFile);
  } catch (error) {
    await fs.writeFile(scoreFile, JSON.stringify({ leaderboard: [] }, null, 2), 'utf-8');
  }
}

async function readScores() {
  await ensureScoreFile();
  try {
    const content = await fs.readFile(scoreFile, 'utf-8');
    const data = JSON.parse(content);
    return { leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [] };
  } catch (error) {
    return { leaderboard: [] };
  }
}

async function writeScores(data) {
  await ensureScoreFile();
  await fs.writeFile(scoreFile, JSON.stringify(data, null, 2), 'utf-8');
  return data;
}

function getTop3(leaderboard) {
  return leaderboard.sort((a, b) => b.score - a.score).slice(0, 3);
}

function isInTop3(score, leaderboard) {
  if (leaderboard.length < 3) return true;
  return score > getTop3(leaderboard)[2].score;
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

app.get('/', async (req, res) => {
  const scores = await readScores();
  res.render('flappyBird', {
    pageTitle: 'Flappy Bird',
    leaderboard: getTop3(scores.leaderboard)
  });
});

app.get('/api/leaderboard', async (req, res) => {
  const scores = await readScores();
  res.json({ leaderboard: getTop3(scores.leaderboard) });
});

app.post('/api/score', async (req, res) => {
  const score = Number.parseInt(req.body.score, 10) || 0;
  const name = String(req.body.name || 'Joueur').substring(0, 20);

  const scores = await readScores();
  const updated = [...scores.leaderboard, { name, score, date: new Date().toISOString() }];
  const top3 = getTop3(updated);

  await writeScores({ leaderboard: top3 });
  res.json({ leaderboard: top3 });
});

module.exports = app;