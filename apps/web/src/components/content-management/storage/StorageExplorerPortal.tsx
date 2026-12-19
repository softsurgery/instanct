import React from "react";
import { useRouter } from "next/router";
import { api } from "@/lib/api";
import {
  StorageExplorer,
  type StorageFolder,
  type Upload,
} from "@softsurgery/storage-consumer/web";
import { useBreadcrumb, useIntro, useUI } from "@softsurgery/contexts";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

const previewThumbApi = {
  getUploadBySlug: (slug: string) =>
    api.mediaStorage.getMediaBySlug(slug, {
      width: 360,
      height: 240,
      fit: "cover",
    }),
  getUploadById: (id: number) =>
    api.mediaStorage.getMediaById(id, {
      width: 360,
      height: 240,
      fit: "cover",
    }),
};

const fullPreviewApi = {
  getUploadBySlug: (slug: string) => api.upload.getUploadBySlug(slug),
  getUploadById: (id: number) => api.upload.getUploadById(id),
};

function parseFolderIdParam(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export const StorageExplorerPortal = () => {
  const router = useRouter();
  const { t } = useTranslation("content-management");
  const { setRoutes, clearRoutes } = useBreadcrumb();
  const { setIntro, clearIntro } = useIntro();
  const {
    setEnableContainer,
    clearEnableContainer,
    setEnableMainOverflow,
    clearEnableMainOverflow,
  } = useUI();

  const selectedFolderId = router.isReady
    ? parseFolderIdParam(router.query.folderId)
    : null;

  const handleFolderChange = React.useCallback(
    (nextFolderId: number | null) => {
      const nextQuery = { ...router.query };
      if (nextFolderId !== null) {
        nextQuery.folderId = String(nextFolderId);
      } else {
        delete nextQuery.folderId;
      }

      void router.replace(
        {
          pathname: router.pathname,
          query: nextQuery,
        },
        undefined,
        { shallow: true },
      );
    },
    [router],
  );

  React.useEffect(() => {
    setRoutes?.([
      {
        title: "Content Management",
        href: "/content-management",
      },
      {
        title: t("storage.page.title", "Storage"),
        href: "/content-management/storage",
      },
    ]);
    setIntro?.(
      t("storage.page.title", "Storage"),
      t(
        "storage.page.description",
        "Browse storage folders, system variants, and file previews.",
      ),
    );
    setEnableContainer?.(false);
    setEnableMainOverflow?.(false);
    return () => {
      clearRoutes?.();
      clearIntro?.();
      clearEnableContainer?.();
      clearEnableMainOverflow?.();
    };
  }, [t]);

  const handleDownload = React.useCallback(async (file: Upload) => {
    try {
      const response = await api.http.get(`/storage/download/id/${file.id}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data as Blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download file");
    }
  }, []);

  return (
    <StorageExplorer<StorageFolder, Upload>
      storageFolderApi={api.storageFolder}
      previewThumbApi={previewThumbApi}
      fullPreviewApi={fullPreviewApi}
      onDownloadFile={handleDownload}
      deleteFile={(id) => api.http.delete(`/storage/${id}`)}
      folderId={selectedFolderId}
      onFolderChange={handleFolderChange}
      onSuccess={(message) => toast.success(message)}
      onError={(message) => toast.error(message)}
      pageSize={24}
    />
  );
};
