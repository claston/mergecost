export function EmptyState(props: { onFile: (file: File) => void; onLoadDemo: () => void }) {
  return (
    <section>
      <h1>MergeCost Dashboard</h1>
      <p>Drop your MergeCost JSON report here or choose a file.</p>
      <input
        type="file"
        accept=".json"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) props.onFile(file);
        }}
      />
      <button onClick={props.onLoadDemo}>Load demo report</button>
      <p>Privacy: your report is processed locally in your browser. Nothing is uploaded.</p>
    </section>
  );
}
