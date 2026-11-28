/**
 * PokeAPI no incluye los movimientos Gigamax: solo existen como datos curados.
 * El backend los adjunta a cada forma para que el cliente no mantenga el
 * catálogo y el contrato de la API sea la única fuente.
 */
import { currentLanguage, localizedNameOr } from "./i18n";

export interface GmaxMove {
  name: string;
  type: string;
  effect: string;
  /** Rillaboom, Cinderace e Inteleon siempre tienen 160 de potencia. */
  fixedPower?: boolean;
}

interface GmaxMoveRecord extends GmaxMove {
  /** Nombre exacto de la forma en PokeAPI, por ejemplo "charizard-gmax". */
  formSlug: string;
}

/**
 * Datos en inglés de los movimientos G-Max. PokéAPI no los publica y el
 * diccionario de nombres localizados tampoco los incluye todavía: se usan como
 * último recurso de `localizedNameOr` hasta que el diccionario los incorpore.
 */
const GMAX_MOVE_EN: Record<
  string,
  { slug: string; name: string; effect: string }
> = {
  "venusaur-gmax": {
    slug: "g-max-vine-lash",
    name: "G-Max Vine Lash",
    effect: "Damages opponents that are not Grass-type for 4 turns.",
  },
  "charizard-gmax": {
    slug: "g-max-wildfire",
    name: "G-Max Wildfire",
    effect: "Damages opponents that are not Fire-type for 4 turns.",
  },
  "blastoise-gmax": {
    slug: "g-max-cannonade",
    name: "G-Max Cannonade",
    effect: "Damages opponents that are not Water-type for 4 turns.",
  },
  "butterfree-gmax": {
    slug: "g-max-venom-shake",
    name: "G-Max Venom Shake",
    effect: "Poisons, puts to sleep or paralyzes all opponents.",
  },
  "pikachu-gmax": {
    slug: "g-max-volt-crash",
    name: "G-Max Volt Crash",
    effect: "Paralyzes all opponents.",
  },
  "meowth-gmax": {
    slug: "g-max-gold-rush",
    name: "G-Max Gold Rush",
    effect: "Scatters coins and confuses all opponents.",
  },
  "machamp-gmax": {
    slug: "g-max-chi-strike",
    name: "G-Max Chi Strike",
    effect:
      "Raises the critical-hit rate of the user and its allies by 1 stage.",
  },
  "gengar-gmax": {
    slug: "g-max-terror",
    name: "G-Max Terror",
    effect: "Prevents opponents from switching out.",
  },
  "kingler-gmax": {
    slug: "g-max-foam-burst",
    name: "G-Max Foam Burst",
    effect: "Lowers the Speed of all opponents by 2 stages.",
  },
  "lapras-gmax": {
    slug: "g-max-resonance",
    name: "G-Max Resonance",
    effect: "Reduces physical and special damage for 5 turns (Aurora Veil).",
  },
  "eevee-gmax": {
    slug: "g-max-cuddle",
    name: "G-Max Cuddle",
    effect: "Makes all opponents of the opposite gender fall in love.",
  },
  "snorlax-gmax": {
    slug: "g-max-replenish",
    name: "G-Max Replenish",
    effect: "50% chance to restore consumed berries.",
  },
  "garbodor-gmax": {
    slug: "g-max-malodor",
    name: "G-Max Malodor",
    effect: "Poisons all opponents.",
  },
  "melmetal-gmax": {
    slug: "g-max-meltdown",
    name: "G-Max Meltdown",
    effect: "Prevents opponents from using the same move twice in a row.",
  },
  "rillaboom-gmax": {
    slug: "g-max-drum-solo",
    name: "G-Max Drum Solo",
    effect: "Ignores the target's Ability. Fixed power of 160.",
  },
  "cinderace-gmax": {
    slug: "g-max-fireball",
    name: "G-Max Fireball",
    effect: "Ignores the target's Ability. Fixed power of 160.",
  },
  "inteleon-gmax": {
    slug: "g-max-hydrosnipe",
    name: "G-Max Hydrosnipe",
    effect: "Ignores the target's Ability. Fixed power of 160.",
  },
  "corviknight-gmax": {
    slug: "g-max-wind-rage",
    name: "G-Max Wind Rage",
    effect: "Removes screens, hazards and terrain from the opponent's side.",
  },
  "orbeetle-gmax": {
    slug: "g-max-gravitas",
    name: "G-Max Gravitas",
    effect: "Intensifies gravity for 5 turns.",
  },
  "drednaw-gmax": {
    slug: "g-max-stonesurge",
    name: "G-Max Stonesurge",
    effect: "Sets Stealth Rock on the opponent's side.",
  },
  "coalossal-gmax": {
    slug: "g-max-volcalith",
    name: "G-Max Volcalith",
    effect: "Damages opponents that are not Rock-type for 4 turns.",
  },
  "flapple-gmax": {
    slug: "g-max-tartness",
    name: "G-Max Tartness",
    effect: "Lowers the evasion of all opponents by 1 stage.",
  },
  "appletun-gmax": {
    slug: "g-max-sweetness",
    name: "G-Max Sweetness",
    effect: "Heals the team's status conditions.",
  },
  "sandaconda-gmax": {
    slug: "g-max-sandblast",
    name: "G-Max Sandblast",
    effect: "Traps the target in a sand trap for 4 or 5 turns.",
  },
  "toxtricity-amped-gmax": {
    slug: "g-max-stun-shock",
    name: "G-Max Stun Shock",
    effect: "Poisons or paralyzes all opponents.",
  },
  "toxtricity-low-key-gmax": {
    slug: "g-max-stun-shock",
    name: "G-Max Stun Shock",
    effect: "Poisons or paralyzes all opponents.",
  },
  "centiskorch-gmax": {
    slug: "g-max-centiferno",
    name: "G-Max Centiferno",
    effect: "Traps the target in a fire spin for 4 or 5 turns.",
  },
  "hatterene-gmax": {
    slug: "g-max-magic-dust",
    name: "G-Max Magic Dust",
    effect: "Confuses all opponents.",
  },
  "grimmsnarl-gmax": {
    slug: "g-max-snooze",
    name: "G-Max Snooze",
    effect: "50% chance the target falls asleep at the end of the next turn.",
  },
  "alcremie-gmax": {
    slug: "g-max-finale",
    name: "G-Max Finale",
    effect: "Restores 1/6 of max HP to the user and its allies.",
  },
  "copperajah-gmax": {
    slug: "g-max-steelsurge",
    name: "G-Max Steelsurge",
    effect: "Scatters steel spikes on the opponent's side.",
  },
  "duraludon-gmax": {
    slug: "g-max-depletion",
    name: "G-Max Depletion",
    effect: "Reduces by 2 the PP of the opponent's last used move.",
  },
  "urshifu-single-strike-gmax": {
    slug: "g-max-one-blow",
    name: "G-Max One Blow",
    effect: "Hits even if the target is protected.",
  },
  "urshifu-rapid-strike-gmax": {
    slug: "g-max-rapid-flow",
    name: "G-Max Rapid Flow",
    effect: "Hits even if the target is protected.",
  },
};

