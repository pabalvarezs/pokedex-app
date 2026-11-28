/**
 * Catálogo de variantes y formas Pokémon.
 *
 * La pertenencia de una forma a una especie NO se decide aquí: la entrega
 * PokeAPI en `pokemon-species.varieties`. Este módulo clasifica esas
 * variedades, les añade metadatos curados y construye la familia que consume
 * la ficha individual.
 *
 * Para añadir una categoría basta con registrarla en `VARIANT_CATEGORIES`.
 * Para añadir una variante nueva no hay que tocar el frontend: si PokéAPI la
 * publica dentro de `varieties`, aparecerá automáticamente.
 */
import { currentLanguage, localizedNameOr, msg } from "./i18n";
import { gmaxVariantLabel } from "./gmaxLabels";

/**
 * Traducciones temporalmente locales de los textos propios del catálogo de
 * variantes. La clave es el texto español canónico, igual que en `i18n.msg`:
 * en español se devuelve la clave tal cual y en inglés se usa esta tabla antes
 * de caer en las traducciones genéricas ya existentes.
 */
const EN_VARIANT_MESSAGES: Record<string, string> = {
  "Forma original relacionada con": "Original form related to",
  "Pokémon paradoja": "Paradox Pokémon",
  // --- Categorías ---
  "Formas regionales": "Regional forms",
  Megaevoluciones: "Mega Evolutions",
  "Formas primigenias": "Primal forms",
  Gigamax: "Gigantamax",
  "Formas de combate": "Battle forms",
  "Variantes estéticas": "Cosmetic variants",
  "Atuendos y accesorios": "Attires and accessories",
  "Variantes de género": "Gender variants",
  "Formas alternativas": "Alternative forms",
  "Formas totémicas": "Totem forms",
  "Variantes especiales": "Special variants",
  "Formas no jugables": "Non-playable forms",
  Regional: "Regional",
  Mega: "Mega",
  Primigenia: "Primal",
  Combate: "Battle",
  Estética: "Cosmetic",
  Atuendo: "Attire",
  Género: "Gender",
  Alternativa: "Alternative",
  Totem: "Totem",
  Especial: "Special",
  "No jugable": "Non-playable",
  "Variante adaptada al ecosistema de una región concreta; puede cambiar tipo, estadísticas y habilidades.":
    "Variant adapted to the ecosystem of a specific region; it may change type, stats and abilities.",
  "Transformación temporal durante el combate gracias a la Megaenergía.":
    "Temporary transformation during battle powered by Mega Energy.",
  "Regresión primigenia que despierta el poder latente de un Pokémon legendario.":
    "Primal regression that awakens the latent power of a Legendary Pokémon.",
  "Forma Gigamax: el Pokémon crece y obtiene un movimiento G-Max exclusivo.":
    "Gigantamax form: the Pokémon grows and gains an exclusive G-Max move.",
  "Forma que se activa bajo una condición de combate y es reversible.":
    "Form activated by a battle condition and reversible.",
  "Cambio de apariencia sin alterar las características de combate.":
    "Appearance change without altering battle stats.",
  "Atuendo, gorra o accesorio especial que no altera las características.":
    "Attire, cap or special accessory that does not alter stats.",
  "Variante asociada al sexo del Pokémon, con apariencia diferenciada.":
    "Variant associated with the Pokémon's gender, with a distinct appearance.",
  "Forma alternativa permanente propia de la especie.":
    "Permanent alternative form unique to the species.",
  "Forma de mayor tamaño usada por Pokémon totémicos; no está pensada para el jugador.":
    "Larger form used by Totem Pokémon; not intended for the player.",
  "Presentación especial registrada para esta especie.":
    "Special presentation recorded for this species.",
  "Forma que solo aparece en la historia o como jefe; no se puede obtener.":
    "Form that only appears in the story or as a boss; it cannot be obtained.",
  "Forma nativa de la región": "Native form of the region",
  "Requiere Megaenergía y la Megapiedra correspondiente":
    "Requires Mega Energy and the corresponding Mega Stone",
  "Requiere el objeto legendario correspondiente":
    "Requires the corresponding Legendary item",
  "Requiere el Factor Gigamax": "Requires the Gigantamax Factor",
  "Se activa durante el combate": "Activated during battle",
  "Rasgo visual al capturar": "Visual trait when caught",
  "Distribución especial o evento": "Special distribution or event",
  "Según el sexo del Pokémon": "Depending on the Pokémon's gender",
  "Cambio de forma permanente": "Permanent form change",
  "Encuentro de jefe totémico": "Totem boss encounter",
  "Solo aparece en la historia": "Only appears in the story",

  // --- Condiciones ---
  "Evento de Pokémon Rubí Omega y Zafiro Alfa":
    "Pokémon Omega Ruby and Alpha Sapphire event",
  "Evento de Pokémon Sol y Luna": "Pokémon Sun and Moon event",
  "Evento especial": "Special event",
  "Factor Gigamax en combate": "Gigantamax Factor in battle",
  "Equipar la Espada Oxidada": "Hold the Rusted Sword",
  "Equipar el Escudo Oxidado": "Hold the Rusted Shield",
  "Forma regional de Galar": "Regional form of Galar",
  "Forma regional de Paldea": "Regional form of Paldea",
  "Forma regional de": "Regional form of",
  "Habilidad Modo Daruma con menos del 50% de PS":
    "Daruma Mode Ability with less than 50% HP",
  "Equipar el Prisma Azul": "Hold the Blue Orb",
  "Equipar el Prisma Rojo": "Hold the Red Orb",
  "Historia de Pokémon Espada y Escudo": "Pokémon Sword and Shield story",
  "Fotodestrucción Apocalíptica con Ultranecrostal Z":
    "Apocalyptic Photon Destruction with Ultranecrozium Z",
  "Fusionarse con Solgaleo": "Fuse with Solgaleo",
  "Fusionarse con Lunala": "Fuse with Lunala",
  "Cambio Táctico al usar un ataque": "Stance Change when using an attack",
  "Usar Canto Arcaico": "Use Ancient Song",
  "Habilidad Banco con PS por encima del 25%":
    "Schooling Ability with HP above 25%",
  "Al romperse el disfraz": "When the disguise breaks",
  "Habilidad Pájaro del Mar tras Surf o Buceo":
    "Gulp Missile Ability after Surf or Dive",
  "Al romperse la cabeza de hielo": "When the ice head breaks",
  "Habilidad Mutapetito al final del turno":
    "Hunger Switch Ability at the end of the turn",
  "Habilidad Cambio Heroico al cambiar de forma":
    "Zero to Hero Ability when changing form",
  "Habilidad Fuerte Afecto tras debilitar a un rival":
    "Battle Bond Ability after knocking out an opponent",
  "Habilidad Fuerte Afecto": "Battle Bond Ability",
  "Reconstituirse con el Cubo Zygarde": "Reassemble with the Zygarde Cube",
  "Habilidad Agrupamiento con menos de la mitad de PS":
    "Power Construct Ability with less than half of HP",
  "Cambiar de forma en el meteorito": "Change form at the meteorite",
  "Usar el electrodoméstico correspondiente": "Use the corresponding appliance",
  "Usar el Cristal Adamante": "Use the Adamant Crystal",
  "Usar el Cristal Lustroso": "Use the Lustrous Globe",
  "Usar el Orbe Gris": "Use the Grey Orb",
  "Usar la Flor Gracidea": "Use the Gracidea Flower",
  "Usar el Espejo Veraz": "Use the Reveal Glass",
  "Fusionarse con Zekrom": "Fuse with Zekrom",
  "Fusionarse con Reshiram": "Fuse with Reshiram",
  "Aprender Sable Místico": "Learn Secret Sword",
  "Usar el Frasco Prisionero": "Use the Prison Bottle",
  "Usar néctar amarillo": "Use yellow nectar",
  "Usar néctar rosa": "Use pink nectar",
  "Usar néctar morado": "Use purple nectar",
  "Unirse con Glastrier": "Bond with Glastrier",
  "Unirse con Spectrier": "Bond with Spectrier",
  "Naturaleza al evolucionar": "Nature when evolving",
  "Entrenar en la Torre de las Aguas": "Train at the Tower of Waters",
  "Evolucionar de noche en Pokémon Sol/Ultra Sol":
    "Evolve at night in Pokémon Sun/Ultra Sun",
  "Evolucionar con Rocío Crepuscular": "Evolve with Twilight Dew",
  "Forma de desplazamiento": "Travel form",
  "Equipar la Máscara Manantial": "Hold the Wellspring Mask",
  "Equipar la Máscara Hoguera": "Hold the Hearthflame Mask",
  "Equipar la Máscara Cimiento": "Hold the Cornerstone Mask",
  Teracristalización: "Terastallization",
  "Teracristalización estelar": "Stellar Terastallization",
  "Encuentro especial en El Tesoro Oculto del Área Cero":
    "Special encounter in The Hidden Treasure of Area Zero",
  "Forma errante": "Roaming form",
  "Evento o Pokémon HOME": "Event or Pokémon HOME",
  "Forma no distribuida": "Undistributed form",
  "Evento de la película El secreto de la selva":
    "The Secret of the Jungle movie event",
  "Probabilidad al evolucionar": "Chance when evolving",
  "Color de plumaje al capturar": "Plumage color when caught",
  "Forma salvaje": "Wild form",
  "Tamaño al capturar": "Size when caught",
  "Según el lugar de evolución": "Depending on the evolution location",

  // --- Descripciones de variantes ---
  "Pikachu con un traje de cosplay que puede adoptar distintos disfraces para concursos.":
    "Pikachu wearing a cosplay suit that can take on different costumes for contests.",
  "Pikachu disfrazado de estrella de rock para los concursos de Hoenn.":
    "Pikachu dressed as a rock star for the Hoenn contests.",
  "Pikachu con un elegante atuendo de concurso.":
    "Pikachu with an elegant contest outfit.",
  "Pikachu con un atuendo de estrella del pop.": "Pikachu with a pop star outfit.",
  "Pikachu con toga y birrete de doctorado.":
    "Pikachu with a graduation gown and mortarboard.",
  "Pikachu luchador con máscara de lucha libre.":
    "Pikachu wrestler wearing a lucha libre mask.",
  "Pikachu con la gorra clásica de la región de Kanto.":
    "Pikachu with the classic cap from the Kanto region.",
  "Pikachu con la gorra de la región de Hoenn.":
    "Pikachu with the cap from the Hoenn region.",
  "Pikachu con la gorra de la región de Sinnoh.":
    "Pikachu with the cap from the Sinnoh region.",
  "Pikachu con la gorra de la región de Teselia.":
    "Pikachu with the cap from the Unova region.",
  "Pikachu con la gorra de la región de Kalos.":
    "Pikachu with the cap from the Kalos region.",
  "Pikachu con la gorra de la región de Alola.":
    "Pikachu with the cap from the Alola region.",
  "Pikachu con la gorra de la serie Pokémon: Let's Go.":
    "Pikachu with the cap from the Pokémon: Let's Go series.",
  "Pikachu con la gorra conmemorativa del Mundial Pokémon.":
    "Pikachu with the commemorative Pokémon World Championships cap.",
  "Pikachu inicial de Pokémon: Let's Go, Pikachu! que no evoluciona y te acompaña.":
    "Partner Pikachu from Pokémon: Let's Go, Pikachu! that does not evolve and accompanies you.",
  "Eevee inicial de Pokémon: Let's Go, Eevee! que no evoluciona y te acompaña.":
    "Partner Eevee from Pokémon: Let's Go, Eevee! that does not evolve and accompanies you.",
  "Forma Gigamax de Pikachu. Gana un movimiento G-Max exclusivo mientras dura la transformación.":
    "Gigantamax form of Pikachu. Gains an exclusive G-Max move while the transformation lasts.",
  "Forma coronada que despierta con la Espada Oxidada; gana el tipo Acero y aumenta su poder.":
    "Crowned form awakened with the Rusted Sword; gains the Steel type and increased power.",
  "Forma coronada que despierta con el Escudo Oxidado; refuerza su defensa y gana el tipo Acero.":
    "Crowned form awakened with the Rusted Shield; boosts its defense and gains the Steel type.",
  "Variante regional de Galar, de tipo Lucha/Volador y con un estilo más ofensivo.":
    "Galarian regional variant, Fighting/Flying-type with a more offensive style.",
  "Variante regional de Galar, de tipo Psíquico/Volador y con un estilo más ofensivo.":
    "Galarian regional variant, Psychic/Flying-type with a more offensive style.",
  "Variante regional de Galar, de tipo Siniestro/Volador y con un estilo más ofensivo.":
    "Galarian regional variant, Dark/Flying-type with a more offensive style.",
  "Variante regional de Paldea de tipo Lucha.":
    "Paldean regional variant of Fighting type.",
  "Variante regional de Paldea de tipo Lucha/Fuego.":
    "Paldean regional variant of Fighting/Fire type.",
  "Variante regional de Paldea de tipo Lucha/Agua.":
    "Paldean regional variant of Fighting/Water type.",
  "Variante regional de Galar de tipo Hielo, con el modo daruma como habilidad oculta.":
    "Galarian regional variant of Ice type, with Daruma Mode as its hidden Ability.",
  "Modo daruma de Darmanitan de Galar, de tipo Hielo/Fuego y más ofensivo.":
    "Daruma Mode of Galarian Darmanitan, Ice/Fire-type and more offensive.",
  "Regresión primigenia de Kyogre; incrementa su poder y mantiene el tipo Agua.":
    "Primal regression of Kyogre; increases its power and keeps the Water type.",
  "Regresión primigenia de Groudon; añade el tipo Fuego y aumenta su poder.":
    "Primal regression of Groudon; adds the Fire type and increases its power.",
  "Forma de jefe que Eternatus adopta solo en la historia de Pokémon Espada y Escudo. No se puede obtener.":
    "Boss form that Eternatus takes only in the Pokémon Sword and Shield story. It cannot be obtained.",
  "Ultraexplosión de Necrozma; gana el tipo Dragón y la habilidad Fuerza Cerebral.":
    "Necrozma's Ultra Burst; gains the Dragon type and the Brain Power Ability.",
  "Fusión de Necrozma con Solgaleo; gana el tipo Acero y cambia su distribución de estadísticas.":
    "Fusion of Necrozma with Solgaleo; gains the Steel type and changes its stat distribution.",
  "Fusión de Necrozma con Lunala; gana el tipo Fantasma y cambia su distribución de estadísticas.":
    "Fusion of Necrozma with Lunala; gains the Ghost type and changes its stat distribution.",
  "Forma ofensiva de Aegislash; gana Ataque y Ataque Especial a costa de sus defensas.":
    "Offensive form of Aegislash; gains Attack and Special Attack at the cost of its defenses.",
  "Modo daruma de Darmanitan, de tipo Fuego/Psíquico y con estadísticas más defensivas.":
    "Daruma Mode of Darmanitan, Fire/Psychic-type with more defensive stats.",
  "Forma danza de Meloetta; cambia a tipo Normal/Lucha y prioriza el ataque físico.":
    "Dance form of Meloetta; changes to Normal/Fighting type and favors physical attack.",
  "Forma banco de Wishiwashi; aumenta todas sus estadísticas ofensivas y defensivas.":
    "School form of Wishiwashi; boosts all its offensive and defensive stats.",
  "Forma descubierta de Mimikyu tras romperse el disfraz; queda vulnerable a los ataques.":
    "Busted form of Mimikyu after its disguise breaks; becomes vulnerable to attacks.",
  "Cramorant con un pez en el pico tras usar Surf o Buceo; cambia su forma de ataque.":
    "Cramorant with a fish in its beak after using Surf or Dive; changes its attack form.",
  "Cramorant con una presa demasiado grande en el pico; cambia su forma de ataque.":
    "Cramorant with prey too large for its beak; changes its attack form.",
  "Eiscue pierde la cabeza de hielo y gana Velocidad a costa de su Defensa.":
    "Eiscue loses its ice head and gains Speed at the cost of its Defense.",
  "Modo voraz de Morpeko; cambia a tipo Siniestro y altera su movimiento exclusivo.":
    "Hangry Mode of Morpeko; changes to Dark type and alters its exclusive move.",
  "Forma héroe de Palafin; aumenta notablemente su Ataque y Velocidad.":
    "Hero form of Palafin; greatly increases its Attack and Speed.",
  "Metamorfosis afectiva de Greninja; aumenta Ataque, Ataque Especial y Velocidad.":
    "Battle Bond transformation of Greninja; increases Attack, Special Attack and Speed.",
  "Forma vinculada a la habilidad Fuerte Afecto; se transforma al debilitar a un rival.":
    "Form linked to the Battle Bond Ability; transforms after knocking out an opponent.",
  "Forma al 10% de Zygarde; más rápida y ofensiva que la forma al 50%.":
    "10% form of Zygarde; faster and more offensive than the 50% form.",
  "Zygarde al 10% que pasa a forma completa cuando sus PS bajan de la mitad.":
    "10% Zygarde that changes to its Complete Forme when its HP drops below half.",
  "Zygarde al 50% que pasa a forma completa cuando sus PS bajan de la mitad.":
    "50% Zygarde that changes to its Complete Forme when its HP drops below half.",
  "Forma completa de Zygarde; aumenta su PS y su poder defensivo.":
    "Complete Forme of Zygarde; increases its HP and defensive power.",
  "Forma de Deoxys centrada en el ataque; muy ofensiva y frágil.":
    "Attack-focused form of Deoxys; very offensive and frail.",
  "Forma de Deoxys centrada en la defensa; resistente y lenta.":
    "Defense-focused form of Deoxys; resilient and slow.",
  "Forma de Deoxys centrada en la velocidad.": "Speed-focused form of Deoxys.",
  "Rotom dentro de un horno; cambia a tipo Fuego/Eléctrico.":
    "Rotom inside an oven; changes to Fire/Electric type.",
  "Rotom dentro de una lavadora; cambia a tipo Agua/Eléctrico.":
    "Rotom inside a washing machine; changes to Water/Electric type.",
  "Rotom dentro de un frigorífico; cambia a tipo Hielo/Eléctrico.":
    "Rotom inside a refrigerator; changes to Ice/Electric type.",
  "Rotom dentro de un ventilador; cambia a tipo Volador/Eléctrico.":
    "Rotom inside a fan; changes to Flying/Electric type.",
  "Rotom dentro de un cortacésped; cambia a tipo Planta/Eléctrico.":
    "Rotom inside a lawn mower; changes to Grass/Electric type.",
  "Forma origen de Dialga; refuerza su Ataque Especial y cambia su silueta.":
    "Origin form of Dialga; boosts its Special Attack and changes its silhouette.",
  "Forma origen de Palkia; refuerza su Ataque Especial y cambia su silueta.":
    "Origin form of Palkia; boosts its Special Attack and changes its silhouette.",
  "Forma origen de Giratina; prioriza la velocidad y el ataque especial.":
    "Origin form of Giratina; favors speed and special attack.",
  "Forma cielo de Shaymin; gana el tipo Volador y estadísticas ofensivas.":
    "Sky form of Shaymin; gains the Flying type and offensive stats.",
  "Forma tótem de Tornadus; cambia su distribución de estadísticas.":
    "Therian form of Tornadus; changes its stat distribution.",
  "Forma tótem de Thundurus; cambia su distribución de estadísticas.":
    "Therian form of Thundurus; changes its stat distribution.",
  "Forma tótem de Landorus; cambia su distribución de estadísticas.":
    "Therian form of Landorus; changes its stat distribution.",
  "Forma tótem de Enamorus; cambia su distribución de estadísticas.":
    "Therian form of Enamorus; changes its stat distribution.",
  "Fusión de Kyurem con Zekrom; gana el tipo Dragón/Eléctrico y más ataque.":
    "Fusion of Kyurem with Zekrom; gains the Dragon/Electric type and more Attack.",
  "Fusión de Kyurem con Reshiram; gana el tipo Dragón/Fuego y más ataque especial.":
    "Fusion of Kyurem with Reshiram; gains the Dragon/Fire type and more Special Attack.",
  "Forma resoluta de Keldeo; cambia su apariencia y refuerza su poder.":
    "Resolute form of Keldeo; changes its appearance and boosts its power.",
  "Forma desatada de Hoopa; gana el tipo Siniestro y estadísticas ofensivas.":
    "Unbound form of Hoopa; gains the Dark type and offensive stats.",
  "Oricorio con néctar amarillo; cambia a tipo Eléctrico.":
    "Oricorio with yellow nectar; changes to Electric type.",
  "Oricorio con néctar rosa; cambia a tipo Psíquico.":
    "Oricorio with pink nectar; changes to Psychic type.",
  "Oricorio con néctar morado; cambia a tipo Fantasma.":
    "Oricorio with purple nectar; changes to Ghost type.",
  "Calyrex unido a Glastrier; gana el tipo Psíquico/Hielo y más ataque.":
    "Calyrex united with Glastrier; gains the Psychic/Ice type and more Attack.",
  "Calyrex unido a Spectrier; gana el tipo Psíquico/Fantasma y más ataque especial.":
    "Calyrex united with Spectrier; gains the Psychic/Ghost type and more Special Attack.",
  "Forma grave de Toxtricity; cambia su apariencia y algunos movimientos.":
    "Low Key form of Toxtricity; changes its appearance and some moves.",
  "Forma fluida de Urshifu; prioriza la velocidad y el estilo de combate rápido.":
    "Rapid Strike form of Urshifu; favors speed and a fast fighting style.",
  "Forma nocturna de Lycanroc; más defensiva y con un estilo distinto.":
    "Night form of Lycanroc; more defensive with a different style.",
  "Forma crepuscular de Lycanroc; mezcla ataque y velocidad.":
    "Dusk form of Lycanroc; mixes attack and speed.",
  "Modo de desplazamiento limitado de Koraidon; no puede correr ni planear.":
    "Limited build of Koraidon; it cannot run or glide.",
  "Modo de carrera de Koraidon.": "Sprinting build of Koraidon.",
  "Modo acuático de Koraidon.": "Aquatic build of Koraidon.",
  "Modo de planeo de Koraidon.": "Gliding build of Koraidon.",
  "Modo de bajo consumo de Miraidon; reduce su movilidad.":
    "Low Power Mode of Miraidon; reduces its mobility.",
  "Modo de conducción de Miraidon.": "Drive Mode of Miraidon.",
  "Modo acuático de Miraidon.": "Aquatic Mode of Miraidon.",
  "Modo de planeo de Miraidon.": "Glide Mode of Miraidon.",
  "Ogerpon con la Máscara Manantial; cambia a tipo Planta/Agua.":
    "Ogerpon with the Wellspring Mask; changes to Grass/Water type.",
  "Ogerpon con la Máscara Hoguera; cambia a tipo Planta/Fuego.":
    "Ogerpon with the Hearthflame Mask; changes to Grass/Fire type.",
  "Ogerpon con la Máscara Cimiento; cambia a tipo Planta/Roca.":
    "Ogerpon with the Cornerstone Mask; changes to Grass/Rock type.",
  "Forma teracristalizada de Terapagos; concentra la energía del teracristal.":
    "Terastallized form of Terapagos; concentrates the energy of the Terastal crystal.",
  "Forma estelar de Terapagos; alcanza su máximo poder durante el combate.":
    "Stellar form of Terapagos; reaches its maximum power during battle.",
  "Forma única de Ursaluna capturable en la historia de El Tesoro Oculto del Área Cero.":
    "Unique form of Ursaluna catchable in The Hidden Treasure of Area Zero story.",
  "Forma errante de Gimmighoul; se mueve por el mundo y guarda monedas.":
    "Roaming form of Gimmighoul; wanders the world and hoards coins.",
  "Forma original de Magearna; cambia solo su apariencia y su color.":
    "Original form of Magearna; only its appearance and color change.",
  "Forma eterna de Floette; solo aparece en la historia y nunca se distribuyó oficialmente.":
    "Eternal form of Floette; only appears in the story and was never officially distributed.",
  "Zarude con una capa especial, protagonista de la película El secreto de la selva.":
    "Zarude with a special cape, star of the movie The Secret of the Jungle.",
  "Maushold formado por tres individuos; variante permanente de la especie.":
    "Maushold made up of three individuals; permanent variant of the species.",
  "Dudunsparce de tres segmentos; variante poco común de la especie.":
    "Three-segment Dudunsparce; uncommon variant of the species.",
  "Squawkabilly con plumaje azul; variante estética permanente.":
    "Squawkabilly with blue plumage; permanent cosmetic variant.",
  "Squawkabilly con plumaje amarillo; variante estética permanente.":
    "Squawkabilly with yellow plumage; permanent cosmetic variant.",
  "Squawkabilly con plumaje blanco; variante estética permanente.":
    "Squawkabilly with white plumage; permanent cosmetic variant.",
  "Basculin de raya azul; variante permanente con otra habilidad.":
    "Blue Striped Basculin; permanent variant with a different Ability.",
  "Basculin de raya blanca; variante permanente que puede evolucionar a Basculegion.":
    "White Striped Basculin; permanent variant that can evolve into Basculegion.",
  "Pumpkaboo de tamaño pequeño; cambia su distribución de PS.":
    "Small Pumpkaboo; changes its HP distribution.",
  "Pumpkaboo de tamaño grande; cambia su distribución de PS.":
    "Large Pumpkaboo; changes its HP distribution.",
  "Pumpkaboo de tamaño enorme; cambia su distribución de PS.":
    "Super Pumpkaboo; changes its HP distribution.",
  "Gourgeist de tamaño pequeño; cambia su distribución de PS.":
    "Small Gourgeist; changes its HP distribution.",
  "Gourgeist de tamaño grande; cambia su distribución de PS.":
    "Large Gourgeist; changes its HP distribution.",
  "Gourgeist de tamaño enorme; cambia su distribución de PS.":
    "Super Gourgeist; changes its HP distribution.",
  "Wormadam con tronco de arena; cambia a tipo Bicho/Tierra.":
    "Wormadam with a sand cloak; changes to Bug/Ground type.",
  "Wormadam con tronco de basura; cambia a tipo Bicho/Acero.":
    "Wormadam with a trash cloak; changes to Bug/Steel type.",
  "Indeedee hembra; cambia su distribución de estadísticas y algunos movimientos.":
    "Female Indeedee; changes its stat distribution and some moves.",
  "Meowstic hembra; cambia su distribución de estadísticas y algunos movimientos.":
    "Female Meowstic; changes its stat distribution and some moves.",
  "Basculegion hembra; cambia su distribución de estadísticas.":
    "Female Basculegion; changes its stat distribution.",
  "Oinkologne hembra; cambia su distribución de estadísticas.":
    "Female Oinkologne; changes its stat distribution.",

  // --- Piezas de nombres generados ---
  de: "from",
  "hembra": "female",
  "macho": "male",
  "(totem)": "(Totem)",
  "meteorito": "meteor",

  // --- Nombres curados de variantes ---
  "Pikachu con gorra original": "Pikachu with Original Cap",
  "Pikachu con gorra de Hoenn": "Pikachu with Hoenn Cap",
  "Pikachu con gorra de Sinnoh": "Pikachu with Sinnoh Cap",
  "Pikachu con gorra de Teselia": "Pikachu with Unova Cap",
  "Pikachu con gorra de Kalos": "Pikachu with Kalos Cap",
  "Pikachu con gorra de Alola": "Pikachu with Alola Cap",
  "Pikachu con gorra de compañero": "Pikachu with Partner Cap",
  "Pikachu con gorra del Mundial": "Pikachu with World Cap",
  "Pikachu de compañero": "Partner Pikachu",
  "Eevee de compañero": "Partner Eevee",
  "Gigamax Pikachu": "Gigantamax Pikachu",
  "Zacian coronado": "Crowned Zacian",
  "Zamazenta coronado": "Crowned Zamazenta",
  "Zapdos de Galar": "Galarian Zapdos",
  "Articuno de Galar": "Galarian Articuno",
  "Moltres de Galar": "Galarian Moltres",
  "Tauros de Paldea (raza combatiente)": "Paldean Tauros (Combat Breed)",
  "Tauros de Paldea (raza ardiente)": "Paldean Tauros (Blaze Breed)",
  "Tauros de Paldea (raza acuática)": "Paldean Tauros (Aqua Breed)",
  "Darmanitan de Galar": "Galarian Darmanitan",
  "Darmanitan de Galar daruma": "Galarian Darmanitan Daruma Mode",
  "Kyogre primigenio": "Primal Kyogre",
  "Groudon primigenio": "Primal Groudon",
  "Ultra-Necrozma": "Ultra Necrozma",
  "Necrozma melena crepuscular": "Dusk Mane Necrozma",
  "Necrozma alas del alba": "Dawn Wings Necrozma",
  "Aegislash filo": "Blade Aegislash",
  "Darmanitan daruma": "Darmanitan Daruma Mode",
  "Meloetta danza": "Pirouette Meloetta",
  "Wishiwashi banco": "School Wishiwashi",
  "Mimikyu descubierto": "Busted Mimikyu",
  "Cramorant engullendo": "Gulping Cramorant",
  "Cramorant atragantado": "Gorging Cramorant",
  "Eiscue sin hielo": "Noice Face Eiscue",
  "Morpeko voraz": "Hangry Morpeko",
  "Palafin héroe": "Hero Palafin",
  "Greninja Ash": "Ash Greninja",
  "Greninja vínculo batalla": "Battle Bond Greninja",
  "Zygarde 10% (agrupamiento)": "Zygarde 10% (Power Construct)",
  "Zygarde 50% (agrupamiento)": "Zygarde 50% (Power Construct)",
  "Zygarde completo": "Zygarde Complete Forme",
  "Deoxys ataque": "Attack Deoxys",
  "Deoxys defensa": "Defense Deoxys",
  "Deoxys velocidad": "Speed Deoxys",
  "Rotom calor": "Heat Rotom",
  "Rotom lavado": "Wash Rotom",
  "Rotom frío": "Frost Rotom",
  "Rotom ventilador": "Fan Rotom",
  "Rotom cortacésped": "Mow Rotom",
  "Dialga origen": "Origin Dialga",
  "Palkia origen": "Origin Palkia",
  "Giratina origen": "Origin Giratina",
  "Shaymin cielo": "Sky Shaymin",
  "Tornadus forma tótem": "Therian Tornadus",
  "Thundurus forma tótem": "Therian Thundurus",
  "Landorus forma tótem": "Therian Landorus",
  "Enamorus forma tótem": "Therian Enamorus",
  "Kyurem negro": "Black Kyurem",
  "Kyurem blanco": "White Kyurem",
  "Keldeo resoluto": "Resolute Keldeo",
  "Hoopa desatado": "Unbound Hoopa",
  "Oricorio pompón": "Pom-Pom Oricorio",
  "Oricorio Plumé": "Pa'u Oricorio",
  "Oricorio Sensu": "Sensu Oricorio",
  "Calyrex jinete glacial": "Ice Rider Calyrex",
  "Calyrex jinete espectral": "Shadow Rider Calyrex",
  "Toxtricity grave": "Low Key Toxtricity",
  "Urshifu fluida": "Rapid Strike Urshifu",
  "Lycanroc nocturno": "Midnight Lycanroc",
  "Lycanroc crepuscular": "Dusk Lycanroc",
  "Koraidon modo limitado": "Koraidon Limited Build",
  "Koraidon modo carrera": "Koraidon Sprinting Build",
  "Koraidon modo acuático": "Koraidon Aquatic Build",
  "Koraidon modo planeo": "Koraidon Gliding Build",
  "Miraidon modo bajo consumo": "Miraidon Low Power Mode",
  "Miraidon modo conducción": "Miraidon Drive Mode",
  "Miraidon modo acuático": "Miraidon Aquatic Mode",
  "Miraidon modo planeo": "Miraidon Glide Mode",
  "Ogerpon máscara manantial": "Wellspring Mask Ogerpon",
  "Ogerpon máscara hoguera": "Hearthflame Mask Ogerpon",
  "Ogerpon máscara cimiento": "Cornerstone Mask Ogerpon",
  "Terapagos teracristal": "Terastal Terapagos",
  "Terapagos estelar": "Stellar Terapagos",
  "Ursaluna luna carmesí": "Bloodmoon Ursaluna",
  "Gimmighoul errante": "Roaming Gimmighoul",
  "Magearna original": "Original Magearna",
  "Floette eterna": "Eternal Floette",
  "Zarude papá": "Dada Zarude",
  "Maushold familia de tres": "Family of Three Maushold",
  "Dudunsparce tres segmentos": "Three-Segment Dudunsparce",
  "Squawkabilly plumaje azul": "Blue Plumage Squawkabilly",
  "Squawkabilly plumaje amarillo": "Yellow Plumage Squawkabilly",
  "Squawkabilly plumaje blanco": "White Plumage Squawkabilly",
  "Basculin raya azul": "Blue Striped Basculin",
  "Basculin raya blanca": "White Striped Basculin",
  "Pumpkaboo pequeño": "Small Pumpkaboo",
  "Pumpkaboo grande": "Large Pumpkaboo",
  "Pumpkaboo enorme": "Super Pumpkaboo",
  "Gourgeist pequeño": "Small Gourgeist",
  "Gourgeist grande": "Large Gourgeist",
  "Gourgeist enorme": "Super Gourgeist",
  "Wormadam tronco arena": "Sandy Cloak Wormadam",
  "Wormadam tronco basura": "Trash Cloak Wormadam",
  "Indeedee hembra": "Female Indeedee",
  "Meowstic hembra": "Female Meowstic",
  "Basculegion hembra": "Female Basculegion",
  "Oinkologne hembra": "Female Oinkologne",
  "Raticate de Alola (totem)": "Alolan Raticate (Totem)",
  "Marowak (totem)": "Marowak (Totem)",
  "Mimikyu (totem)": "Mimikyu (Totem)",
  "Mimikyu descubierto (totem)": "Busted Mimikyu (Totem)",

  // --- Pokémon paradoja ---
  Colmilargo: "Great Tusk",
  Colagrito: "Scream Tail",
  Furioseta: "Brute Bonnet",
  Melenaleteo: "Flutter Mane",
  Reptalada: "Slither Wing",
  Pelarena: "Sandy Shocks",
  Bramaluna: "Roaring Moon",
  Ferrodada: "Iron Treads",
  Ferrosaco: "Iron Bundle",
  Ferropalmas: "Iron Hands",
  Ferrocuello: "Iron Jugulis",
  "Ferropúas": "Iron Thorns",
  "Ferropaladín": "Iron Valiant",
  Ondulagua: "Walking Wake",
  Flamariete: "Raging Bolt",
  Electrofuria: "Gouging Fire",
  Ferroverdor: "Iron Leaves",
  Ferrotesta: "Iron Crown",
  Ferromole: "Iron Boulder",
  Ferrofilo: "Iron Blade",
  "Pokémon paradoja del pasado relacionado con Donphan.":
    "Past paradox Pokémon related to Donphan.",
  "Pokémon paradoja del pasado relacionado con Jigglypuff.":
    "Past paradox Pokémon related to Jigglypuff.",
  "Pokémon paradoja del pasado relacionado con Amoonguss.":
    "Past paradox Pokémon related to Amoonguss.",
  "Pokémon paradoja del pasado relacionado con Misdreavus.":
    "Past paradox Pokémon related to Misdreavus.",
  "Pokémon paradoja del pasado relacionado con Volcarona.":
    "Past paradox Pokémon related to Volcarona.",
  "Pokémon paradoja del pasado relacionado con Magneton.":
    "Past paradox Pokémon related to Magneton.",
  "Pokémon paradoja del pasado relacionado con Salamence.":
    "Past paradox Pokémon related to Salamence.",
  "Pokémon paradoja del futuro relacionado con Donphan.":
    "Future paradox Pokémon related to Donphan.",
  "Pokémon paradoja del futuro relacionado con Delibird.":
    "Future paradox Pokémon related to Delibird.",
  "Pokémon paradoja del futuro relacionado con Hariyama.":
    "Future paradox Pokémon related to Hariyama.",
  "Pokémon paradoja del futuro relacionado con Hydreigon.":
    "Future paradox Pokémon related to Hydreigon.",
  "Pokémon paradoja del futuro relacionado con Tyranitar.":
    "Future paradox Pokémon related to Tyranitar.",
  "Pokémon paradoja del futuro relacionado con Gardevoir/Gallade.":
    "Future paradox Pokémon related to Gardevoir/Gallade.",
  "Pokémon paradoja del pasado; guarda similitudes con Cyclizar.":
    "Past paradox Pokémon; shares similarities with Cyclizar.",
  "Pokémon paradoja del futuro; guarda similitudes con Cyclizar.":
    "Future paradox Pokémon; shares similarities with Cyclizar.",
  "Pokémon paradoja del pasado relacionado con Suicune.":
    "Past paradox Pokémon related to Suicune.",
  "Pokémon paradoja del pasado relacionado con Entei.":
    "Past paradox Pokémon related to Entei.",
  "Pokémon paradoja del pasado relacionado con Raikou.":
    "Past paradox Pokémon related to Raikou.",
  "Pokémon paradoja del futuro relacionado con Virizion.":
    "Future paradox Pokémon related to Virizion.",
  "Pokémon paradoja del futuro relacionado con Metagross.":
    "Future paradox Pokémon related to Metagross.",
  "Pokémon paradoja del futuro relacionado con Rotom.":
    "Future paradox Pokémon related to Rotom.",
  "Pokémon paradoja del futuro relacionado con Weavile.":
    "Future paradox Pokémon related to Weavile.",
  "Pokémon paradoja.": "Paradox Pokémon.",
};

