const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = process.env.PORT || 3000;
const RIOT_API_KEY = process.env.RIOT_API_KEY;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
};

const QUEUE_MAP = {
  420: '单双排',
  430: '匹配模式',
  440: '灵活排位',
  450: '大乱斗',
};

function sendJson(res, code, data) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function serveStatic(reqPath, res) {
  const target = reqPath === '/' ? '/index.html' : reqPath;
  const filePath = path.join(process.cwd(), target);
  const ext = path.extname(filePath);

  if (!MIME_TYPES[ext] || !fs.existsSync(filePath)) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  res.writeHead(200, { 'content-type': MIME_TYPES[ext] });
  fs.createReadStream(filePath).pipe(res);
}

async function riotFetch(url) {
  const response = await fetch(url, {
    headers: { 'X-Riot-Token': RIOT_API_KEY },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Riot API ${response.status}: ${text}`);
  }

  return response.json();
}

function summarizeMatches(matches, puuid) {
  const mine = matches.map((match) => match.info.participants.find((p) => p.puuid === puuid)).filter(Boolean);
  const wins = mine.filter((m) => m.win).length;
  const totalGames = mine.length;
  const sum = mine.reduce(
    (acc, m) => {
      acc.k += m.kills;
      acc.d += m.deaths;
      acc.a += m.assists;
      return acc;
    },
    { k: 0, d: 0, a: 0 },
  );

  return {
    totalGames,
    winRate: totalGames ? Number(((wins / totalGames) * 100).toFixed(1)) : 0,
    avgKills: totalGames ? Number((sum.k / totalGames).toFixed(1)) : 0,
    avgDeaths: totalGames ? Number((sum.d / totalGames).toFixed(1)) : 0,
    avgAssists: totalGames ? Number((sum.a / totalGames).toFixed(1)) : 0,
  };
}

async function handlePlayerQuery(url, res) {
  if (!RIOT_API_KEY) {
    sendJson(res, 500, { error: '缺少 RIOT_API_KEY，请先配置环境变量。' });
    return;
  }

  const gameName = url.searchParams.get('gameName');
  const tagLine = url.searchParams.get('tagLine');
  const region = url.searchParams.get('region') || 'asia';

  if (!gameName || !tagLine) {
    sendJson(res, 400, { error: 'gameName 与 tagLine 均为必填。' });
    return;
  }

  try {
    const account = await riotFetch(
      `https://${region}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`,
    );

    const summoner = await riotFetch(
      `https://kr.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${account.puuid}`,
    );

    const matchIds = await riotFetch(
      `https://${region}.api.riotgames.com/lol/match/v5/matches/by-puuid/${account.puuid}/ids?start=0&count=10`,
    );

    const matches = await Promise.all(
      matchIds.map((id) => riotFetch(`https://${region}.api.riotgames.com/lol/match/v5/matches/${id}`)),
    );

    const summary = summarizeMatches(matches, account.puuid);
    const normalizedMatches = matches
      .map((match) => {
        const me = match.info.participants.find((p) => p.puuid === account.puuid);
        if (!me) {
          return null;
        }
        const kda = ((me.kills + me.assists) / Math.max(1, me.deaths)).toFixed(2);
        return {
          championName: me.championName,
          queueDescription: QUEUE_MAP[match.info.queueId] || `Queue ${match.info.queueId}`,
          win: me.win,
          kills: me.kills,
          deaths: me.deaths,
          assists: me.assists,
          kda,
          gameDuration: match.info.gameDuration,
        };
      })
      .filter(Boolean);

    sendJson(res, 200, {
      player: {
        gameName: account.gameName,
        tagLine: account.tagLine,
        puuid: account.puuid,
        summonerLevel: summoner.summonerLevel,
      },
      summary,
      matches: normalizedMatches,
    });
  } catch (error) {
    sendJson(res, 502, { error: error.message });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/api/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (url.pathname === '/api/player') {
    await handlePlayerQuery(url, res);
    return;
  }

  serveStatic(url.pathname, res);
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
