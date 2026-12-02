import type { Meta, StoryObj } from "@storybook/react-vite";
import MovesPanel from "./MovesPanel";

const meta = {
  title: "Componentes/MovesPanel",
  component: MovesPanel,
  args: {
    moves: ["Lanzallamas", "Terremoto", "Meteoros", "Garra Dragón", "Hipnosis"],
    moveSlugs: ["flamethrower", "earthquake", "swift", "dragon-claw", "hypnosis"],
    types: ["dragon", "fighting"],
  },
  argTypes: {
    moves: { control: "object" },
    moveSlugs: { control: "object" },
    types: { control: "object" },
  },
  decorators: [
    (Story) => (
      <div className="max-w-5xl">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "Movimientos destacados agrupados por papel en combate, con escalas compartidas y conmutador de barras/anillos.",
      },
    },
  },
} satisfies Meta<typeof MovesPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completo: Story = {};

export const SoloEstado: Story = {
  args: {
    moves: ["Hipnosis", "Fuego Fatuo"],
    moveSlugs: ["hypnosis", "will-o-wisp"],
    types: ["fire"],
  },
};

export const SinFicha: Story = {
  args: {
    moves: ["Movimiento desconocido"],
    moveSlugs: undefined,
    types: [],
  },
};