function t(spanish: string): string {
  if (currentLanguage() === "es") return spanish;
  return EN_VARIANT_MESSAGES[spanish] ?? msg(spanish);
}

export type VariantTone =
  | "teal"
  | "violet"
  | "indigo"
  | "rose"
  | "amber"
  | "sky"
  | "fuchsia"
  | "emerald"
  | "slate"
  | "orange"
  | "stone";

export type VariantSection = "variants" | "mega" | "dynamax";
export type VariantPermanence = "permanent" | "temporary" | "battle";
export type VariantAffects = "appearance" | "stats" | "both";
export type VariantAvailability = "playable" | "event" | "npc" | "unavailable";
export type VariantKind = "record" | "state";

export type VariantCategoryKey =
  | "regional"
  | "mega"
  | "primal"
  | "gmax"
  | "battle"
  | "cosmetic"
  | "attire"
  | "gender"
  | "alt-form"
  | "totem"
  | "special"
  | "non-playable";

export interface VariantCategoryDefinition {
  key: VariantCategoryKey;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
  tone: VariantTone;
  /** Sección de la ficha donde se muestra: esta o una ya existente. */
  section: VariantSection;
  /** Orden de presentación dentro de la familia. */
  order: number;
  defaultPermanence: VariantPermanence;
  defaultAffects: VariantAffects;
  defaultAvailability: VariantAvailability;
  defaultCondition?: string;
  /** Ancla de la página de WikiDex que inspira la categoría. */
  wikiSection?: string;
}

