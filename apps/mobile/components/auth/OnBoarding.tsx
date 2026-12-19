import { Image } from "expo-image";
import * as React from "react";
import {
  LayoutChangeEvent,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import Carousel, {
  ICarouselInstance,
  Pagination,
} from "react-native-reanimated-carousel";
import { Text, Icon } from "@softsurgery/mobile-ui";
import { cn } from "@softsurgery/lib";
import { SSOButtons } from "./SSOButtons";
import { Languages } from "lucide-react-native";
import {
  ThemeToggle,
  LanguageSwitcher,
  StableSafeAreaView,
} from "@softsurgery/mobile-components";
import { useTranslation } from "react-i18next";
import { useColorPalette } from "@softsurgery/mobile-hooks";
import { useLayoutConfig } from "@softsurgery/contexts";

const ONBOARDING_DATA = [
  {
    key: "welcome",
    image: require("~/assets/images/onboarding-welcome.png"),
  },
  {
    key: "integration",
    image: require("~/assets/images/onboarding-integration.png"),
  },
  {
    key: "security",
    image: require("~/assets/images/onboarding-security.png"),
  },
];

const MAX_CAROUSEL_HEIGHT = 300;

interface OnBoardingProps {
  className?: string;
}

export default function OnBoarding({ className }: OnBoardingProps) {
  const { safeAreaClassNames } = useLayoutConfig();
  const { t } = useTranslation("explore");
  const { palette, colorScheme } = useColorPalette();
  const { width, height } = useWindowDimensions();
  const ref = React.useRef<ICarouselInstance>(null);
  const progress = useSharedValue<number>(0);

  const [containerWidth, setContainerWidth] = React.useState(0);

  const carouselWidth = containerWidth > 0 ? containerWidth : width;
  const isCompactHeight = height < 620;
  const isNarrow = carouselWidth < 400;

  const imageSize = React.useMemo(() => {
    const base = Math.min(carouselWidth, height);
    if (isCompactHeight) {
      return Math.round(Math.max(48, Math.min(80, base * 0.14)));
    }
    return Math.round(Math.max(64, Math.min(112, base * 0.16)));
  }, [carouselWidth, height, isCompactHeight]);

  const carouselHeight = React.useMemo(() => {
    if (isCompactHeight) {
      return Math.min(
        MAX_CAROUSEL_HEIGHT,
        Math.max(190, Math.round(height * 0.36)),
      );
    }
    if (isNarrow) {
      return Math.min(MAX_CAROUSEL_HEIGHT, 290);
    }
    return Math.min(
      MAX_CAROUSEL_HEIGHT,
      Math.max(240, Math.round(height * 0.34)),
    );
  }, [height, isCompactHeight, isNarrow]);

  const handleContainerLayout = React.useCallback((e: LayoutChangeEvent) => {
    const nextWidth = Math.floor(e.nativeEvent.layout.width);
    if (nextWidth > 0) {
      setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }
  }, []);

  const onPressPagination = (index: number) => {
    ref.current?.scrollTo({
      count: index - progress.value,
      animated: true,
    });
  };

  return (
    <StableSafeAreaView
      classNames={{
        safearea: safeAreaClassNames.safearea,
        wrapper: cn(safeAreaClassNames.wrapper, "bg-transparent"),
      }}
      className={cn("flex-1 justify-between", className)}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "space-between",
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 flex flex-col justify-between py-4">
          <View className="flex flex-row items-center justify-between px-4 sm:px-6">
            <View className="flex flex-row gap-3 items-center">
              <Image
                source={require("~/assets/images/icon.png")}
                style={{
                  width: isCompactHeight ? 44 : 56,
                  height: isCompactHeight ? 44 : 56,
                  borderRadius: 12,
                }}
                contentFit="cover"
              />
              <Text
                className={cn(
                  "font-extrabold tracking-tight",
                  isCompactHeight ? "text-2xl" : "text-3xl",
                )}
              >
                Instanct
              </Text>
            </View>
            <View className="flex flex-row items-center">
              <LanguageSwitcher
                customTrigger={
                  <View className="mx-2">
                    <Icon
                      as={Languages}
                      className="text-foreground"
                      size={24}
                    />
                  </View>
                }
              />
              <ThemeToggle classNames={{ trigger: "mx-2" }} />
            </View>
          </View>

          <View
            className="flex-1 w-full justify-center items-center"
            onLayout={handleContainerLayout}
          >
            {containerWidth > 0 ? (
              <Carousel
                key={`carousel-${colorScheme}`}
                width={carouselWidth}
                height={carouselHeight}
                ref={ref}
                style={{
                  width: carouselWidth,
                  height: carouselHeight,
                  maxHeight: MAX_CAROUSEL_HEIGHT,
                }}
                data={ONBOARDING_DATA}
                onProgressChange={progress}
                renderItem={({ item }) => {
                  return (
                    <View
                      style={{ width: carouselWidth }}
                      className="flex-1 justify-center items-center px-6"
                    >
                      <View className="w-full max-w-lg items-center py-2">
                        <View
                          className={cn(
                            "items-center justify-center",
                            isCompactHeight ? "mb-2" : "mb-4",
                          )}
                        >
                          <Image
                            source={item.image}
                            style={{
                              width: imageSize,
                              height: imageSize,
                            }}
                            contentFit="contain"
                          />
                        </View>
                        <Text
                          className={cn(
                            "font-bold text-center text-foreground",
                            isCompactHeight ? "text-xl mb-1" : "text-2xl mb-2",
                          )}
                        >
                          {t(`onBoarding.slides.${item.key}.title`)}
                        </Text>
                        <Text
                          className={cn(
                            "text-center text-muted-foreground leading-relaxed",
                            isCompactHeight ? "text-xs" : "text-base",
                          )}
                        >
                          {t(`onBoarding.slides.${item.key}.description`)}
                        </Text>
                      </View>
                    </View>
                  );
                }}
                autoPlayInterval={4000}
                autoPlay
              />
            ) : (
              <View
                style={{
                  width: "100%",
                  height: carouselHeight,
                  maxHeight: MAX_CAROUSEL_HEIGHT,
                }}
              />
            )}

            <Pagination.Basic
              key={`pagination-${colorScheme}`}
              progress={progress}
              data={ONBOARDING_DATA}
              dotStyle={{
                backgroundColor: palette.mutedForeground,
                borderRadius: 50,
                width: 8,
                height: 8,
              }}
              activeDotStyle={{
                backgroundColor: palette.foreground,
                width: 24,
                height: 8,
                borderRadius: 50,
              }}
              containerStyle={{
                gap: 8,
                marginTop: isCompactHeight ? 10 : 20,
              }}
              onPress={onPressPagination}
            />
          </View>

          <View
            className={cn(
              "px-6 mb-4 max-w-xl self-center w-full",
              isCompactHeight ? "mt-3" : "mt-6",
            )}
          >
            <SSOButtons isSignInPending={false} classic acceptTermsRequired />
          </View>
        </View>
      </ScrollView>
    </StableSafeAreaView>
  );
}
