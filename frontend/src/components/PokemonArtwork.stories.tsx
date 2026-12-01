import type { Meta, StoryObj } from "@storybook/react-vite";
import PokemonArtwork from "./PokemonArtwork";

const meta = {
  title: "Componentes/PokemonArtwork",
  component: PokemonArtwork,
  args: {
    id: 1007,
    name: "Koraidon",
    src: "/pokemon/1007.png",
    mode: "hero",
    className: "h-full w-full object-contain",
  },
  argTypes: {
    mode: {
      control: "inline-radio",
      options: ["hero", "thumbnail", "lightbox"],
    },
    animate: { control: "boolean" },
    shiny: { control: "boolean" },
    priority: { control: "boolean" },
    id: { control: "number" },
  },
  decorators: [
    (Story) => (
      <div className="relative h-64 w-64 rounded-card border border-line-soft bg-white/70 p-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Arte con cascada de respaldos. Las stories usan los assets locales de public/pokemon para funcionar sin API.",
      },
    },
  },
} satisfies Meta<typeof PokemonArtwork>;

export default meta;
type Story = StoryObj<typeof meta>;

export const HeroLocal: Story = {};

export const AnimadoLocal: Story = {
  args: {
    id: 10264,
    name: "Koraidon fisonomía limitada",
    slug: "koraidon-limited-build",
    src: undefined,
    animate: true,
  },
};

export const Miniatura: Story = {
  args: {
    id: 1008,
    name: "Miraidon",
    src: "/pokemon/1008.png",
    mode: "thumbnail",
  },
};
