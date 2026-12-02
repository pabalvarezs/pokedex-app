import type { Meta, StoryObj } from "@storybook/react-vite";
import type { User } from "../context/AuthContext";
import FavoriteButton from "./FavoriteButton";

const entrenador: User = {
  id: 1,
  username: "pablito",
  name: "Pablito",
  role: "trainer",
  avatar: "",
};

const meta = {
  title: "Componentes/FavoriteButton",
  component: FavoriteButton,
  args: {
    pokemonId: 25,
    name: "pikachu",
  },
  argTypes: {
    pokemonId: { control: "number" },
    name: { control: "text" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Acción de guardar regalón. Sin sesión enlaza a /login; con sesión consulta y alterna el favorito.",
      },
    },
  },
} satisfies Meta<typeof FavoriteButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SinSesion: Story = {};

export const ConSesion: Story = {
  parameters: {
    authUser: entrenador,
  },
};

export const YaEsRegalon: Story = {
  parameters: {
    authUser: entrenador,
    favoriteIds: [25],
  },
};
