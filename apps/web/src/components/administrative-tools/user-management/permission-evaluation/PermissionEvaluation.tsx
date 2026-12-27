import { PermissionEvaluation as BasePermissionEvaluation } from "@softsurgery/um/components/permission-evaluation";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { api } from "@/lib/api";

export default function PermissionEvaluation({
  className,
}: {
  className?: string;
}) {
  const baseUrl =
    api.http.defaults.baseURL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "http://localhost:5000/api";

  return (
    <BasePermissionEvaluation
      resource={api.admin.permissionEvaluation}
      baseUrl={baseUrl}
      getAccessToken={() =>
        useAuthPersistStore.getState().accessToken || undefined
      }
      className={className}
    />
  );
}
