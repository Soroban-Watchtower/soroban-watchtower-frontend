export interface SacTransferRowProps {
  from: string;
  to: string;
  amount: string;
}

export function SacTransferRow({ from, to, amount }: SacTransferRowProps) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-800 py-2 font-mono text-xs text-zinc-300">
      <span>{from}</span>
      <span>-&gt;</span>
      <span>{to}</span>
      <span>{amount}</span>
    </div>
  );
}
