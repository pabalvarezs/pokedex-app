import type { Meta, StoryObj } from "@storybook/react-vite";
import TypeBadge, { type TypeBadgeSize } from "./TypeBadge";
import { POKEMON_TYPES } from "../utils/pokemon";

const meta = {
  title: "Componentes/TypeBadge",
  component: TypeBadge,
  args: {
    type: "fire",
    size: "md",
  },
  argTypes: {
    type: {
      control: "select",
      options: Object.keys(POKEMON_TYPES),
      description: "Clave canónica del tipo (slug de PokéAPI).",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg"] satisfies TypeBadgeSize[],
    },
    showIcon: { control: "boolean" },
    interactive: { control: "boolean" },
    selected: { control: "boolean" },
    prefix: { control: "text" },
    onClick: { action: "click" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Insignia de tipo con color oficial, WebP y nombre localizado. Se usa en tarjetas, filtros y fichas.",
      },
    },
  },
} satisfies Meta<typeof TypeBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TodosLosTipos: Story = {
  render: (args) => (
    <div className="flex max-w-2xl flex-wrap gap-2">
      {Object.keys(POKEMON_TYPES).map((type) => (
        <TypeBadge {...args} key={type} type={type} />
      ))}
    </div>
  ),
};

export const Filtro: Story = {
  args: {
    interactive: true,
    selected: false,
    size: "lg",
  },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      <TypeBadge {...args} type="fire" />
      <TypeBadge {...args} type="water" selected />
      <TypeBadge {...args} type="grass" />
    </div>
  ),
};

export const SinIcono: Story = {
  args: { type: "electric", size: "xs", showIcon: false },
};

export const ConPrefijo: Story = {
  args: { type: "bug", size: "lg", prefix: "Sin" },
};
