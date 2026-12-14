import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

interface LoadableOptions {
  fallback?: ReactNode;
}

const loadable = <Props extends object>(
  importFunc: () => Promise<{ default: ComponentType<Props> }>,
  { fallback = null }: LoadableOptions = {},
) => {
  const LazyComponent = lazy(importFunc) as ComponentType<Props>;

  return (props: Props) => (
    <Suspense fallback={fallback}>
      <LazyComponent {...props} />
    </Suspense>
  );
};

export default loadable;