export interface VariantCategoryRef {
  key: VariantCategoryKey;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
  tone: VariantTone;
  section: VariantSection;
}

export interface PokemonVariant {
  id: number;
  name: string;
  displayName: string;
  category: VariantCategoryRef;
  description: string;
  condition?: string;
  region?: string;
  permanence: VariantPermanence;
  affects: VariantAffects;
  availability: VariantAvailability;
  kind: VariantKind;
  navigable: boolean;
  order: number;
  isDefault: boolean;
  isCurrent: boolean;
  sprite: string;
  artwork: string;
  types?: string[];
}

export interface PokemonVariantFamily {
  speciesId: number;
  speciesName: string;
  baseId: number;
  baseName: string;
  baseDisplayName: string;
  baseSprite: string;
  baseArtwork: string;
  baseTypes?: string[];
  currentId: number;
  currentName: string;
  currentDisplayName: string;
  currentCategory?: VariantCategoryRef;
  isDefault: boolean;
  total: number;
  variants: PokemonVariant[];
  /** Pokémon paradoja relacionados por lore (no por varieties de PokéAPI). */
  paradoxRelatives?: ParadoxRelative[];
}

/** Entrada mínima de `pokemon-species.varieties`. */
export interface VariantFamilySource {
  name: string;
  url: string;
  isDefault?: boolean;
}

