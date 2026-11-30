import { getMoveInfo } from "../utils/moves";
import { POKEMON_TYPES, getBadgeBgColor } from "../utils/pokemon";
import Popover from "./Popover";
import MoveDetails from "./MoveDetails";

interface Props {
  /** Nombre en español que envía el backend. */
  name: string;
  /** Slug inglés de PokéAPI (campo aditivo). Tiene prioridad en la búsqueda. */
  slug?: string;
}

/** Chip de movimiento con ficha técnica resumida en el popover. */
export default function MoveChip({ name, slug }: Props) {
  const move = getMoveInfo(slug ?? name);
  const typeEntry = move
    ? Object.entries(POKEMON_TYPES).find(([, info]) => info.es === move[1])
    : undefined;
  const typeKey = typeEntry?.[0];
  const typeColor = typeKey ? getBadgeBgColor(typeKey) : undefined;

  const chipClassName = `rounded-lg px-2.5 py-1 text-[11px] font-extrabold capitalize transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-1 motion-reduce:transition-none ${
    typeColor
      ? "border border-transparent text-white"
      : "border border-slate-200 bg-slate-100 text-ink-700"
  }`;
  const chipStyle = typeColor
    ? {
        backgroundColor: typeColor,
        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.22), 0 1px 2px rgba(15,23,42,0.12)",
        textShadow: "0 1px 1px rgba(15,23,42,0.35)",
      }
    : undefined;

  return (
    <Popover
      width={320}
      chipClassName={chipClassName}
      chipStyle={chipStyle}
      popover={<MoveDetails name={name} slug={slug} />}
    >
      {name}
    </Popover>
  );
}
