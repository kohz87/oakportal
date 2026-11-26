export interface HomeGreetingProps {
  greeting: string;
  name: string;
  subtitle: string;
}

export function HomeGreeting({ greeting, name, subtitle }: HomeGreetingProps) {
  return (
    <div className="greet">
      <h1>{name ? greeting + ", " + name : greeting}</h1>
      <p>{subtitle}</p>
    </div>
  );
}