const WIKIDEX = "https://www.wikidex.net/wiki/Lista_de_Pok%C3%A9mon_con_diferentes_formas";

/**
 * Registro central de categorías. El orden de este arreglo alimenta el orden
 * de los chips y de las tarjetas. Añadir una categoría aquí es suficiente
 * para que el backend la entregue y el frontend la pinte.
 */
export const VARIANT_CATEGORIES: VariantCategoryDefinition[] = [
  {
    key: "regional",
    label: "Formas regionales",
    shortLabel: "Regional",
    description:
      "Variante adaptada al ecosistema de una región concreta; puede cambiar tipo, estadísticas y habilidades.",
    emoji: "🗺️",
    tone: "teal",
    section: "variants",
    order: 10,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Forma nativa de la región",
    wikiSection: "Formas_regionales",
  },
  {
    key: "mega",
    label: "Megaevoluciones",
    shortLabel: "Mega",
    description:
      "Transformación temporal durante el combate gracias a la Megaenergía.",
    emoji: "💥",
    tone: "violet",
    section: "mega",
    order: 20,
    defaultPermanence: "temporary",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Requiere Megaenergía y la Megapiedra correspondiente",
    wikiSection: "Megaevolución",
  },
  {
    key: "primal",
    label: "Formas primigenias",
    shortLabel: "Primigenia",
    description:
      "Regresión primigenia que despierta el poder latente de un Pokémon legendario.",
    emoji: "🌊",
    tone: "indigo",
    section: "variants",
    order: 30,
    defaultPermanence: "temporary",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Requiere el objeto legendario correspondiente",
    wikiSection: "Kyogre_y_Groudon",
  },
  {
    key: "gmax",
    label: "Gigamax",
    shortLabel: "Gigamax",
    description:
      "Forma Gigamax: el Pokémon crece y obtiene un movimiento G-Max exclusivo.",
    emoji: "🌋",
    tone: "rose",
    section: "dynamax",
    order: 40,
    defaultPermanence: "temporary",
    defaultAffects: "appearance",
    defaultAvailability: "playable",
    defaultCondition: "Requiere el Factor Gigamax",
    wikiSection: "Fenómeno_Gigamax",
  },
  {
    key: "battle",
    label: "Formas de combate",
    shortLabel: "Combate",
    description:
      "Forma que se activa bajo una condición de combate y es reversible.",
    emoji: "⚔️",
    tone: "amber",
    section: "variants",
    order: 50,
    defaultPermanence: "battle",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Se activa durante el combate",
    wikiSection: "Pokémon_que_cambian_de_forma_en_combate",
  },
  {
    key: "cosmetic",
    label: "Variantes estéticas",
    shortLabel: "Estética",
    description:
      "Cambio de apariencia sin alterar las características de combate.",
    emoji: "🎨",
    tone: "sky",
    section: "variants",
    order: 60,
    defaultPermanence: "permanent",
    defaultAffects: "appearance",
    defaultAvailability: "playable",
    defaultCondition: "Rasgo visual al capturar",
    wikiSection: "Forma_distinta_permanente",
  },
  {
    key: "attire",
    label: "Atuendos y accesorios",
    shortLabel: "Atuendo",
    description:
      "Atuendo, gorra o accesorio especial que no altera las características.",
    emoji: "🎩",
    tone: "fuchsia",
    section: "variants",
    order: 70,
    defaultPermanence: "permanent",
    defaultAffects: "appearance",
    defaultAvailability: "event",
    defaultCondition: "Distribución especial o evento",
    wikiSection: "Pikachu_2",
  },
  {
    key: "gender",
    label: "Variantes de género",
    shortLabel: "Género",
    description:
      "Variante asociada al sexo del Pokémon, con apariencia diferenciada.",
    emoji: "♂♀",
    tone: "emerald",
    section: "variants",
    order: 80,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Según el sexo del Pokémon",
    wikiSection: "Diferencias_de_sexo",
  },
  {
    key: "alt-form",
    label: "Formas alternativas",
    shortLabel: "Alternativa",
    description: "Forma alternativa permanente propia de la especie.",
    emoji: "🔀",
    tone: "slate",
    section: "variants",
    order: 90,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "playable",
    defaultCondition: "Cambio de forma permanente",
    wikiSection: "Pokémon_que_cambian_de_forma_fuera_de_combate",
  },
  {
    key: "totem",
    label: "Formas totémicas",
    shortLabel: "Totem",
    description:
      "Forma de mayor tamaño usada por Pokémon totémicos; no está pensada para el jugador.",
    emoji: "🗿",
    tone: "stone",
    section: "variants",
    order: 100,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "npc",
    defaultCondition: "Encuentro de jefe totémico",
    wikiSection: "Forma_distinta_no_jugable",
  },
  {
    key: "special",
    label: "Variantes especiales",
    shortLabel: "Especial",
    description: "Presentación especial registrada para esta especie.",
    emoji: "✨",
    tone: "orange",
    section: "variants",
    order: 110,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "event",
    wikiSection: "Forma_distinta_permanente",
  },
  {
    key: "non-playable",
    label: "Formas no jugables",
    shortLabel: "No jugable",
    description:
      "Forma que solo aparece en la historia o como jefe; no se puede obtener.",
    emoji: "🚫",
    tone: "stone",
    section: "variants",
    order: 120,
    defaultPermanence: "permanent",
    defaultAffects: "both",
    defaultAvailability: "npc",
    defaultCondition: "Solo aparece en la historia",
    wikiSection: "Forma_distinta_no_jugable",
  },
];

const CATEGORY_BY_KEY = new Map(
  VARIANT_CATEGORIES.map((category) => [category.key, category])
);

export function getVariantCategory(
  key: VariantCategoryKey
): VariantCategoryDefinition {
  const category = CATEGORY_BY_KEY.get(key) ?? CATEGORY_BY_KEY.get("alt-form")!;
  if (currentLanguage() === "es") return category;
  return {
    ...category,
    label: t(category.label),
    shortLabel: t(category.shortLabel),
    description: t(category.description),
    ...(category.defaultCondition
      ? { defaultCondition: t(category.defaultCondition) }
      : {}),
  };
}

export function variantCategoryRef(
  key: VariantCategoryKey
): VariantCategoryRef {
  const category = getVariantCategory(key);
  return {
    key: category.key,
    label: category.label,
    shortLabel: category.shortLabel,
    description: category.description,
    emoji: category.emoji,
    tone: category.tone,
    section: category.section,
  };
}

interface VariantMetadata {
  category?: VariantCategoryKey;
  displayName?: string;
  description?: string;
  condition?: string;
  region?: string;
  permanence?: VariantPermanence;
  affects?: VariantAffects;
  availability?: VariantAvailability;
  order?: number;
}

const REGION_LABEL: Record<string, string> = {
  alola: "Alola",
  galar: "Galar",
  hisui: "Hisui",
  paldea: "Paldea",
};

const BASE_DISPLAY_NAMES: Record<string, string> = {
  "mr-mime": "Mr. Mime",
  "mime-jr": "Mime Jr.",
  farfetchd: "Farfetch'd",
  sirfetchd: "Sirfetch'd",
  "ho-oh": "Ho-Oh",
  "porygon-z": "Porygon-Z",
  "type-null": "Type: Null",
  "nidoran-f": "Nidoran ♀",
  "nidoran-m": "Nidoran ♂",
  flabebe: "Flabébé",
};

