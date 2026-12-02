import type { Meta, StoryObj } from "@storybook/react-vite";

interface PosterProps {
  color: string;
  colorTwo: string;
  ringCount: number;
  theme: "light" | "dark";
}

/**
 * Póster estático de MagicRings. El componente real dibuja en WebGL2 y su
 * ciclo de vida (shaders, puntero, bursts) no aporta nada a la revisión visual
 * en el iframe de Storybook, así que aquí se representa con CSS.
 */
function MagicRingsPoster({ color, colorTwo, ringCount, theme }: PosterProps) {
  const rings = Array.from({ length: ringCount }, (_, index) => {
    const ratio = (index + 1) / (ringCount + 1);
    return {
      size: `${18 + ratio * 72}%`,
      borderColor: index % 2 === 0 ? color : colorTwo,
      opacity: 0.35 + ratio * 0.55,
    };
  });

  return (
    <div
      aria-hidden="true"
      className="relative aspect-square w-full overflow-hidden rounded-full"
      style={{
        background:
          theme === "light"
            ? "radial-gradient(circle, #ffffff 0%, #fce4e8 100%)"
            : "radial-gradient(circle, #1e1b4b 0%, #0f172a 100%)",
      }}
    >
      {rings.map((ring, index) => (
        <span
          key={index}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px]"
          style={{
            width: ring.size,
            height: ring.size,
            borderColor: ring.borderColor,
            opacity: ring.opacity,
            boxShadow: `0 0 24px ${colorTwo}40`,
          }}
        />
      ))}
    </div>
  );
}

const meta = {
  title: "Componentes/MagicRings",
  component: MagicRingsPoster,
  args: {
    color: "#A855F7",
    colorTwo: "#6366F1",
    ringCount: 5,
    theme: "dark",
  },
  argTypes: {
    color: { control: "color" },
    colorTwo: { control: "color" },
    ringCount: { control: { type: "range", min: 1, max: 12, step: 1 } },
    theme: { control: "inline-radio", options: ["light", "dark"] },
  },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-[432px]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "Fondo WebGL2 del hero (React Bits). En Storybook se muestra un póster CSS equivalente: evita cambiar el contexto WebGL2 del iframe y mantiene la revisión de color y composición.",
      },
    },
  },
} satisfies Meta<typeof MagicRingsPoster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Halo: Story = {};

export const IdentidadFuego: Story = {
  args: {
    color: "#A16932",
    colorTwo: "#FF9E52",
    theme: "light",
  },
};
