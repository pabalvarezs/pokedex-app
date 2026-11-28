import type { AdminFavorite } from "../../../services/api";
import { useLanguage } from "../../../i18n";
import ConfirmDialog from "./ConfirmDialog";

interface Props {
  favorite: AdminFavorite | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: (favorite: AdminFavorite) => void;
}

export default function DeleteFavoriteDialog({
  favorite,
  loading,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useLanguage();
  return (
    <ConfirmDialog
      open={Boolean(favorite)}
      onClose={onClose}
      loading={loading}
      title={favorite ? t("¿Eliminar a") + " " + favorite.name + " " + t("de @") + favorite.userId + "?" : t("Eliminar regalón")}
      description={t("El regalón desaparecerá de la colección del entrenador. Esta acción no se puede deshacer.")}
      confirmLabel={t("Eliminar regalón")}
      onConfirm={() => favorite && onConfirm(favorite)}
    />
  );
}
