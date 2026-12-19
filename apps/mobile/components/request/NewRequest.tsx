import React from "react";
import {
  StableSafeAreaView,
  ApplicationHeader,
  StableKeyboardAwareScrollView,
  Loader,
  BottomButtonWrapper,
  AppHeaderBack,
} from "@softsurgery/mobile-components";
import { Button, Text } from "@softsurgery/mobile-ui";
import { View } from "react-native";
import { router } from "expo-router";
import { useIdentifiedUser } from "@softsurgery/um";
import { identifyUser, identifyUserAvatar } from "@softsurgery/um";
import { useRNServerImages } from "@softsurgery/storage-consumer/mobile";
import { cn } from "@softsurgery/lib";
import { FormBuilder } from "@softsurgery/mobile-form-builder";
import { useCreateNewRequestFormStructure } from "./forms/useCreateRequestFormStructure";
import { useRequestStore } from "@/stores/useRequestStore";
import { useKeyboardVisible } from "@softsurgery/mobile-hooks";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@softsurgery/contexts";
import { toast } from "sonner-native";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { CreateRequestDtoSchema } from "@/types/validations/request.validation";
import { objectUtils } from "@softsurgery/lib";
import { useMapStore } from "api-client/hooks/stores/useMapStore";
import { useTranslation } from "react-i18next";
import { useLayoutConfig } from "@softsurgery/contexts";

interface NewRequestProps {
  className?: string;
  id: string;
}

export const NewRequest = ({ className, id }: NewRequestProps) => {
  const { safeAreaClassNames, applicationHeaderClassNames } = useLayoutConfig();
  const api = useApi();
  const { t } = useTranslation("explore");
  const queryClient = useQueryClient();
  const isKeyboardVisible = useKeyboardVisible();
  const requestStore = useRequestStore();
  const { user, isUserPending } = useIdentifiedUser({ id });
  const coords = useMapStore((s) => s.location?.coords);

  const { latitude, longitude } = coords || {
    latitude: 0,
    longitude: 0,
  };

  const initialLocationSet = useRequestStore((s) => s.flags.initialLocationSet);
  const setNestedRequestStore = useRequestStore((s) => s.setNested);
  const resetRequestStore = useRequestStore((s) => s.reset);

  React.useEffect(() => {
    if (latitude && longitude && !initialLocationSet) {
      setNestedRequestStore("flags.location", { latitude, longitude });
      setNestedRequestStore("createDto.latitude", latitude);
      setNestedRequestStore("createDto.longitude", longitude);
      setNestedRequestStore("flags.initialLocationSet", true);
    }
  }, [latitude, longitude, initialLocationSet, setNestedRequestStore]);

  React.useEffect(() => {
    if (user) {
      setNestedRequestStore("createDto.receiverIds", [id]);
    }
    return () => {
      resetRequestStore();
    };
  }, [id, user, setNestedRequestStore, resetRequestStore]);

  const identity = React.useMemo(() => identifyUser(user), [user]);
  const fallback = React.useMemo(() => identifyUserAvatar(user), [user]);

  const { jsxArray: profilePictures } = useRNServerImages({
    ids: [user?.pictureId],
    fallbacks: [fallback],
    wrapperClassName:
      "border border-border bg-background rounded-full shadow-md",
    imageOptions: { width: 70, height: 70 },
  });

  const { mutate: sendRequest, isPending: isSendingRequestPending } =
    useMutation({
      mutationFn: async (payload: typeof requestStore.createDto) =>
        api.request.send(payload),
      onSuccess: async () => {
        router.back();
        queryClient.invalidateQueries({ queryKey: ["outgoing-requests"] });
        toast.success(t("request.newRequest.toasts.success"));
        requestStore.reset();
      },
      onError: (error: ServerErrorResponse) => {
        toast.error(
          error.response?.data?.message || t("request.newRequest.toasts.error"),
        );
      },
    });

  const { structure } = useCreateNewRequestFormStructure({
    store: requestStore,
    isPending: isSendingRequestPending,
  });

  const handleSubmit = () => {
    const payload = { ...requestStore.createDto };

    if (!requestStore.flags.mentionTimeAndPlace) {
      payload.location = undefined;
      payload.latitude = undefined;
      payload.longitude = undefined;
      payload.time = undefined;
    }

    const result = CreateRequestDtoSchema(
      requestStore.flags.mentionTimeAndPlace,
    ).safeParse(payload);

    if (!result.success) {
      requestStore.set("errors", objectUtils.zodErrorsToNested(result.error));
      return;
    }
    sendRequest(result.data);
  };

  return (
    <StableSafeAreaView
      classNames={safeAreaClassNames}
      className={cn(className)}
    >
      <ApplicationHeader
        classNames={{
          wrapper: applicationHeaderClassNames.wrapper,
        }}
        title={t("request.newRequest.title")}
        titleVariant="large"
        reverse
        shortcuts={[
          {
            key: "back",
            render: <AppHeaderBack />,
          },
        ]}
      />

      {isUserPending ? (
        <Loader className="flex flex-1 h-full items-center justify-center rounded-b-xl" />
      ) : (
        <React.Fragment>
          <StableKeyboardAwareScrollView className="flex-1 rounded-b-xl">
            <Text className="text-lg font-semibold text-foreground mx-4 mt-4">
              {t("request.newRequest.partner")}
            </Text>
            <View className="px-4 py-2">
              <View className="mt-4 flex-row items-center gap-4">
                <View className="overflow-hidden rounded-full bg-muted">
                  {profilePictures}
                </View>

                <View className="flex-1">
                  <Text className="text-lg font-semibold text-foreground">
                    {identity}
                  </Text>
                  <Text className="text-sm text-muted-foreground">
                    {user?.email}
                  </Text>
                </View>
              </View>
            </View>
            <FormBuilder structure={structure} className="mt-4 px-2" />
          </StableKeyboardAwareScrollView>
          {!isKeyboardVisible && (
            <BottomButtonWrapper>
              <Button
                size="sm"
                variant="default"
                className="rounded-xl"
                onPress={() => handleSubmit()}
                disabled={isSendingRequestPending}
              >
                <Text className="text-md font-bold">
                  {isSendingRequestPending
                    ? t("request.newRequest.actions.sendRequestPending")
                    : t("request.newRequest.actions.sendRequest")}
                </Text>
              </Button>
            </BottomButtonWrapper>
          )}
        </React.Fragment>
      )}
    </StableSafeAreaView>
  );
};
