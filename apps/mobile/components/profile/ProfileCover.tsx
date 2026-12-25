import React, { useRef } from "react";
import { ActionSheetRef } from "react-native-actions-sheet";
import {
  ThreeDotsActionSheet,
  PhotoPreview,
  PhotoPreviewRef,
} from "@softsurgery/mobile-components";
import * as Haptics from "expo-haptics";
import { triggerHaptic } from "@softsurgery/mobile-lib";
import { Keyboard, Pressable, View } from "react-native";
import { cn } from "@softsurgery/lib";
import { Eye, Camera } from "lucide-react-native";
import { useUploadMutation } from "@softsurgery/storage-consumer";
import { useApi } from "@softsurgery/contexts";
import { type ReactNativeUploadFile } from "@softsurgery/storage-consumer/mobile";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useTranslation } from "react-i18next";
import { toast } from "sonner-native";
import { ResponseUserDto, UpdateUserCoverDto } from "api-client";
import type { Upload } from "@softsurgery/storage-consumer";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { useIsPickingPicture } from "@softsurgery/mobile-hooks";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { Image, ImageSource } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLuminance, useScreenOrientation } from "@softsurgery/mobile-hooks";

interface ProfileCoverProps {
  user: ResponseUserDto;
  currentUser: ResponseUserDto | null;
  onRefresh: () => void;
  coverExtra?: React.ReactNode;
}

export const ProfileCover = ({
  user,
  currentUser,
  onRefresh,
  coverExtra,
}: ProfileCoverProps) => {
  const { isLandscape } = useScreenOrientation();
  const api = useApi();
  const { t } = useTranslation("menu");
  const queryClient = useQueryClient();

  const sheetRef = useRef<ActionSheetRef>(null);
  const previewRef = useRef<PhotoPreviewRef>(null);

  const isCurrentUser = currentUser?.id === user?.id;

  const { uploads: coverUploads } = useRNServerImages({
    ids: [user?.coverId],
    fallbacks: [""],
    wrapperClassName: "",
    imageOptions: { width: 1280, height: 720, quality: 90 },
  });
  const coverSource = coverUploads?.[0];

  const { uploadFiles: uploadCover, isUploadPending: isCoverUploadPending } =
    useUploadMutation({
      onSuccess: (response: Upload[]) => {
        const coverId = response?.[0]?.id;
        if (coverId) {
          updateUserCover({ coverId });
        }
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(
          error.response?.data?.message || t("menu.toasts.uploadError"),
          {},
        );
      },
    });

  const { mutate: updateUserCover, isPending: isUpdateCoverPending } =
    useMutation({
      mutationFn: (coverDto: UpdateUserCoverDto) =>
        api.currentUser.updateCover(coverDto),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["user", currentUser?.id] });
        queryClient.invalidateQueries({ queryKey: ["current-user"] });
        if (currentUser?.coverId) {
          queryClient.invalidateQueries({
            queryKey: ["server-image", currentUser.coverId],
          });
        }
        onRefresh();
        toast.success(t("menu.toasts.profilePictureUpdated"), {
          description: t("menu.toasts.profilePictureUpdatedDescription"),
        });
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(
          error.response?.data?.message || t("menu.toasts.profilePictureError"),
          {},
        );
      },
    });

  const { onPickStart, onPickEnd } = useIsPickingPicture(
    isCoverUploadPending || isUpdateCoverPending,
  );

  const handlePickCover = async () => {
    if (!isCurrentUser) return;

    onPickStart();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (result.canceled) return;

      const asset = result.assets[0];
      const fileLike: ReactNativeUploadFile = {
        uri: asset.uri,
        name: asset.fileName || asset.uri.split("/").pop() || "cover.jpg",
        type: asset.mimeType || "image/jpeg",
      };

      uploadCover({
        files: [fileLike],
      });
    } finally {
      onPickEnd();
    }
  };

  const handlePress = () => {
    Keyboard.dismiss();
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);

    if (isCurrentUser) {
      sheetRef.current?.show();
    } else if (coverSource) {
      previewRef.current?.open();
    }
  };

  const { isLight: isLightCover } = useLuminance(
    coverSource as ImageSource | undefined,
  );
  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <>
      <Pressable
        className={cn(
          "relative w-full overflow-hidden items-center justify-center",
          isLandscape ? "h-40" : "h-56",
          !coverSource ? "bg-primary/25" : "",
          "active:opacity-85",
        )}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPress={handlePress}
      >
        {/* Cover Image */}
        {coverSource ? (
          <Image
            source={coverSource}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
          />
        ) : isCurrentUser ? (
          <View className="flex flex-row items-center justify-center gap-2 z-10" />
        ) : null}

        {/* Dynamic Calque Overlay */}
        <LinearGradient
          colors={
            isHovered
              ? ["rgba(0,0,0,0.65)", "rgba(0,0,0,0.80)"]
              : isLightCover
                ? ["rgba(0,0,0,0.35)", "rgba(0,0,0,0.55)"]
                : ["rgba(0,0,0,0.15)", "rgba(0,0,0,0.35)"]
          }
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
          }}
        />

        {coverExtra}
      </Pressable>

      <PhotoPreview
        ref={previewRef}
        uploadId={user?.coverId}
        source={
          user?.coverId ? undefined : (coverSource as ImageSource | undefined)
        }
      />

      <ThreeDotsActionSheet
        ref={sheetRef}
        renderTrigger={false}
        options={[
          {
            label: t("menu.actions.viewPhoto"),
            icon: Eye,
            disabled: !coverSource,
            onPress: () => {
              setTimeout(() => {
                previewRef.current?.open();
              }, 300);
            },
          },
          {
            label: t("menu.actions.updatePhoto"),
            icon: Camera,
            onPress: () => {
              setTimeout(() => {
                handlePickCover();
              }, 300);
            },
          },
        ]}
      />
    </>
  );
};
