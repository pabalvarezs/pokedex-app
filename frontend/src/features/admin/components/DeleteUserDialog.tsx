import type { AdminUser } from "../../../services/api";
import { useLanguage } from "../../../i18n";
import ConfirmDialog from "./ConfirmDialog";

interface Props {
  user: AdminUser | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: (user: AdminUser) => void;
}

export default function DeleteUserDialog({
  user,
  loading,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useLanguage();
  return (
    <ConfirmDialog
      open={Boolean(user)}
      onClose={onClose}
      loading={loading}
      title={user ? t("¿Eliminar a") + " " + user.name + " (@" + user.username + ")?" : t("Eliminar entrenador")}
      description={t("Se borrarán la cuenta y todos sus regalones. Esta acción no se puede deshacer.")}
      confirmLabel={t("Eliminar entrenador")}
      onConfirm={() => user && onConfirm(user)}
    />
  );
}