function prettyName(value: string): string {
  return value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function baseDisplayName(slug: string): string {
  const fallback = BASE_DISPLAY_NAMES[slug] ?? prettyName(slug);
  return currentLanguage() === "en"
    ? localizedNameOr("pokemon", slug, fallback)
    : fallback;
}

function idFromUrl(url?: string): number | undefined {
  if (!url) return undefined;
  const raw = url.split("/").filter(Boolean).pop();
  const id = Number(raw);
  return raw && Number.isInteger(id) && id > 0 ? id : undefined;
}

function detectRegion(slug: string): string | undefined {
  for (const [key, label] of Object.entries(REGION_LABEL)) {
    if (new RegExp(`(^|-)${key}(-|$)`).test(slug)) return label;
  }
  return undefined;
}

const SUFFIX_ES: Record<string, string> = {
  attack: "ataque",
  defense: "defensa",
  speed: "velocidad",
  origin: "origen",
  therian: "forma tótem",
  black: "negro",
  white: "blanco",
  resolute: "resoluto",
  unbound: "desatado",
  sky: "cielo",
  heat: "calor",
  wash: "lavado",
  frost: "frío",
  fan: "ventilador",
  mow: "cortacésped",
  midnight: "nocturno",
  dusk: "crepuscular",
  "low-key": "grave",
  "rapid-strike": "fluida",
  "single-strike": "brusca",
  small: "pequeño",
  large: "grande",
  super: "enorme",
  sandy: "tronco arena",
  trash: "tronco basura",
  "blue-striped": "raya azul",
  "white-striped": "raya blanca",
  red: "rojo",
  orange: "naranja",
  yellow: "amarillo",
  green: "verde",
  blue: "azul",
  indigo: "añil",
  violet: "violeta",
  meteor: "meteorito",
  "blue-plumage": "plumaje azul",
  "yellow-plumage": "plumaje amarillo",
  "white-plumage": "plumaje blanco",
  "family-of-three": "familia de tres",
  "family-of-four": "familia de cuatro",
  "three-segment": "tres segmentos",
  ice: "glacial",
  shadow: "espectral",
  "pom-pom": "pompón",
  pau: "plumé",
  sensu: "sensu",
  starter: "de compañero",
  dada: "papá",
  original: "original",
  bloodmoon: "luna carmesí",
  roaming: "errante",
  eternal: "eterna",
  female: "hembra",
  male: "macho",
  "10": "10%",
  complete: "completo",
  standard: "",
};

/** Equivalentes en inglés de los sufijos usados en los nombres curados. */
const SUFFIX_EN: Record<string, string> = {
  attack: "attack",
  defense: "defense",
  speed: "speed",
  origin: "origin",
  therian: "therian",
  black: "black",
  white: "white",
  resolute: "resolute",
  unbound: "unbound",
  sky: "sky",
  heat: "heat",
  wash: "wash",
  frost: "frost",
  fan: "fan",
  mow: "mow",
  midnight: "midnight",
  dusk: "dusk",
  "low-key": "low key",
  "rapid-strike": "rapid strike",
  "single-strike": "single strike",
  small: "small",
  large: "large",
  super: "super",
  sandy: "sandy",
  trash: "trash",
  "blue-striped": "blue striped",
  "white-striped": "white striped",
  meteor: "meteor",
  "blue-plumage": "blue plumage",
  "yellow-plumage": "yellow plumage",
  "white-plumage": "white plumage",
  "family-of-three": "family of three",
  "family-of-four": "family of four",
  "three-segment": "three segment",
  ice: "ice",
  shadow: "shadow",
  "pom-pom": "pom-pom",
  sensu: "sensu",
  starter: "starter",
  bloodmoon: "blood moon",
  roaming: "roaming",
  eternal: "eternal",
  female: "female",
  male: "male",
  "10": "10%",
  complete: "complete",
  standard: "",
};

function translateTokens(
  tokens: string[],
  language = currentLanguage()
): string {
  const suffixes = language === "en" ? SUFFIX_EN : SUFFIX_ES;
  return tokens
    .filter(Boolean)
    .map((token) => suffixes[token] ?? token.replace(/-/g, " "))
    .filter(Boolean)
    .join(" ");
}

function displayNameForVariant(
  slug: string,
  speciesName: string,
  category: VariantCategoryKey,
  region: string | undefined,
  override?: VariantMetadata
): string {
  const language = currentLanguage();
  if (override?.displayName) return t(override.displayName);

  const base = baseDisplayName(speciesName);
  const suffix = slug.startsWith(`${speciesName}-`)
    ? slug.slice(speciesName.length + 1)
    : slug;
  const tokens = suffix.split("-").filter(Boolean);
  const regionText = region
    ? language === "en"
      ? `from ${region}`
      : `de ${region}`
    : "";

  if (category === "mega") {
    const megaIndex = tokens.indexOf("mega");
    const before =
      megaIndex > 0 ? translateTokens(tokens.slice(0, megaIndex), language) : "";
    const afterTokens = tokens
      .slice(megaIndex + 1)
      .map((token) => (token.length === 1 ? token.toUpperCase() : token));
    const after = translateTokens(afterTokens, language);
    return ["Mega", base, before, after].filter(Boolean).join(" ");
  }

  if (category === "gmax") {
    const withoutGmax = tokens.filter((token) => token !== "gmax");
    const variantLabel = gmaxVariantLabel(
      `${speciesName}-${withoutGmax.join("-")}`
    );
    const extra = withoutGmax.filter((token) => !REGION_LABEL[token]);
    return [
      t("Gigamax"),
      base,
      regionText,
      variantLabel ?? translateTokens(extra, language),
    ]
      .filter(Boolean)
      .join(" ");
  }

  if (category === "regional") {
    const extra = tokens.filter(
      (token) => !REGION_LABEL[token] && token !== "standard"
    );
    return [base, regionText, translateTokens(extra, language)]
      .filter(Boolean)
      .join(" ");
  }

  if (category === "totem") {
    const extra = tokens.filter(
      (token) => !REGION_LABEL[token] && token !== "totem"
    );
    return `${[base, regionText].filter(Boolean).join(" ")} ${t("(totem)")}${extra.length ? ` ${translateTokens(extra, language)}` : ""}`;
  }

  if (category === "gender") {
    const gender = t(tokens.includes("female") ? "hembra" : "macho");
    const extra = tokens.filter(
      (token) => token !== "female" && token !== "male"
    );
    return [base, gender, translateTokens(extra, language)]
      .filter(Boolean)
      .join(" ");
  }

  if (category === "attire") {
    const extra = tokens.filter((token) => token !== "cap");
    return [base, translateTokens(extra, language)].filter(Boolean).join(" ");
  }

  if (category === "non-playable" && tokens.includes("eternamax")) {
    return t("Eternamax");
  }

  if (tokens.includes("meteor")) {
    const colors = translateTokens(
      tokens.filter((token) => token !== "meteor"),
      language
    );
    return language === "en"
      ? `${colors} Meteor ${base}`.trim()
      : `${base} ${t("meteorito")} ${colors}`.trim();
  }

  return [base, translateTokens(tokens, language)].filter(Boolean).join(" ");
}

/**
 * Etiqueta corta que distingue una Mega dentro de su especie (X, Y, Z,
 * «Macho», «Original», «Curly», …). Se deriva del mismo nombre que usa
 * `variantFamily` para no mantener dos catálogos de nombres.
 */
export function megaVariantLabel(
  slug: string,
  speciesName: string
): string | undefined {
  const displayName = displayNameForVariant(slug, speciesName, "mega", undefined);
  const prefix = `Mega ${baseDisplayName(speciesName)} `;
  const label = displayName.startsWith(prefix) ? displayName.slice(prefix.length) : "";
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : undefined;
}

/**
 * Metadatos curados. Solo se usan para enriquecer la clasificación; la
 * existencia de la variante siempre viene de `varieties`.
 */
const VARIANT_METADATA: Record<string, VariantMetadata> = {
  // --- Pikachu: cosplay, atuendos y gorras ---
  "pikachu-cosplay": {
    displayName: "Pikachu Cosplay",
    description:
      "Pikachu con un traje de cosplay que puede adoptar distintos disfraces para concursos.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 10,
  },
  "pikachu-rock-star": {
    displayName: "Pikachu Rock Star",
    description:
      "Pikachu disfrazado de estrella de rock para los concursos de Hoenn.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 20,
  },
  "pikachu-belle": {
    displayName: "Pikachu Belle",
    description: "Pikachu con un elegante atuendo de concurso.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 30,
  },
  "pikachu-pop-star": {
    displayName: "Pikachu Pop Star",
    description: "Pikachu con un atuendo de estrella del pop.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 40,
  },
  "pikachu-phd": {
    displayName: "Pikachu Ph.D.",
    description: "Pikachu con toga y birrete de doctorado.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 50,
  },
  "pikachu-libre": {
    displayName: "Pikachu Libre",
    description: "Pikachu luchador con máscara de lucha libre.",
    condition: "Evento de Pokémon Rubí Omega y Zafiro Alfa",
    order: 60,
  },
  "pikachu-original-cap": {
    displayName: "Pikachu con gorra original",
    description: "Pikachu con la gorra clásica de la región de Kanto.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 70,
  },
  "pikachu-hoenn-cap": {
    displayName: "Pikachu con gorra de Hoenn",
    description: "Pikachu con la gorra de la región de Hoenn.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 80,
  },
  "pikachu-sinnoh-cap": {
    displayName: "Pikachu con gorra de Sinnoh",
    description: "Pikachu con la gorra de la región de Sinnoh.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 90,
  },
  "pikachu-unova-cap": {
    displayName: "Pikachu con gorra de Teselia",
    description: "Pikachu con la gorra de la región de Teselia.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 100,
  },
  "pikachu-kalos-cap": {
    displayName: "Pikachu con gorra de Kalos",
    description: "Pikachu con la gorra de la región de Kalos.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 110,
  },
  "pikachu-alola-cap": {
    displayName: "Pikachu con gorra de Alola",
    description: "Pikachu con la gorra de la región de Alola.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 120,
  },
  "pikachu-partner-cap": {
    displayName: "Pikachu con gorra de compañero",
    description: "Pikachu con la gorra de la serie Pokémon: Let's Go.",
    condition: "Evento de Pokémon Sol y Luna",
    order: 130,
  },
  "pikachu-world-cap": {
    displayName: "Pikachu con gorra del Mundial",
    description: "Pikachu con la gorra conmemorativa del Mundial Pokémon.",
    condition: "Evento especial",
    order: 140,
  },
  "pikachu-starter": {
    category: "special",
    displayName: "Pikachu de compañero",
    description:
      "Pikachu inicial de Pokémon: Let's Go, Pikachu! que no evoluciona y te acompaña.",
    condition: "Pokémon: Let's Go, Pikachu!",
    affects: "both",
    order: 10,
  },
  "eevee-starter": {
    category: "special",
    displayName: "Eevee de compañero",
    description:
      "Eevee inicial de Pokémon: Let's Go, Eevee! que no evoluciona y te acompaña.",
    condition: "Pokémon: Let's Go, Eevee!",
    affects: "both",
    order: 10,
  },
  "pikachu-gmax": {
    displayName: "Gigamax Pikachu",
    description:
      "Forma Gigamax de Pikachu. Gana un movimiento G-Max exclusivo mientras dura la transformación.",
    condition: "Factor Gigamax en combate",
    order: 10,
  },

  // --- Formas coronadas ---
  "zacian-crowned": {
    displayName: "Zacian coronado",
    description:
      "Forma coronada que despierta con la Espada Oxidada; gana el tipo Acero y aumenta su poder.",
    condition: "Equipar la Espada Oxidada",
    permanence: "permanent",
    order: 10,
  },
  "zamazenta-crowned": {
    displayName: "Zamazenta coronado",
    description:
      "Forma coronada que despierta con el Escudo Oxidado; refuerza su defensa y gana el tipo Acero.",
    condition: "Equipar el Escudo Oxidado",
    permanence: "permanent",
    order: 10,
  },

  // --- Regionales emblemáticas ---
  "zapdos-galar": {
    displayName: "Zapdos de Galar",
    description:
      "Variante regional de Galar, de tipo Lucha/Volador y con un estilo más ofensivo.",
    condition: "Forma regional de Galar",
    order: 10,
  },
  "articuno-galar": {
    displayName: "Articuno de Galar",
    description:
      "Variante regional de Galar, de tipo Psíquico/Volador y con un estilo más ofensivo.",
    condition: "Forma regional de Galar",
    order: 10,
  },
  "moltres-galar": {
    displayName: "Moltres de Galar",
    description:
      "Variante regional de Galar, de tipo Siniestro/Volador y con un estilo más ofensivo.",
    condition: "Forma regional de Galar",
    order: 10,
  },
  "tauros-paldea-combat-breed": {
    displayName: "Tauros de Paldea (raza combatiente)",
    description: "Variante regional de Paldea de tipo Lucha.",
    condition: "Forma regional de Paldea",
    order: 10,
  },
  "tauros-paldea-blaze-breed": {
    displayName: "Tauros de Paldea (raza ardiente)",
    description: "Variante regional de Paldea de tipo Lucha/Fuego.",
    condition: "Forma regional de Paldea",
    order: 20,
  },
  "tauros-paldea-aqua-breed": {
    displayName: "Tauros de Paldea (raza acuática)",
    description: "Variante regional de Paldea de tipo Lucha/Agua.",
    condition: "Forma regional de Paldea",
    order: 30,
  },
  "darmanitan-galar-standard": {
    displayName: "Darmanitan de Galar",
    description:
      "Variante regional de Galar de tipo Hielo, con el modo daruma como habilidad oculta.",
    condition: "Forma regional de Galar",
    order: 10,
  },
  "darmanitan-galar-zen": {
    category: "battle",
    displayName: "Darmanitan de Galar daruma",
    description:
      "Modo daruma de Darmanitan de Galar, de tipo Hielo/Fuego y más ofensivo.",
    condition: "Habilidad Modo Daruma con menos del 50% de PS",
    region: "Galar",
    order: 20,
  },

  // --- Transformaciones legendarias ---
  "kyogre-primal": {
    displayName: "Kyogre primigenio",
    description:
      "Regresión primigenia de Kyogre; incrementa su poder y mantiene el tipo Agua.",
    condition: "Equipar el Prisma Azul",
    order: 10,
  },
  "groudon-primal": {
    displayName: "Groudon primigenio",
    description:
      "Regresión primigenia de Groudon; añade el tipo Fuego y aumenta su poder.",
    condition: "Equipar el Prisma Rojo",
    order: 20,
  },
  "eternatus-eternamax": {
    category: "non-playable",
    displayName: "Eternamax",
    description:
      "Forma de jefe que Eternatus adopta solo en la historia de Pokémon Espada y Escudo. No se puede obtener.",
    condition: "Historia de Pokémon Espada y Escudo",
    availability: "npc",
  },
  "necrozma-ultra": {
    category: "battle",
    displayName: "Ultra-Necrozma",
    description:
      "Ultraexplosión de Necrozma; gana el tipo Dragón y la habilidad Fuerza Cerebral.",
    condition: "Fotodestrucción Apocalíptica con Ultranecrostal Z",
    order: 10,
  },
  "necrozma-dusk": {
    displayName: "Necrozma melena crepuscular",
    description:
      "Fusión de Necrozma con Solgaleo; gana el tipo Acero y cambia su distribución de estadísticas.",
    condition: "Fusionarse con Solgaleo",
    order: 10,
  },
  "necrozma-dawn": {
    displayName: "Necrozma alas del alba",
    description:
      "Fusión de Necrozma con Lunala; gana el tipo Fantasma y cambia su distribución de estadísticas.",
    condition: "Fusionarse con Lunala",
    order: 20,
  },

  // --- Formas de combate ---
  "aegislash-blade": {
    category: "battle",
    displayName: "Aegislash filo",
    description:
      "Forma ofensiva de Aegislash; gana Ataque y Ataque Especial a costa de sus defensas.",
    condition: "Cambio Táctico al usar un ataque",
    order: 10,
  },
  "darmanitan-zen": {
    category: "battle",
    displayName: "Darmanitan daruma",
    description:
      "Modo daruma de Darmanitan, de tipo Fuego/Psíquico y con estadísticas más defensivas.",
    condition: "Habilidad Modo Daruma con menos del 50% de PS",
    order: 10,
  },
  "meloetta-pirouette": {
    category: "battle",
    displayName: "Meloetta danza",
    description:
      "Forma danza de Meloetta; cambia a tipo Normal/Lucha y prioriza el ataque físico.",
    condition: "Usar Canto Arcaico",
    order: 10,
  },
  "wishiwashi-school": {
    category: "battle",
    displayName: "Wishiwashi banco",
    description:
      "Forma banco de Wishiwashi; aumenta todas sus estadísticas ofensivas y defensivas.",
    condition: "Habilidad Banco con PS por encima del 25%",
    order: 10,
  },
  "mimikyu-busted": {
    category: "battle",
    displayName: "Mimikyu descubierto",
    description:
      "Forma descubierta de Mimikyu tras romperse el disfraz; queda vulnerable a los ataques.",
    condition: "Al romperse el disfraz",
    affects: "appearance",
    order: 10,
  },
  "cramorant-gulping": {
    category: "battle",
    displayName: "Cramorant engullendo",
    description:
      "Cramorant con un pez en el pico tras usar Surf o Buceo; cambia su forma de ataque.",
    condition: "Habilidad Pájaro del Mar tras Surf o Buceo",
    affects: "appearance",
    order: 10,
  },
  "cramorant-gorging": {
    category: "battle",
    displayName: "Cramorant atragantado",
    description:
      "Cramorant con una presa demasiado grande en el pico; cambia su forma de ataque.",
    condition: "Habilidad Pájaro del Mar tras Surf o Buceo",
    affects: "appearance",
    order: 20,
  },
  "eiscue-noice": {
    category: "battle",
    displayName: "Eiscue sin hielo",
    description:
      "Eiscue pierde la cabeza de hielo y gana Velocidad a costa de su Defensa.",
    condition: "Al romperse la cabeza de hielo",
    order: 10,
  },
  "morpeko-hangry": {
    category: "battle",
    displayName: "Morpeko voraz",
    description:
      "Modo voraz de Morpeko; cambia a tipo Siniestro y altera su movimiento exclusivo.",
    condition: "Habilidad Mutapetito al final del turno",
    order: 10,
  },
  "palafin-hero": {
    category: "battle",
    displayName: "Palafin héroe",
    description:
      "Forma héroe de Palafin; aumenta notablemente su Ataque y Velocidad.",
    condition: "Habilidad Cambio Heroico al cambiar de forma",
    order: 10,
  },
  "greninja-ash": {
    category: "battle",
    displayName: "Greninja Ash",
    description:
      "Metamorfosis afectiva de Greninja; aumenta Ataque, Ataque Especial y Velocidad.",
    condition: "Habilidad Fuerte Afecto tras debilitar a un rival",
    order: 10,
  },
  "greninja-battle-bond": {
    category: "battle",
    displayName: "Greninja vínculo batalla",
    description:
      "Forma vinculada a la habilidad Fuerte Afecto; se transforma al debilitar a un rival.",
    condition: "Habilidad Fuerte Afecto",
    order: 20,
  },
  "zygarde-10": {
    displayName: "Zygarde 10%",
    description:
      "Forma al 10% de Zygarde; más rápida y ofensiva que la forma al 50%.",
    condition: "Reconstituirse con el Cubo Zygarde",
    order: 10,
  },
  "zygarde-10-power-construct": {
    category: "battle",
    displayName: "Zygarde 10% (agrupamiento)",
    description:
      "Zygarde al 10% que pasa a forma completa cuando sus PS bajan de la mitad.",
    condition: "Habilidad Agrupamiento con menos de la mitad de PS",
    order: 20,
  },
  "zygarde-50-power-construct": {
    category: "battle",
    displayName: "Zygarde 50% (agrupamiento)",
    description:
      "Zygarde al 50% que pasa a forma completa cuando sus PS bajan de la mitad.",
    condition: "Habilidad Agrupamiento con menos de la mitad de PS",
    order: 30,
  },
  "zygarde-complete": {
    category: "battle",
    displayName: "Zygarde completo",
    description:
      "Forma completa de Zygarde; aumenta su PS y su poder defensivo.",
    condition: "Habilidad Agrupamiento con menos de la mitad de PS",
    order: 40,
  },

  // --- Formas alternativas ---
  "deoxys-attack": {
    displayName: "Deoxys ataque",
    description: "Forma de Deoxys centrada en el ataque; muy ofensiva y frágil.",
    condition: "Cambiar de forma en el meteorito",
    order: 10,
  },
  "deoxys-defense": {
    displayName: "Deoxys defensa",
    description: "Forma de Deoxys centrada en la defensa; resistente y lenta.",
    condition: "Cambiar de forma en el meteorito",
    order: 20,
  },
  "deoxys-speed": {
    displayName: "Deoxys velocidad",
    description: "Forma de Deoxys centrada en la velocidad.",
    condition: "Cambiar de forma en el meteorito",
    order: 30,
  },
  "rotom-heat": {
    displayName: "Rotom calor",
    description: "Rotom dentro de un horno; cambia a tipo Fuego/Eléctrico.",
    condition: "Usar el electrodoméstico correspondiente",
    order: 10,
  },
  "rotom-wash": {
    displayName: "Rotom lavado",
    description: "Rotom dentro de una lavadora; cambia a tipo Agua/Eléctrico.",
    condition: "Usar el electrodoméstico correspondiente",
    order: 20,
  },
  "rotom-frost": {
    displayName: "Rotom frío",
    description: "Rotom dentro de un frigorífico; cambia a tipo Hielo/Eléctrico.",
    condition: "Usar el electrodoméstico correspondiente",
    order: 30,
  },
  "rotom-fan": {
    displayName: "Rotom ventilador",
    description: "Rotom dentro de un ventilador; cambia a tipo Volador/Eléctrico.",
    condition: "Usar el electrodoméstico correspondiente",
    order: 40,
  },
  "rotom-mow": {
    displayName: "Rotom cortacésped",
    description: "Rotom dentro de un cortacésped; cambia a tipo Planta/Eléctrico.",
    condition: "Usar el electrodoméstico correspondiente",
    order: 50,
  },
  "dialga-origin": {
    displayName: "Dialga origen",
    description:
      "Forma origen de Dialga; refuerza su Ataque Especial y cambia su silueta.",
    condition: "Usar el Cristal Adamante",
    order: 10,
  },
  "palkia-origin": {
    displayName: "Palkia origen",
    description:
      "Forma origen de Palkia; refuerza su Ataque Especial y cambia su silueta.",
    condition: "Usar el Cristal Lustroso",
    order: 10,
  },
  "giratina-origin": {
    displayName: "Giratina origen",
    description:
      "Forma origen de Giratina; prioriza la velocidad y el ataque especial.",
    condition: "Usar el Orbe Gris",
    order: 10,
  },
  "shaymin-sky": {
    displayName: "Shaymin cielo",
    description:
      "Forma cielo de Shaymin; gana el tipo Volador y estadísticas ofensivas.",
    condition: "Usar la Flor Gracidea",
    order: 10,
  },
  "tornadus-therian": {
    displayName: "Tornadus forma tótem",
    description:
      "Forma tótem de Tornadus; cambia su distribución de estadísticas.",
    condition: "Usar el Espejo Veraz",
    order: 10,
  },
  "thundurus-therian": {
    displayName: "Thundurus forma tótem",
    description:
      "Forma tótem de Thundurus; cambia su distribución de estadísticas.",
    condition: "Usar el Espejo Veraz",
    order: 10,
  },
  "landorus-therian": {
    displayName: "Landorus forma tótem",
    description:
      "Forma tótem de Landorus; cambia su distribución de estadísticas.",
    condition: "Usar el Espejo Veraz",
    order: 10,
  },
  "enamorus-therian": {
    displayName: "Enamorus forma tótem",
    description:
      "Forma tótem de Enamorus; cambia su distribución de estadísticas.",
    condition: "Usar el Espejo Veraz",
    order: 10,
  },
  "kyurem-black": {
    displayName: "Kyurem negro",
    description:
      "Fusión de Kyurem con Zekrom; gana el tipo Dragón/Eléctrico y más ataque.",
    condition: "Fusionarse con Zekrom",
    order: 10,
  },
  "kyurem-white": {
    displayName: "Kyurem blanco",
    description:
      "Fusión de Kyurem con Reshiram; gana el tipo Dragón/Fuego y más ataque especial.",
    condition: "Fusionarse con Reshiram",
    order: 20,
  },
  "keldeo-resolute": {
    displayName: "Keldeo resoluto",
    description:
      "Forma resoluta de Keldeo; cambia su apariencia y refuerza su poder.",
    condition: "Aprender Sable Místico",
    order: 10,
  },
  "hoopa-unbound": {
    displayName: "Hoopa desatado",
    description:
      "Forma desatada de Hoopa; gana el tipo Siniestro y estadísticas ofensivas.",
    condition: "Usar el Frasco Prisionero",
    order: 10,
  },
  "oricorio-pom-pom": {
    displayName: "Oricorio pompón",
    description: "Oricorio con néctar amarillo; cambia a tipo Eléctrico.",
    condition: "Usar néctar amarillo",
    order: 10,
  },
  "oricorio-pau": {
    displayName: "Oricorio Plumé",
    description: "Oricorio con néctar rosa; cambia a tipo Psíquico.",
    condition: "Usar néctar rosa",
    order: 20,
  },
  "oricorio-sensu": {
    displayName: "Oricorio Sensu",
    description: "Oricorio con néctar morado; cambia a tipo Fantasma.",
    condition: "Usar néctar morado",
    order: 30,
  },
  "calyrex-ice": {
    displayName: "Calyrex jinete glacial",
    description:
      "Calyrex unido a Glastrier; gana el tipo Psíquico/Hielo y más ataque.",
    condition: "Unirse con Glastrier",
    order: 10,
  },
  "calyrex-shadow": {
    displayName: "Calyrex jinete espectral",
    description:
      "Calyrex unido a Spectrier; gana el tipo Psíquico/Fantasma y más ataque especial.",
    condition: "Unirse con Spectrier",
    order: 20,
  },
  "toxtricity-low-key": {
    displayName: "Toxtricity grave",
    description:
      "Forma grave de Toxtricity; cambia su apariencia y algunos movimientos.",
    condition: "Naturaleza al evolucionar",
    order: 10,
  },
  "urshifu-rapid-strike": {
    displayName: "Urshifu fluida",
    description:
      "Forma fluida de Urshifu; prioriza la velocidad y el estilo de combate rápido.",
    condition: "Entrenar en la Torre de las Aguas",
    order: 10,
  },
  "lycanroc-midnight": {
    displayName: "Lycanroc nocturno",
    description:
      "Forma nocturna de Lycanroc; más defensiva y con un estilo distinto.",
    condition: "Evolucionar de noche en Pokémon Sol/Ultra Sol",
    order: 10,
  },
  "lycanroc-dusk": {
    displayName: "Lycanroc crepuscular",
    description:
      "Forma crepuscular de Lycanroc; mezcla ataque y velocidad.",
    condition: "Evolucionar con Rocío Crepuscular",
    order: 20,
  },
  "koraidon-limited-build": {
    displayName: "Koraidon modo limitado",
    description:
      "Modo de desplazamiento limitado de Koraidon; no puede correr ni planear.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 10,
  },
  "koraidon-sprinting-build": {
    displayName: "Koraidon modo carrera",
    description: "Modo de carrera de Koraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 20,
  },
  "koraidon-swimming-build": {
    displayName: "Koraidon modo acuático",
    description: "Modo acuático de Koraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 30,
  },
  "koraidon-gliding-build": {
    displayName: "Koraidon modo planeo",
    description: "Modo de planeo de Koraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 40,
  },
  "miraidon-low-power-mode": {
    displayName: "Miraidon modo bajo consumo",
    description:
      "Modo de bajo consumo de Miraidon; reduce su movilidad.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 10,
  },
  "miraidon-drive-mode": {
    displayName: "Miraidon modo conducción",
    description: "Modo de conducción de Miraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 20,
  },
  "miraidon-aquatic-mode": {
    displayName: "Miraidon modo acuático",
    description: "Modo acuático de Miraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 30,
  },
  "miraidon-glide-mode": {
    displayName: "Miraidon modo planeo",
    description: "Modo de planeo de Miraidon.",
    condition: "Forma de desplazamiento",
    affects: "appearance",
    order: 40,
  },
  "ogerpon-wellspring-mask": {
    displayName: "Ogerpon máscara manantial",
    description:
      "Ogerpon con la Máscara Manantial; cambia a tipo Planta/Agua.",
    condition: "Equipar la Máscara Manantial",
    order: 10,
  },
  "ogerpon-hearthflame-mask": {
    displayName: "Ogerpon máscara hoguera",
    description:
      "Ogerpon con la Máscara Hoguera; cambia a tipo Planta/Fuego.",
    condition: "Equipar la Máscara Hoguera",
    order: 20,
  },
  "ogerpon-cornerstone-mask": {
    displayName: "Ogerpon máscara cimiento",
    description:
      "Ogerpon con la Máscara Cimiento; cambia a tipo Planta/Roca.",
    condition: "Equipar la Máscara Cimiento",
    order: 30,
  },
  "terapagos-terastal": {
    category: "battle",
    displayName: "Terapagos teracristal",
    description:
      "Forma teracristalizada de Terapagos; concentra la energía del teracristal.",
    condition: "Teracristalización",
    order: 10,
  },
  "terapagos-stellar": {
    category: "battle",
    displayName: "Terapagos estelar",
    description:
      "Forma estelar de Terapagos; alcanza su máximo poder durante el combate.",
    condition: "Teracristalización estelar",
    order: 20,
  },
  "ursaluna-bloodmoon": {
    category: "special",
    displayName: "Ursaluna luna carmesí",
    description:
      "Forma única de Ursaluna capturable en la historia de El Tesoro Oculto del Área Cero.",
    condition: "Encuentro especial en El Tesoro Oculto del Área Cero",
    order: 10,
  },
  "gimmighoul-roaming": {
    displayName: "Gimmighoul errante",
    description:
      "Forma errante de Gimmighoul; se mueve por el mundo y guarda monedas.",
    condition: "Forma errante",
    affects: "appearance",
    order: 10,
  },
  "magearna-original": {
    category: "special",
    displayName: "Magearna original",
    description:
      "Forma original de Magearna; cambia solo su apariencia y su color.",
    condition: "Evento o Pokémon HOME",
    affects: "appearance",
    order: 10,
  },
  "floette-eternal": {
    category: "non-playable",
    displayName: "Floette eterna",
    description:
      "Forma eterna de Floette; solo aparece en la historia y nunca se distribuyó oficialmente.",
    condition: "Forma no distribuida",
    availability: "unavailable",
    order: 10,
  },
  "zarude-dada": {
    displayName: "Zarude papá",
    description:
      "Zarude con una capa especial, protagonista de la película El secreto de la selva.",
    condition: "Evento de la película El secreto de la selva",
    order: 10,
  },
  "maushold-family-of-three": {
    displayName: "Maushold familia de tres",
    description:
      "Maushold formado por tres individuos; variante permanente de la especie.",
    condition: "Probabilidad al evolucionar",
    affects: "appearance",
    order: 10,
  },
  "dudunsparce-three-segment": {
    displayName: "Dudunsparce tres segmentos",
    description:
      "Dudunsparce de tres segmentos; variante poco común de la especie.",
    condition: "Probabilidad al evolucionar",
    affects: "appearance",
    order: 10,
  },
  "squawkabilly-blue-plumage": {
    displayName: "Squawkabilly plumaje azul",
    description: "Squawkabilly con plumaje azul; variante estética permanente.",
    condition: "Color de plumaje al capturar",
    order: 10,
  },
  "squawkabilly-yellow-plumage": {
    displayName: "Squawkabilly plumaje amarillo",
    description: "Squawkabilly con plumaje amarillo; variante estética permanente.",
    condition: "Color de plumaje al capturar",
    order: 20,
  },
  "squawkabilly-white-plumage": {
    displayName: "Squawkabilly plumaje blanco",
    description: "Squawkabilly con plumaje blanco; variante estética permanente.",
    condition: "Color de plumaje al capturar",
    order: 30,
  },
  "basculin-blue-striped": {
    displayName: "Basculin raya azul",
    description:
      "Basculin de raya azul; variante permanente con otra habilidad.",
    condition: "Forma salvaje",
    order: 10,
  },
  "basculin-white-striped": {
    displayName: "Basculin raya blanca",
    description:
      "Basculin de raya blanca; variante permanente que puede evolucionar a Basculegion.",
    condition: "Forma salvaje",
    order: 20,
  },
  "pumpkaboo-small": {
    displayName: "Pumpkaboo pequeño",
    description: "Pumpkaboo de tamaño pequeño; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 10,
  },
  "pumpkaboo-large": {
    displayName: "Pumpkaboo grande",
    description: "Pumpkaboo de tamaño grande; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 20,
  },
  "pumpkaboo-super": {
    displayName: "Pumpkaboo enorme",
    description: "Pumpkaboo de tamaño enorme; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 30,
  },
  "gourgeist-small": {
    displayName: "Gourgeist pequeño",
    description: "Gourgeist de tamaño pequeño; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 10,
  },
  "gourgeist-large": {
    displayName: "Gourgeist grande",
    description: "Gourgeist de tamaño grande; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 20,
  },
  "gourgeist-super": {
    displayName: "Gourgeist enorme",
    description: "Gourgeist de tamaño enorme; cambia su distribución de PS.",
    condition: "Tamaño al capturar",
    order: 30,
  },
  "wormadam-sandy": {
    displayName: "Wormadam tronco arena",
    description:
      "Wormadam con tronco de arena; cambia a tipo Bicho/Tierra.",
    condition: "Según el lugar de evolución",
    order: 10,
  },
  "wormadam-trash": {
    displayName: "Wormadam tronco basura",
    description:
      "Wormadam con tronco de basura; cambia a tipo Bicho/Acero.",
    condition: "Según el lugar de evolución",
    order: 20,
  },
  "indeedee-female": {
    displayName: "Indeedee hembra",
    description:
      "Indeedee hembra; cambia su distribución de estadísticas y algunos movimientos.",
    order: 10,
  },
  "meowstic-female": {
    displayName: "Meowstic hembra",
    description:
      "Meowstic hembra; cambia su distribución de estadísticas y algunos movimientos.",
    order: 10,
  },
  "basculegion-female": {
    displayName: "Basculegion hembra",
    description:
      "Basculegion hembra; cambia su distribución de estadísticas.",
    order: 10,
  },
  "oinkologne-female": {
    displayName: "Oinkologne hembra",
    description:
      "Oinkologne hembra; cambia su distribución de estadísticas.",
    order: 10,
  },
  "raticate-totem-alola": {
    displayName: "Raticate de Alola (totem)",
    region: "Alola",
    order: 10,
  },
  "marowak-totem": {
    displayName: "Marowak (totem)",
    order: 20,
  },
  "mimikyu-totem-disguised": {
    displayName: "Mimikyu (totem)",
    order: 30,
  },
  "mimikyu-totem-busted": {
    displayName: "Mimikyu descubierto (totem)",
    order: 40,
  },
  "minior-red": { order: 10 },
  "minior-orange": { order: 20 },
  "minior-yellow": { order: 30 },
  "minior-green": { order: 40 },
  "minior-blue": { order: 50 },
  "minior-indigo": { order: 60 },
  "minior-violet": { order: 70 },
  "minior-red-meteor": { order: 10 },
  "minior-orange-meteor": { order: 20 },
  "minior-yellow-meteor": { order: 30 },
  "minior-green-meteor": { order: 40 },
  "minior-blue-meteor": { order: 50 },
  "minior-indigo-meteor": { order: 60 },
  "minior-violet-meteor": { order: 70 },
};

interface ClassificationRule {
  category: VariantCategoryKey;
  test: RegExp;
}

/**
 * Ordena las reglas de lo más específico a lo más general. Un atuendo como
 * `pikachu-alola-cap` debe clasificarse como atuendo antes que como regional;
 * una Mega con sufijo regional hipotética seguiría siendo Mega.
 */
const CLASSIFICATION_RULES: ClassificationRule[] = [
  { category: "gmax", test: /-gmax$/ },
  { category: "mega", test: /(^|-)mega(-|$)/ },
  { category: "primal", test: /-primal$/ },
  { category: "non-playable", test: /-(eternamax|eternal)$/ },
  {
    category: "attire",
    test: /^(pikachu-(cosplay|rock-star|belle|pop-star|phd|libre|.*-cap)|zarude-dada)$/,
  },
  { category: "totem", test: /(^|-)totem(-|$)/ },
  { category: "gender", test: /-(female|male)(-|$)/ },
  { category: "regional", test: /-(alola|galar|hisui|paldea)(-|$)/ },
  {
    category: "battle",
    test: /-(blade|zen|school|busted|gulping|gorging|noice|hangry|hero|crowned|ash|battle-bond|pirouette|complete|10-power-construct|50-power-construct|ultra|stellar|terastal)$/,
  },
  {
    category: "cosmetic",
    test: /-meteor$|^(squawkabilly-(blue|yellow|white)-plumage|minior-(red|orange|yellow|green|blue|indigo|violet))$/,
  },
];

export interface ResolvedVariant {
  category: VariantCategoryKey;
  categoryRef: VariantCategoryRef;
  displayName: string;
  description: string;
  condition?: string;
  region?: string;
  permanence: VariantPermanence;
  affects: VariantAffects;
  availability: VariantAvailability;
  order: number;
}

/**
 * Clasifica una variedad a partir de su slug y su especie. Es una función
 * pura y no consulta red: los datos de presentación viven en el catálogo.
 */
export function classifyVariant(
  slug: string,
  speciesName: string
): ResolvedVariant {
  const override = VARIANT_METADATA[slug];
  const matched = CLASSIFICATION_RULES.find((rule) => rule.test.test(slug));
  const category = override?.category ?? matched?.category ?? "alt-form";
  const definition = getVariantCategory(category);
  const region =
    override?.region ??
    (category === "regional" || category === "totem"
      ? detectRegion(slug)
      : undefined);
  const condition = override?.condition
    ? t(override.condition)
    : category === "regional" && region
      ? `${t("Forma regional de")} ${region}`
      : definition.defaultCondition;

  return {
    category,
    categoryRef: variantCategoryRef(category),
    displayName: displayNameForVariant(
      slug,
      speciesName,
      category,
      region,
      override
    ),
    description: t(override?.description ?? definition.description),
    ...(condition ? { condition } : {}),
    ...(region ? { region: t(region) } : {}),
    permanence:
      override?.permanence ?? definition.defaultPermanence,
    affects: override?.affects ?? definition.defaultAffects,
    availability: override?.availability ?? definition.defaultAvailability,
    order: override?.order ?? 0,
  };
}

export function variantSpriteUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

export function variantArtworkUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
}

