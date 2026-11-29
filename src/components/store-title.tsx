import { titleParts } from "@/lib/domain/storefront-content";

export function StoreTitle({ text, highlightClassName = "text-primary italic" }: { text: string; highlightClassName?: string }) {
  return (
    <>
      {titleParts(text).map((part, i) => (
        <span key={i} className={part.highlight ? highlightClassName : undefined}>{part.text}</span>
      ))}
    </>
  );
}
