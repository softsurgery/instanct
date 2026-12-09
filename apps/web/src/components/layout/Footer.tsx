import { useFooter } from "@softsurgery/contexts";
import { cn } from "@softsurgery/lib";

interface FooterProps {
  className?: string;
}

export const Footer = ({ className }: FooterProps) => {
  const { content } = useFooter();
  return (
    <footer
      className={cn(
        "flex flex-col gap-2 p-2 text-xs lg:text-sm w-full border-t",
        className,
      )}
    >
      {content}
    </footer>
  );
};