export interface BuildVariantFamilyInput {
  speciesId: number;
  speciesName: string;
  currentId: number;
  currentName: string;
  currentTypes?: string[];
  varieties?: VariantFamilySource[];
  /** Tipos ya conocidos por la ficha (por ejemplo, Megas o Gigamax cacheadas). */
  typesById?: Record<number, string[]>;
}

/**
 * Construye la familia completa a partir de `pokemon-species.varieties`.
 * Es pura: recibe las variedades y no hace peticiones. El Pokémon por defecto
 * (`is_default`) es la especie principal y permite la navegación inversa.
 */
export function buildVariantFamily(
  input: BuildVariantFamilyInput
): PokemonVariantFamily {
  const byId = new Map<number, VariantFamilySource & { id: number }>();

  for (const variety of input.varieties ?? []) {
    const id = idFromUrl(variety.url);
    if (!id || byId.has(id)) continue;
    byId.set(id, { ...variety, id });
  }

  if (!byId.has(input.currentId)) {
    byId.set(input.currentId, {
      id: input.currentId,
      name: input.currentName,
      url: `https://pokeapi.co/api/v2/pokemon/${input.currentId}/`,
      isDefault: false,
    });
  }

  const entries = Array.from(byId.values());
  const defaultVariety =
    entries.find((variety) => variety.isDefault) ??
    entries.find((variety) => variety.name === input.speciesName) ??
    entries.find((variety) => variety.id === input.currentId)!;

  const baseId = defaultVariety.id;
  const baseName = defaultVariety.name;
  const baseDisplay = baseDisplayName(input.speciesName);
  const currentTypes =
    input.typesById?.[input.currentId] ?? input.currentTypes;

  // Se excluye la forma que se está viendo, no la base: al abrir una variante
  // interesan las otras formas, incluida la especie por defecto.
  const variants = entries
    .filter((variety) => variety.id !== input.currentId)
    .map((variety): PokemonVariant => {
      const resolved = classifyVariant(variety.name, input.speciesName);
      const types =
        input.typesById?.[variety.id] ??
        (variety.id === input.currentId ? currentTypes : undefined);

      return {
        id: variety.id,
        name: variety.name,
        displayName:
          variety.name === input.speciesName ? baseDisplay : resolved.displayName,
        category: resolved.categoryRef,
        description: resolved.description,
        ...(resolved.condition ? { condition: resolved.condition } : {}),
        ...(resolved.region ? { region: resolved.region } : {}),
        permanence: resolved.permanence,
        affects: resolved.affects,
        availability: resolved.availability,
        kind: "record",
        navigable: true,
        order: resolved.order,
        isDefault: variety.id === baseId,
        isCurrent: false,
        sprite: variantSpriteUrl(variety.id),
        artwork: variantArtworkUrl(variety.id),
        ...(types?.length ? { types } : {}),
      };
    })
    .sort(
      (a, b) =>
        getVariantCategory(a.category.key).order -
          getVariantCategory(b.category.key).order ||
        a.order - b.order ||
        a.id - b.id
    );

  const currentVariant =
    input.currentId === baseId
      ? undefined
      : variants.find((variant) => variant.id === input.currentId);

  const currentClassification =
    input.currentId === baseId
      ? undefined
      : classifyVariant(input.currentName, input.speciesName);

  const paradoxRelatives = buildParadoxRelatives(
    input.speciesId,
    input.typesById
  );

  return {
    speciesId: input.speciesId,
    speciesName: input.speciesName,
    baseId,
    baseName,
    baseDisplayName: baseDisplay,
    baseSprite: variantSpriteUrl(baseId),
    baseArtwork: variantArtworkUrl(baseId),
    ...(input.typesById?.[baseId]
      ? { baseTypes: input.typesById[baseId] }
      : {}),
    currentId: input.currentId,
    currentName: input.currentName,
    currentDisplayName:
      input.currentId === baseId
        ? baseDisplay
        : currentVariant?.displayName ??
          currentClassification?.displayName ??
          baseDisplay,
    ...(currentClassification
      ? { currentCategory: currentClassification.categoryRef }
      : {}),
    isDefault: input.currentId === baseId,
    total: variants.length,
    variants,
    ...(paradoxRelatives.length > 0 ? { paradoxRelatives } : {}),
  };
}

