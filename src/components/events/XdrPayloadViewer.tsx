export interface XdrPayloadViewerProps {
  payload: unknown;
}

export function XdrPayloadViewer({ payload }: XdrPayloadViewerProps) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900 p-4 font-mono text-xs text-zinc-200">
      {JSON.stringify(payload, null, 2)}
    </pre>
  );
}
