import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import UserAvatar from "../src/features/admin/components/UserAvatar";
import { fallbackAvatarUrl } from "../src/utils/artwork";

const REMOTE_AVATAR = "https://example.com/avatars/admin.png";

function avatar(src: string | null | undefined) {
  return render(<UserAvatar src={src} name="Admin" role="admin" />);
}

describe("UserAvatar: respaldo local", () => {
  afterEach(() => {
    cleanup();
  });

  it("cae al fallback local cuando falla la URL remota", () => {
    avatar(REMOTE_AVATAR);
    const image = screen.getByAltText("Admin");
    expect(image.getAttribute("src")).toBe(REMOTE_AVATAR);

    fireEvent.error(image);

    expect(screen.getByAltText("Admin").getAttribute("src")).toBe(
      fallbackAvatarUrl()
    );
    expect(fallbackAvatarUrl()).toBe("/pokemon/fallback.gif");
  });

  it("usa el fallback local cuando no hay avatar o la URL no es utilizable", () => {
    const { unmount } = avatar(null);
    expect(screen.getByAltText("Admin").getAttribute("src")).toBe(
      fallbackAvatarUrl()
    );
    unmount();

    avatar("/avatar-relativo.png");
    expect(screen.getByAltText("Admin").getAttribute("src")).toBe(
      fallbackAvatarUrl()
    );
  });

  it("conserva una URL remota válida mientras no falle", () => {
    avatar(REMOTE_AVATAR);

    fireEvent.load(screen.getByAltText("Admin"));

    expect(screen.getByAltText("Admin").getAttribute("src")).toBe(REMOTE_AVATAR);
  });
});
