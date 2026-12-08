import { lazy, Suspense, useEffect, useState } from 'react';
const FirstDrive = lazy(() =>
  import('./App').then((m) => ({ default: m.App })),
);
const TrainingLab = lazy(() => import('./TrainingLab'));
const RaceHub = lazy(() => import('./RaceHub'));
const DataCenter = lazy(() => import('./DataCenter'));
export function Router() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  if (hash === '#/data')
    return (
      <Suspense
        fallback={<main role="status">Datencenter wird geladen …</main>}
      >
        <DataCenter />
      </Suspense>
    );
  if (/^#\/(racing|records|challenges)(?:\?|$)/.test(hash))
    return (
      <Suspense
        fallback={<main role="status">Rennbetrieb wird geladen …</main>}
      >
        <RaceHub route={hash.slice(2).split('?')[0]} />
      </Suspense>
    );
  return /^#\/(training|models|storage|queue)(?:\?|$)/.test(hash) ? (
    <Suspense
      fallback={
        <main className="lab-loading" role="status">
          Trainingslabor wird geladen …
        </main>
      }
    >
      <TrainingLab
        route={hash.slice(2).split('?')[0]}
        source={new URLSearchParams(hash.split('?')[1]).get('source')}
        key="lab"
      />
    </Suspense>
  ) : (
    <Suspense fallback={<main role="status">First Drive wird geladen …</main>}>
      <FirstDrive />
    </Suspense>
  );
}
