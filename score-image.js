export async function createScoreImage(card) {
  const width = 680;
  const height = card.breakdown.length ? 755 : 670;
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);
  ctx.textBaseline = 'middle';
  const ink = '#f4fbf6';
  const muted = '#afcbb9';
  const gold = '#f4d48b';
  const text = (value, x, y, {size = 18, color = ink, weight = 600, max = width - x - 36} = {}) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, "PingFang TC", "Microsoft JhengHei", sans-serif`;
    ctx.fillText(value, x, y, max);
  };
  const panel = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    if (!ctx.roundRect) {
      ctx.fillRect(x, y, w, h);
      return;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
  };

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#213b2d');
  background.addColorStop(1, '#111b17');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  text(card.title, 36, 43, {size: 24, weight: 750, color: gold});
  text('成績表', 36, 82, {size: 28, weight: 800});
  text(`遊戲模式　${card.mode}`, 36, 128);
  text(`職系　${card.role}`, 36, 160);
  text(`結算時間（香港）　${card.finished}`, 36, 192, {color: muted});
  text(card.score, 36, 248, {size: 52, weight: 800, color: gold});
  text(card.scoreLabel, 36, 286, {color: muted});

  card.stats.forEach(([label, value], i) => {
    const x = 36 + 206 * i;
    panel(x, 312, 196, 63, '#253d31');
    text(label, x + 12, 331, {size: 15, color: muted});
    text(String(value), x + 12, 355, {size: 23, weight: 750});
  });
  text('錦囊紀錄', 36, 403, {size: 21, color: gold});
  card.lifelines.forEach(([label, used], i) => {
    const x = 36 + 206 * i;
    panel(x, 423, 196, 58, '#253d31');
    text(label, x + 12, 442, {size: 16, max: 172});
    text(used ? '已使用' : '未使用', x + 12, 464, {size: 15, color: used ? gold : muted});
  });

  let y = 510;
  if (card.breakdown.length) {
    text('各類別答啱題數', 36, y, {size: 20, color: gold});
    card.breakdown.forEach(([label, count], i) => {
      text(`${label}　${count} / 4`, 36 + 308 * (i % 2), y + 30 + Math.floor(i / 2) * 26, {size: 17});
    });
    y += 85;
  }
  text('逐題結果', 36, y, {size: 20, color: gold});
  text('✓ 答對　× 答錯　– 未作答', 160, y, {size: 16, color: muted});
  card.questions.forEach(({number, state}, i) => {
    const x = 36 + 77 * (i % 8);
    const top = y + 20 + 42 * Math.floor(i / 8);
    panel(x, top, 69, 34, {right:'#285342', wrong:'#5b3330', pending:'#253d31'}[state]);
    text(`${number}  ${{right:'✓', wrong:'×', pending:'–'}[state]}`, x + 10, top + 17, {size: 15, max: 51});
  });
  return new Promise(resolve => canvas.toBlob(blob => {
    resolve(blob && new File([blob], 'TPHC-SQS-成績.png', {type: 'image/png'}));
  }, 'image/png'));
}
