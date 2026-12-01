import type { Meta, StoryObj } from "@storybook/react-vite";
import { Repeat2, Swords, Target } from "lucide-react";
import MoveStatBar from "./MoveStatBar";

const meta = {
  title: "Componentes/MoveStatBar",
  component: MoveStatBar,
  args: {
    label: "Potencia",
    hint: "Daño base del movimiento, antes de aplicar estadísticas.",
    icon: Swords,
    value: 90,
    max: 100,
    color: "#F97316",
    suffix: "",
    variant: "bar",
  },
  argTypes: {
    icon: { control: false },
    variant: {
      control: "inline-radio",
      options: ["bar", "ring"],
    },
    value: { control: { type: "number", min: 0, max: 200 } },
    color: { control: "color" },
  },
  decorators: [
    (Story) => (
      <div className="w-[220px] rounded-control border border-line bg-white/70 p-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Estadística decorativa con valor legible y popover explicativo. El 100 % es el techo compartido del Pokémon.",
      },
    },
  },
} satisfies Meta<typeof MoveStatBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Barra: Story = {};

export const Anillo: Story = {
  args: { variant: "ring" },
};

export const Precision: Story = {
  args: {
    label: "Precisión",
    hint: "Probabilidad de acertar al objetivo.",
    icon: Target,
    value: 85,
    max: 100,
    color: "#14B8A6",
    suffix: "%",
  },
};

export const SinValor: Story = {
  args: {
    label: "PP",
    hint: "Veces que puede usarse el movimiento antes de agotarse.",
    icon: Repeat2,
    value: null,
    max: 40,
    color: "#94A3B8",
  },
};
