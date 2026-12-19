import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const heading = 'mt-4 text-xl font-semibold first:mt-0';
const text = 'text-slate-700 dark:text-slate-300';
const paragraph = cn('mt-2 text-base leading-relaxed', text);
const list = cn('mt-2 list-disc space-y-1 pl-6', text);

export default function About() {
  return (
    <main
      className={cn(
        'mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-3 bg-white dark:bg-slate-900 px-3 py-4 text-slate-900 dark:text-slate-100',
        'shadow-[0_2px_8px_rgba(0,0,0,0.08)]',
      )}
    >
      <div>
        <Link className={buttonVariants({ variant: 'outline' })} to="/">
          Back to app
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>About</CardTitle>
        </CardHeader>
        <CardContent>
          <h2 className={heading}>About Bipium</h2>
          <p className={paragraph}>
            Bipium is a free metronome on the web. It includes classic metronome features such as
            tap tempo, sub divisions, visualization, and now swing!
          </p>
          <p className={paragraph}>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">To use</strong>:
            click start.
          </p>
          <h2 className={heading}>Features</h2>
          <ul className={list}>
            <li>Counts to 4, repeats</li>
            <li>BPM slider, or type it in (allows fractional beats)</li>
            <li>Set number of beats per measure</li>
            <li>Tap tempo</li>
            <li>Play sub-divisions if desired</li>
            <li>Swing!</li>
            <li>Tap along, shows feedback for early/late clicks</li>
            <li>Visualization vaguely imitates a piano roll</li>
            <li>Set volume</li>
          </ul>
          <h2 className={heading}>Info</h2>
          <ul className={list}>
            <li>Written by David Kellerman</li>
            <li>
              Code available on{' '}
              <a
                className="underline underline-offset-2"
                href="https://github.com/dkellerman/bipium"
              >
                Github
              </a>
            </li>
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