/**
 * Pares de Pokémon paradoja: relaciona una especie presente con su contrapartida
 * paradoja (del pasado o del futuro). PokéAPI NO las vincula mediante `varieties`;
 * la relación es lore y se mantiene aquí como catálogo curado.
 *
 * Estructura: [presentDaySpeciesId, paradoxSpeciesId]
 */
export const PARADOX_PAIRS: [number, number][] = [
  // --- Pasado (Escarlata) ---
  [232, 984],    // Donphan → Colmilargo (Great Tusk)
  [39, 985],     // Jigglypuff → Colagrito (Scream Tail)
  [756, 986],    // Amoonguss → Furioseta (Brute Bonnet)
  [200, 987],    // Misdreavus → Melenaleteo (Flutter Mane)
  [637, 988],    // Volcarona → Reptalada (Slither Wing)
  [82, 989],     // Magneton → Pelarena (Sandy Shocks)
  [373, 994],    // Salamence → Bramaluna (Roaring Moon)
  [967, 1007],   // Cyclizar → Koraidon
  [245, 1009],   // Suicune → Ondulagua (Walking Wake) — DLC
  [244, 1010],   // Entei → Flamariete (Raging Bolt) — DLC
  [243, 1011],   // Raikou → Electrofuria (Gouging Fire) — DLC

  // --- Futuro (Púrpura) ---
  [232, 990],    // Donphan → Ferrodada (Iron Treads)
  [225, 991],    // Delibird → Ferrosaco (Iron Bundle)
  [297, 992],    // Hariyama → Ferropalmas (Iron Hands)
  [635, 993],    // Hydreigon → Ferrocuello (Iron Jugulis)
  [637, 994],    // Volcarona → Ferropolilla (Iron Moth)
  [248, 995],    // Tyranitar → Ferropúas (Iron Thorns)
  [282, 1006],   // Gardevoir → Ferropaladín (Iron Valiant)
  [967, 1008],   // Cyclizar → Miraidon
  [640, 1021],   // Virizion → Ferroverdor (Iron Leaves) — DLC
  [376, 1022],   // Metagross → Ferrotesta (Iron Crown) — DLC
  [479, 1023],   // Rotom → Ferromole (Iron Boulder) — DLC
  [461, 1024],   // Weavile → Ferrofilo (Iron Jugulis alt) — placeholder
];

