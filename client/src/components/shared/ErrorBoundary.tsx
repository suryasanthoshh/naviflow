import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Wanderly] Uncaught error', error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  private reload = () => {
    window.location.assign('/');
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen bg-cream-50 dark:bg-[#1B221A] flex flex-col items-center justify-center text-center px-6">
        <div className="h-20 w-20 rounded-full bg-sage-300/30 flex items-center justify-center text-sage-700 mb-6">
          <Compass className="h-9 w-9" />
        </div>
        <p className="text-sm uppercase tracking-widest text-ink-500">Something drifted off course</p>
        <h1 className="font-serif text-4xl md:text-5xl text-forest-900 dark:text-cream-50 mt-2">
          A moment of turbulence.
        </h1>
        <p className="mt-3 text-ink-500 dark:text-cream-50/70 max-w-md">
          We hit an unexpected bump. Your saved trips are safe — try again, or head back to your feed.
        </p>
        <div className="mt-6 flex items-center gap-2">
          <Button variant="secondary" icon={<RotateCcw />} onClick={this.reset}>
            Try again
          </Button>
          <Button onClick={this.reload}>Back to feed</Button>
        </div>
      </div>
    );
  }
}
