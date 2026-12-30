type Props = {
  title?: string;
};

export function App({ title = "opsx-sample-store-repo" }: Props) {
  return (
    <div data-testid="app">
      <h1 data-testid="title">{title}</h1>
      <p data-testid="subtitle">React + TypeScript + Vite</p>
    </div>
  );
}

export default App;
