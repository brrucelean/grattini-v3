// Lo stesso calcolo alimenta l'anteprima e l'addebito del duello.
export function attackTerms(card, fury, elite, theftMultiplier = 1) {
  const heavy = ["damageNail", "killNail", "damage"].includes(card.effect);
  return {
    stealsMoney: ["stealMoney","steal"].includes(card.effect),
    baseSteps: (heavy ? 2 : 1) + fury + Number(elite),
    stealVal: Math.round(((card.value || 15) + fury * 10) * theftMultiplier),
  };
}
export function lineFor(card, {fury, elite, theftMultiplier, shield, armor, immune, firstShield}) {
  if (card.category === 'DIFESA') return 'Scudo +' + shield;
  if (card.category === 'DENARO') return fury ? 'Cura sospesa' : 'Vita +' + Math.round((card.value || 20)*.35);
  const a = attackTerms(card,fury,elite,theftMultiplier);
  if (a.stealsMoney) return 'Furto fino a €' + a.stealVal;
  if (immune || firstShield) return 'Colpo protetto';
  return 'Unghia −' + Math.max(0,a.baseSteps - Number(!!armor));
}