export const GMAX_MOVES: GmaxMoveRecord[] = [
  {
    formSlug: "venusaur-gmax",
    name: "Gigalianas",
    type: "grass",
    effect:
      "Inflige daño durante 4 turnos a los rivales que no sean de tipo Planta.",
  },
  {
    formSlug: "charizard-gmax",
    name: "Gigallamarada",
    type: "fire",
    effect:
      "Inflige daño durante 4 turnos a los rivales que no sean de tipo Fuego.",
  },
  {
    formSlug: "blastoise-gmax",
    name: "Gigacañonazo",
    type: "water",
    effect:
      "Inflige daño durante 4 turnos a los rivales que no sean de tipo Agua.",
  },
  {
    formSlug: "butterfree-gmax",
    name: "Gigaestupor",
    type: "bug",
    effect: "Envenena, duerme o paraliza a todos los rivales.",
  },
  {
    formSlug: "pikachu-gmax",
    name: "Gigatronada",
    type: "electric",
    effect: "Paraliza a todos los rivales.",
  },
  {
    formSlug: "meowth-gmax",
    name: "Gigamonedas",
    type: "normal",
    effect: "Esparce monedas y confunde a todos los rivales.",
  },
  {
    formSlug: "machamp-gmax",
    name: "Gigapuñición",
    type: "fighting",
    effect:
      "Sube 1 nivel la probabilidad de golpe crítico del usuario y sus aliados.",
  },
  {
    formSlug: "gengar-gmax",
    name: "Gigaaparición",
    type: "ghost",
    effect: "Impide que los rivales sean reemplazados.",
  },
  {
    formSlug: "kingler-gmax",
    name: "Gigaespuma",
    type: "water",
    effect: "Baja 2 niveles la Velocidad de todos los rivales.",
  },
  {
    formSlug: "lapras-gmax",
    name: "Gigamelodía",
    type: "ice",
    effect:
      "Reduce el daño físico y especial durante 5 turnos (Velo Aurora).",
  },
  {
    formSlug: "eevee-gmax",
    name: "Gigaternura",
    type: "normal",
    effect: "Enamora a todos los rivales del sexo opuesto.",
  },
  {
    formSlug: "snorlax-gmax",
    name: "Gigarreciclaje",
    type: "normal",
    effect: "50 % de probabilidad de restaurar las bayas consumidas.",
  },
  {
    formSlug: "garbodor-gmax",
    name: "Gigapestilencia",
    type: "poison",
    effect: "Envenena a todos los rivales.",
  },
  {
    formSlug: "melmetal-gmax",
    name: "Gigafundido",
    type: "steel",
    effect:
      "Impide que los rivales usen el mismo movimiento dos veces seguidas.",
  },
  {
    formSlug: "rillaboom-gmax",
    name: "Gigarredoble",
    type: "grass",
    effect: "Ignora las habilidades del objetivo. Potencia fija de 160.",
    fixedPower: true,
  },
  {
    formSlug: "cinderace-gmax",
    name: "Gigaesfera Ígnea",
    type: "fire",
    effect: "Ignora las habilidades del objetivo. Potencia fija de 160.",
    fixedPower: true,
  },
  {
    formSlug: "inteleon-gmax",
    name: "Gigadisparo",
    type: "water",
    effect: "Ignora las habilidades del objetivo. Potencia fija de 160.",
    fixedPower: true,
  },
  {
    formSlug: "corviknight-gmax",
    name: "Gigahuracán",
    type: "flying",
    effect: "Elimina pantallas, trampas y campos del lado rival.",
  },
  {
    formSlug: "orbeetle-gmax",
    name: "Gigabóveda",
    type: "psychic",
    effect: "Intensifica la gravedad durante 5 turnos.",
  },
  {
    formSlug: "drednaw-gmax",
    name: "Gigatrampa Rocas",
    type: "water",
    effect: "Coloca Trampa Rocas en el campo rival.",
  },
  {
    formSlug: "coalossal-gmax",
    name: "Gigarroca Ígnea",
    type: "rock",
    effect:
      "Inflige daño durante 4 turnos a los rivales que no sean de tipo Roca.",
  },
  {
    formSlug: "flapple-gmax",
    name: "Gigacorrosión",
    type: "grass",
    effect: "Baja 1 nivel la Evasión de todos los rivales.",
  },
  {
    formSlug: "appletun-gmax",
    name: "Giganéctar",
    type: "grass",
    effect: "Cura los problemas de estado del equipo.",
  },
  {
    formSlug: "sandaconda-gmax",
    name: "Gigapolvareda",
    type: "ground",
    effect:
      "Atrapa al objetivo en una trampa de arena durante 4 o 5 turnos.",
  },
  {
    formSlug: "toxtricity-amped-gmax",
    name: "Gigadescarga",
    type: "electric",
    effect: "Envenena o paraliza a todos los rivales.",
  },
  {
    formSlug: "toxtricity-low-key-gmax",
    name: "Gigadescarga",
    type: "electric",
    effect: "Envenena o paraliza a todos los rivales.",
  },
  {
    formSlug: "centiskorch-gmax",
    name: "Gigacienfuegos",
    type: "fire",
    effect: "Atrapa al objetivo en un giro fuego durante 4 o 5 turnos.",
  },
  {
    formSlug: "hatterene-gmax",
    name: "Gigacastigo",
    type: "fairy",
    effect: "Confunde a todos los rivales.",
  },
  {
    formSlug: "grimmsnarl-gmax",
    name: "Gigasopor",
    type: "dark",
    effect:
      "50 % de probabilidad de que el objetivo se duerma al final del siguiente turno.",
  },
  {
    formSlug: "alcremie-gmax",
    name: "Gigacolofón",
    type: "fairy",
    effect: "Cura 1/6 de los PS máximos al usuario y sus aliados.",
  },
  {
    formSlug: "copperajah-gmax",
    name: "Gigatrampa Acero",
    type: "steel",
    effect: "Esparce púas de acero en el campo rival.",
  },
  {
    formSlug: "duraludon-gmax",
    name: "Gigadesgaste",
    type: "dragon",
    effect: "Resta 2 PP al último movimiento usado por el rival.",
  },
  {
    formSlug: "urshifu-single-strike-gmax",
    name: "Gigagolpe Brusco",
    type: "dark",
    effect: "Golpea incluso si el objetivo se protege.",
  },
  {
    formSlug: "urshifu-rapid-strike-gmax",
    name: "Gigagolpe Fluido",
    type: "water",
    effect: "Golpea incluso si el objetivo se protege.",
  },
];

const GMAX_MOVE_BY_FORM = new Map(
  GMAX_MOVES.map((move) => [move.formSlug, move])
);

/**
 * Devuelve solo los datos que consume el cliente: el slug interno de la forma
 * no forma parte del contrato de la API.
 */
export function gmaxMoveFor(formName: string): GmaxMove | undefined {
  const record = GMAX_MOVE_BY_FORM.get(formName.trim().toLowerCase());
  if (!record) return undefined;

  const english = GMAX_MOVE_EN[record.formSlug];
  const name =
    currentLanguage() === "en" && english
      ? localizedNameOr("move", english.slug, english.name)
      : record.name;

  return {
    name,
    type: record.type,
    effect:
      currentLanguage() === "en" && english ? english.effect : record.effect,
    ...(record.fixedPower ? { fixedPower: true } : {}),
  };
}
