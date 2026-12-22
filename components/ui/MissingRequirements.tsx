interface MissingRequirementsProps {
  items: string[];
  title?: string;
}

export default function MissingRequirements({
  items,
  title = "Para continuar falta:",
}: MissingRequirementsProps) {
  if (items.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200"
    >
      <p className="font-semibold text-amber-100">{title}</p>
      <ul className="mt-1.5 list-disc space-y-1 pl-4">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
