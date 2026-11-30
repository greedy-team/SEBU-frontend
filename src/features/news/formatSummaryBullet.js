// 기존에 저장된 기사에서 쓰인 종결형만 바꿔 인용문과 본문 표현을 보존한다.
const endings = new Map([
  ["있다", "있음"],
  ["없다", "없음"],
  ["중이다", "중임"],
  ["다룬다", "다룸"],
  ["했다", "했음"],
  ["보였다", "보였음"],
  ["한다", "함"],
  ["필요하다", "필요함"],
]);

export function formatSummaryBullet(sentence) {
  const text = sentence.trimEnd().replace(/\.$/, "");
  for (const [ending, replacement] of endings) {
    if (text.endsWith(ending)) return text.slice(0, -ending.length) + replacement;
  }
  return sentence;
}