/**
 * Relaciones de especies paradoja. Se construye a partir de PARADOX_PAIRS para
 * poder mirar en ambas direcciones.
 */
const PARADOX_MAP = new Map<number, number[]>();

for (const [present, paradox] of PARADOX_PAIRS) {
  if (!PARADOX_MAP.has(present)) PARADOX_MAP.set(present, []);
  if (!PARADOX_MAP.has(paradox)) PARADOX_MAP.set(paradox, []);
  PARADOX_MAP.get(present)!.push(paradox);
  PARADOX_MAP.get(paradox)!.push(present);
}

export interface ParadoxRelative {
  id: number;
  name: string;
  displayName: string;
  /** "past" si es antigua, "future" si es futurista, "present" si es la original. */
  era: "past" | "future" | "present";
  description: string;
  sprite: string;
  artwork: string;
  types: string[];
}

const PARADOX_DISPLAY_NAMES: Record<number, string> = {
  984: "Colmilargo",
  985: "Colagrito",
  986: "Furioseta",
  987: "Melenaleteo",
  988: "Reptalada",
  989: "Pelarena",
  994: "Bramaluna",
  990: "Ferrodada",
  991: "Ferrosaco",
  992: "Ferropalmas",
  993: "Ferrocuello",
  995: "Ferropúas",
  1006: "Ferropaladín",
  1007: "Koraidon",
  1008: "Miraidon",
  1009: "Ondulagua",
  1010: "Flamariete",
  1011: "Electrofuria",
  1021: "Ferroverdor",
  1022: "Ferrotesta",
  1023: "Ferromole",
  1024: "Ferrofilo",
};

const PARADOX_DESCRIPTIONS: Record<number, string> = {
  984: "Pokémon paradoja del pasado relacionado con Donphan.",
  985: "Pokémon paradoja del pasado relacionado con Jigglypuff.",
  986: "Pokémon paradoja del pasado relacionado con Amoonguss.",
  987: "Pokémon paradoja del pasado relacionado con Misdreavus.",
  988: "Pokémon paradoja del pasado relacionado con Volcarona.",
  989: "Pokémon paradoja del pasado relacionado con Magneton.",
  994: "Pokémon paradoja del pasado relacionado con Salamence.",
  990: "Pokémon paradoja del futuro relacionado con Donphan.",
  991: "Pokémon paradoja del futuro relacionado con Delibird.",
  992: "Pokémon paradoja del futuro relacionado con Hariyama.",
  993: "Pokémon paradoja del futuro relacionado con Hydreigon.",
  995: "Pokémon paradoja del futuro relacionado con Tyranitar.",
  1006: "Pokémon paradoja del futuro relacionado con Gardevoir/Gallade.",
  1007: "Pokémon paradoja del pasado; guarda similitudes con Cyclizar.",
  1008: "Pokémon paradoja del futuro; guarda similitudes con Cyclizar.",
  1009: "Pokémon paradoja del pasado relacionado con Suicune.",
  1010: "Pokémon paradoja del pasado relacionado con Entei.",
  1011: "Pokémon paradoja del pasado relacionado con Raikou.",
  1021: "Pokémon paradoja del futuro relacionado con Virizion.",
  1022: "Pokémon paradoja del futuro relacionado con Metagross.",
  1023: "Pokémon paradoja del futuro relacionado con Rotom.",
  1024: "Pokémon paradoja del futuro relacionado con Weavile.",
};

const PARADOX_TYPE_BY_ID: Record<number, string[]> = {
  984: ["ground", "fighting"],
  985: ["fairy", "psychic"],
  986: ["grass", "dark"],
  987: ["ghost", "fairy"],
  988: ["bug", "fighting"],
  989: ["electric", "ground"],
  994: ["dragon", "dark"],
  990: ["ground", "steel"],
  991: ["ice", "water"],
  992: ["fighting", "electric"],
  993: ["dark", "flying"],
  995: ["rock", "electric"],
  1006: ["fairy", "fighting"],
  1007: ["fighting", "dragon"],
  1008: ["electric", "dragon"],
  1009: ["water", "dragon"],
  1010: ["fire", "dragon"],
  1011: ["electric", "dragon"],
  1021: ["grass", "psychic"],
  1022: ["steel", "psychic"],
  1023: ["rock", "electric"],
  1024: ["dark", "ice"],
};

/** IDs de Pokémon paradoja del pasado (Escarlata). */
const PAST_PARADOX = new Set([984, 985, 986, 987, 988, 989, 994, 1007, 1009, 1010, 1011]);

/** Especies actuales de las que deriva cada paradoja (lado "presente" del par). */
const PRESENT_DAY_ID_TO_SLUG: Record<number, string> = {
  232: "donphan",
  39: "jigglypuff",
  756: "amoonguss",
  200: "misdreavus",
  637: "volcarona",
  82: "magneton",
  373: "salamence",
  967: "cyclizar",
  245: "suicune",
  244: "entei",
  243: "raikou",
  225: "delibird",
  297: "hariyama",
  635: "hydreigon",
  248: "tyranitar",
  282: "gardevoir",
  640: "virizion",
  376: "metagross",
  479: "rotom",
  461: "weavile",
};

const PRESENT_DAY_TYPE_BY_ID: Record<number, string[]> = {
  232: ["ground"],
  39: ["normal", "fairy"],
  756: ["grass", "poison"],
  200: ["ghost"],
  637: ["bug", "fire"],
  82: ["electric", "steel"],
  373: ["dragon", "flying"],
  967: ["dragon", "normal"],
  245: ["water"],
  244: ["fire"],
  243: ["electric"],
  225: ["ice", "flying"],
  297: ["fighting"],
  635: ["dark", "dragon"],
  248: ["rock", "dark"],
  282: ["psychic", "fairy"],
  640: ["grass", "fighting"],
  376: ["steel", "psychic"],
  479: ["electric", "ghost"],
  461: ["dark", "ice"],
};

const PARADOX_BY_PRESENT = new Map<number, number>();
for (const [present, paradox] of PARADOX_PAIRS) {
  if (!PARADOX_BY_PRESENT.has(present)) PARADOX_BY_PRESENT.set(present, paradox);
}

const PARADOX_ID_TO_SLUG: Record<number, string> = {
  984: "great-tusk",
  985: "scream-tail",
  986: "brute-bonnet",
  987: "flutter-mane",
  988: "slither-wing",
  989: "sandy-shocks",
  994: "roaring-moon",
  990: "iron-treads",
  991: "iron-bundle",
  992: "iron-hands",
  993: "iron-jugulis",
  995: "iron-thorns",
  1006: "iron-valiant",
  1007: "koraidon",
  1008: "miraidon",
  1009: "walking-wake",
  1010: "raging-bolt",
  1011: "gouging-fire",
  1021: "iron-leaves",
  1022: "iron-crown",
  1023: "iron-boulder",
  1024: "dark-weavile-alt",
};

export function buildParadoxRelatives(
  speciesId: number,
  typesById?: Record<number, string[]>
): ParadoxRelative[] {
  const relatedIds = PARADOX_MAP.get(speciesId);
  if (!relatedIds?.length) return [];

  const language = currentLanguage();

  return relatedIds.map((id) => {
    const isPresent = PRESENT_DAY_ID_TO_SLUG[id] !== undefined;
    const slug = PARADOX_ID_TO_SLUG[id] ?? PRESENT_DAY_ID_TO_SLUG[id] ?? `pokemon-${id}`;
    const spanishName =
      PARADOX_DISPLAY_NAMES[id] ??
      localizedNameOr("pokemon", slug, prettyName(slug), "es");
    const displayName =
      language === "en"
        ? localizedNameOr("pokemon", slug, t(spanishName), language)
        : spanishName;

    let description = t(PARADOX_DESCRIPTIONS[id] ?? "Pokémon paradoja.");
    if (isPresent) {
      const linkedId = PARADOX_BY_PRESENT.get(id);
      const linkedSlug = linkedId === undefined ? undefined : PARADOX_ID_TO_SLUG[linkedId];
      const linkedSpanish =
        linkedId === undefined ? undefined : PARADOX_DISPLAY_NAMES[linkedId];
      const linkedName = linkedSlug
        ? localizedNameOr("pokemon", linkedSlug, t(linkedSpanish ?? prettyName(linkedSlug)), language)
        : t("Pokémon paradoja");
      description = `${t("Forma original relacionada con")} ${linkedName}.`;
    }

    return {
      id,
      name: slug,
      displayName,
      era: isPresent ? "present" : PAST_PARADOX.has(id) ? "past" : "future",
      description,
      sprite: variantSpriteUrl(id),
      artwork: variantArtworkUrl(id),
      types: typesById?.[id] ?? PARADOX_TYPE_BY_ID[id] ?? PRESENT_DAY_TYPE_BY_ID[id] ?? ["unknown"],
    };
  });
}

export const WIKIDEX_VARIANTS_URL = WIKIDEX;
