// Both search UIs use the original text for matching and only this copy for analytics.
window.CodeWikiSearchPrivacy = Object.freeze({
  cleanQuery(text, limit = 300) {
    if (text.length > 2048) return '[가림]';
    const value = text.trim().replace(/\s+/g, ' ');
    // Mask before truncation so a cut-off credential can't leak its prefix.
    if (/(?:비밀번호|비번|패스워드|토큰|(?:password|passwd|pwd|pw|secret(?:[_ -]?key)?|token|api[_ -]?key|authorization|bearer)["']?[ :=]|-----BEGIN .*PRIVATE KEY)/i.test(value)) return '[가림]';
    const masked = value
      .replace(/\S+@\S+/g, '[가림]')
      .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, '[가림]')
      .replace(/\b(?:\d{6}[- ]?[1-8]\d{6}|(?:\+?82[-. ]?|0)\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4})\b/g, '[가림]')
      .replace(/(?:(?:eyJ|sk-|sb_secret_|gh[pousr]_)[\w.-]{12,}|[\w-]{32,})/gi, '[가림]');
    return Array.from(masked).slice(0, limit).join('');
  }
});
