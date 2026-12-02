import type { Meta, StoryObj } from "@storybook/react-vite";
import type { User } from "../context/AuthContext";
import type { Pokemon } from "../services/api";
import PokemonCard from "./PokemonCard";

const entrenador: User = {
  id: 1,
  username: "pablito",
  name: "Pablito",
  role: "trainer",
  avatar: "",
};

/** Forma local con WebP animado: no depende de la red en la story. */
const koraidon: Pokemon = {
  id: 10264,
  name: "koraidon-limited-build",
  speciesId: 1007,
  generation: 9,
  types: ["dragon", "fighting"],
};

const miraidon: Pokemon = {
  id: 1008,
  name: "miraidon",
  speciesId: 1008,
  generation: 9,
  types: ["electric", "dragon"],
  sprites: {
    other: { "official-artwork": { front_default: "/pokemon/1008.png" } },
  },
};

const meta = {
  title: "Componentes/PokemonCard",
  component: PokemonCard,
  args: {
    pokemon: koraidon,
  },
  parameters: {
    docs: {
      description: {
        component:
          "Tarjeta de catálogo con artwork, badges de tipo y acción de regalón. Sin sesión muestra el enlace de acceso.",
      },
    },
  },
} satisfies Meta<typeof PokemonCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const enTarjeta = (args: { pokemon: Pokemon }) => (
  <div className="w-[280px]">
    <PokemonCard {...args} />
  </div>
);

export const SinSesion: Story = {
  render: enTarjeta,
};

export const ConSesion: Story = {
  parameters: {
    authUser: entrenador,
    favoriteIds: [10264],
  },
  render: enTarjeta,
};

export const DosTipos: Story = {
  parameters: {
    authUser: entrenador,
  },
  render: (args) => (
    <div className="grid w-[600px] grid-cols-2 gap-3">
      <PokemonCard {...args} pokemon={koraidon} />
      <PokemonCard {...args} pokemon={miraidon} />
    </div>
  ),
};
