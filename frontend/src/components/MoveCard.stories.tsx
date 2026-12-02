import type { Meta, StoryObj } from "@storybook/react-vite";
import MoveCard from "./MoveCard";
import { MOVES_ES } from "../utils/moves";

const meta = {
  title: "Componentes/MoveCard",
  component: MoveCard,
  args: {
    name: "Lanzallamas",
    slug: "flamethrower",
    info: MOVES_ES.flamethrower,
    typeKey: "fire",
    maxPower: 100,
    maxPp: 20,
    variant: "bar",
  },
  argTypes: {
    variant: {
      control: "inline-radio",
      options: ["bar", "ring"],
    },
    maxPower: { control: { type: "range", min: 1, max: 200, step: 1 } },
    maxPp: { control: { type: "range", min: 1, max: 40, step: 1 } },
  },
  decorators: [
    (Story) => (
      <div className="w-[260px]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Tarjeta compacta de movimiento con badge de tipo, clase y barras o anillos relativos al Pokémon.",
      },
    },
  },
} satisfies Meta<typeof MoveCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Barras: Story = {};

export const Anillos: Story = {
  args: { variant: "ring" },
};

export const Estado: Story = {
  args: {
    name: "Hipnosis",
    slug: "hypnosis",
    info: MOVES_ES.hypnosis,
    typeKey: "psychic",
  },
};

export const SinDatos: Story = {
  args: {
    name: "Movimiento sin ficha",
    info: undefined,
    typeKey: undefined,
    maxPower: 1,
    maxPp: 1,
  },
};
