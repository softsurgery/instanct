import { useRouter } from "next/router";
import { UserUpdateForm } from "@/components/administrative-tools/user-management/users/forms/UserUpdateForm";

export default function UserEditPage() {
  const router = useRouter();
  const { id } = router.query;

  if (!id || typeof id !== "string") {
    return null;
  }

  return <UserUpdateForm id={id} />;
}
