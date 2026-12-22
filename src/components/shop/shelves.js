// Se l'ultima pagina conterrebbe un solo prodotto, sposta anche il
// penultimo. L'ordine e il numero di pagine restano invariati.
export function shelfPage(stock, size, requested) {
  const capacity = Math.max(1, size);
  const pages = Math.max(1, Math.ceil(stock.length / capacity));
  const index = Math.max(0, Math.min(requested, pages - 1));
  const balance = pages > 1 && capacity > 2 && stock.length % capacity === 1;
  const boundary = n => n * capacity - (balance && n === pages - 1 ? 1 : 0);
  return { pages, index, shown: stock.slice(boundary(index), boundary(index + 1)) };
}

export function displayStock({ cards, vipCards, grattatori, consumabili, vipItems }) {
  // La stessa offerta può arrivare sia dal quartiere che dalla tessera VIP.
  const tickets = [...new Map([...cards, ...vipCards].map(c=>[c.card.id, c])).values()];
  const tools = [...grattatori, ...vipItems.filter(e=>e.isGrattatore)];
  const goods = [...consumabili, ...vipItems.filter(e=>!e.isGrattatore)];
  // Otto posti. Se un reparto è piccolo lascia i propri posti all'altro.
  const toolSize = Math.min(tools.length, Math.max(4, 8 - goods.length));
  const goodsSize = Math.min(goods.length, 8 - toolSize);
  return { tickets, tools, goods, toolSize, goodsSize };
}
