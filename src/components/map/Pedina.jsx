import { memo } from "react";
import { TOKENS } from "../../data/tokens.js";
import { Asset } from "../Asset.jsx";

export const Pedina = memo(function Pedina({ id="ottone", size=28 }) {
  const name = "Pedina: " + (TOKENS[id]?.name || "Gettone");
  return <Asset id={"pedina-"+id} size={size} alt={name} style={{flexShrink:0}}/>;
});
