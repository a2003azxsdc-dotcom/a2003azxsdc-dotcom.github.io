function hostOf(payload) {
  try {
    return new URL(payload).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function hostMatches(host, ruleHost) {
  const needle = ruleHost.toLowerCase();
  return host === needle || host.endsWith(`.${needle}`);
}

export function detectPlatform(payload, rulesDoc) {
  const text = String(payload || '').trim();
  if (!text) return null;
  const host = hostOf(text);
  const lower = text.toLowerCase();
  let best = null;
  for (const rule of rulesDoc?.rules || []) {
    let score = 0;
    let how = '';
    if (host && (rule.hosts || []).some((item) => hostMatches(host, item))) {
      score = 100;
      how = 'host';
    } else if ((rule.includes || []).some((item) => lower.includes(String(item).toLowerCase()))) {
      score = 70;
      how = 'text';
    } else if (rule.pattern) {
      try {
        if (new RegExp(rule.pattern).test(text)) {
          score = rule.patternScore || 35;
          how = 'pattern';
        }
      } catch {
        /* ignore a broken owner-edited pattern */
      }
    }
    if (!score) continue;
    const priority = rule.priority || 0;
    if (!best || score > best.score || (score === best.score && priority > best.priority)) {
      best = {
        platformId: rule.platformId,
        score,
        priority,
        how,
        confidence: score >= 90 ? 'high' : score >= 60 ? 'medium' : 'low',
        verified: rule.verified !== false
      };
    }
  }
  return best;
}
