import type { Meta, StoryObj } from "@storybook/react-vite";
import PokemonModel3D from "./PokemonModel3D";

const meta = {
  title: "Componentes/PokemonModel3D",
  component: PokemonModel3D,
  args: {
    id: 25,
    name: "Pikachu",
    reduceMotion: false,
  },
  argTypes: {
    id: { control: "number" },
    shiny: { control: "boolean" },
    reduceMotion: { control: "boolean" },
    poster: { control: "text" },
  },
  decorators: [
    (Story) => (
      <div className="relative h-80 w-80 rounded-full border border-line-soft bg-white/70 p-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Visor GLB del piloto. Carga @google/model-viewer de forma diferida y usa los modelos servidos desde public/models; el ID debe estar en modelsManifest.json.",
      },
    },
  },
} satisfies Meta<typeof PokemonModel3D>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pikachu: Story = {};

export const Shiny: Story = {
  args: {
    shiny: true,
  },
};

export const SinMovimiento: Story = {
  args: {
    reduceMotion: true,
  },
};
