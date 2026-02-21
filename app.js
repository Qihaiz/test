const form = document.getElementById('query-form');
const statusEl = document.getElementById('status');
const summaryEl = document.getElementById('summary');
const matchesBody = document.getElementById('matches-body');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? 'var(--danger)' : 'var(--muted)';
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function renderSummary(payload) {
  const { player, summary } = payload;
  summaryEl.innerHTML = `
    <h2>${player.gameName}#${player.tagLine}</h2>
    <p>等级：${player.summonerLevel} · 最近 ${summary.totalGames} 场</p>
    <p>胜率：${summary.winRate}% · 平均 K/D/A：${summary.avgKills}/${summary.avgDeaths}/${summary.avgAssists}</p>
  `;
  summaryEl.classList.remove('hidden');
}

function renderMatches(matches) {
  if (!matches.length) {
    matchesBody.innerHTML = '<tr><td colspan="6" class="muted">暂无对局数据</td></tr>';
    return;
  }

  matchesBody.innerHTML = matches
    .map((match) => {
      const outcomeClass = match.win ? 'win' : 'lose';
      const outcome = match.win ? '胜利' : '失败';
      return `
        <tr>
          <td>${match.championName}</td>
          <td>${match.queueDescription}</td>
          <td class="${outcomeClass}">${outcome}</td>
          <td>${match.kills}/${match.deaths}/${match.assists}</td>
          <td>${match.kda}</td>
          <td>${formatDuration(match.gameDuration)}</td>
        </tr>
      `;
    })
    .join('');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const gameName = document.getElementById('gameName').value.trim();
  const tagLine = document.getElementById('tagLine').value.trim();
  const region = document.getElementById('region').value;

  if (!gameName || !tagLine) {
    setStatus('请完整填写游戏名与标签。', true);
    return;
  }

  setStatus('查询中，请稍候…');

  try {
    const params = new URLSearchParams({ gameName, tagLine, region });
    const response = await fetch(`/api/player?${params}`);
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || '查询失败');
    }

    renderSummary(payload);
    renderMatches(payload.matches);
    setStatus('查询成功。');
  } catch (error) {
    setStatus(`查询失败：${error.message}`, true);
  }
});
