export const SYMBOLS = ["🍋","🍒","🔔","💎","7️⃣","⭐"];
export const stops = [1190,1620,2110];
export const latch = .82;
// La coppia rimborsa il giro. I premi comprendono la puntata.
export const spinCost = 1;
export const prizes = { superjackpot:50, jackpot:12, small:spinCost, lose:0 };
export function spinResult(reels) {
  const [a,b,c]=reels;
  const type = a===b && b===c ? (a==="7️⃣" ? "superjackpot" : "jackpot")
    : a===b || b===c || a===c ? "small" : "lose";
  return {reels,type,prize:prizes[type]};
}
// Il nastro scende di giri interi, più lo scarto fino al simbolo estratto.
export function reelStrip(from,to,i,spinning) {
  const n=SYMBOLS.length, end=SYMBOLS.indexOf(to);
  const steps=spinning ? (2+i)*n+(SYMBOLS.indexOf(from)-end+n)%n : 0;
  return Array.from({length:steps+3},(_,k)=>SYMBOLS[(end+k+n-1)%n]);
}
