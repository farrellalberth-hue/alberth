/**
 * Sanitized adaptation of the private agent gateway's model-routing and
 * deterministic specialist modules. No external network or credentials.
 * Free-tier labels are only selection hints; a live billing policy is not implemented.
 */
export function isFreeId(id){return typeof id==='string' && (id==='openrouter/free'||/^[a-z\d._-]+\/[a-z\d._-]+:free$/i.test(id));}
export function chooseFreeModel(ids, preference=''){
  if(isFreeId(preference)&&preference!=='openrouter/free'&&ids.includes(preference))return preference;
  const matching=ids.filter(x=>isFreeId(x)&&x!=='openrouter/free');
  const prioritized=[/qwen.*:free$/i,/kimi.*:free$/i,/moonshot.*:free$/i,/deepseek.*:free$/i];
  for(const re of prioritized){const match=matching.find(x=>re.test(x));if(match)return match;}
  return matching[0]||'openrouter/free';
}

export function isSensitiveText(q){
  return /(?:\b(?:api[_ -]?key|password|secret|token|private[_ -]?key|seed phrase|mnemonic|otp|pin)\b|\b\d{8,19}\b|\b(?:Rp|IDR|USD)\s*[\d.,]{4,}|\b(?:rekening|no rek|nomor kartu|mutasi bank|nomor rekening|salary individual|gaji pegawai|invoice asli)\b)/i.test(q);
}

export function calculateBreakEven(fixedCost,price,unitVariableCost){
  if(![fixedCost,price,unitVariableCost].every(Number.isFinite) || fixedCost<0 || price<=0 || unitVariableCost<0 || price<=unitVariableCost)
    return null;
  const contribution=price-unitVariableCost;
  const units=Math.ceil(fixedCost/contribution);
  if(!Number.isSafeInteger(units))return null;
  return {contribution,units,revenue:units*price,contributionMarginPct:100*contribution/price};
}
export function calculateGrossMargin(revenue,cogs){
  if(![revenue,cogs].every(Number.isFinite)||revenue<=0||cogs<0)return null;
  return {grossProfit:revenue-cogs,marginPct:100*(revenue-cogs)/revenue};
}

export function createGateway({ provider, dailyLimit = 5 } = {}) {
  if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 0) throw new TypeError('Invalid limit');
  let day = '', used = 0;
  return async function dispatch(request, clock = () => new Date()) {
    const reject = (code) => ({ ok: false, code });
    if (!request || typeof request !== 'object') return reject('INVALID_REQUEST');
    const { text, role, modelIds = [] } = request;
    if (role !== 'reviewer') return reject('FORBIDDEN');
    if (typeof text !== 'string' || !text.trim() || text.length > 1000) return reject('INVALID_INPUT');
    const input = text.trim();
    // Demo-only authorization: caller-provided role is not identity or real authentication.
    // Heuristic screening is incomplete; never submit private or production data.
    if (isSensitiveText(input)) return reject('SENSITIVE_INPUT');
    if (input.startsWith('/')) {
      const [cmd, ...raw] = input.split(/\s+/);
      if (!['/bep', '/margin'].includes(cmd)) return reject('UNSUPPORTED_TOOL');
      const count = cmd === '/bep' ? 3 : 2;
      if (raw.length !== count || !raw.every(x => /^\d+(?:\.\d{1,4})?$/.test(x))) return reject('INVALID_TOOL_INPUT');
      const args = raw.map(Number);
      if (!args.every(x => Number.isFinite(x) && x <= 1e9)) return reject('INVALID_TOOL_INPUT');
      const result = cmd === '/bep' ? calculateBreakEven(...args) : calculateGrossMargin(...args);
      return result ? { ok: true, mode: 'deterministic-read-only', result } : reject('INVALID_TOOL_INPUT');
    }
    if (typeof provider !== 'function') return reject('PROVIDER_UNAVAILABLE');
    if (!Array.isArray(modelIds) || !modelIds.every(x => typeof x === 'string')) return reject('INVALID_MODELS');
    const available = modelIds.filter(isFreeId);
    if (!available.length) return reject('NO_ELIGIBLE_MODEL');
    const model = chooseFreeModel(available);
    if (!available.includes(model)) return reject('NO_ELIGIBLE_MODEL');
    const current = clock().toISOString().slice(0, 10);
    if (day !== current) { day = current; used = 0; }
    if (used >= dailyLimit) return reject('QUOTA_EXHAUSTED');
    used += 1;
    try {
      const result = await provider({ model, prompt: input });
      if (typeof result !== 'string' || !result.trim()) return reject('INVALID_PROVIDER_RESPONSE');
      return { ok: true, mode: 'injected-provider', model, result: result.slice(0, 3000) };
    } catch { return reject('PROVIDER_FAILURE'); }
  };
}
